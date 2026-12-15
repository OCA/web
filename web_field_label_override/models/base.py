# Copyright 2026 Escodoo
# License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl).

import logging

from lxml import etree

from odoo import api, models

_logger = logging.getLogger(__name__)


class Base(models.AbstractModel):
    """Extend every model with the custom field label overrides.

    Inheriting the ``base`` abstract model (instead of monkeypatching
    ``models.BaseModel``) is the standard Odoo way to hook into ORM
    methods used by every model: it is composed into each model's
    class through the normal registry machinery, so it only applies
    where this addon is actually installed, and ``super()`` keeps
    cooperating correctly with any other addon doing the same.
    """

    _inherit = "base"

    def _get_field_label_overrides(self):
        """Return the active label overrides, or {} if unavailable.

        Falls back to an empty dict instead of raising so this never
        breaks ``fields_get()``/``get_views()`` on a database where,
        for any reason, the ``base.field.label.override`` model is
        not reachable (e.g. module not yet fully loaded).
        """
        override_model = self.env.get("base.field.label.override")
        if override_model is None:
            return {}
        try:
            return override_model.sudo()._get_label_overrides()
        except Exception:  # noqa: BLE001
            _logger.exception("Could not load custom field label overrides")
            return {}

    @api.model
    def fields_get(self, allfields=None, attributes=None):
        """Apply the custom labels to the fields_get() result.

        This covers every consumer of field metadata that does not go
        through a view's compiled arch: the web client's fallback
        label, API/RPC callers, export/import field selection, etc.
        """
        result = super().fields_get(allfields=allfields, attributes=attributes)
        if not result:
            return result

        overrides = self._get_field_label_overrides()
        if not overrides:
            return result

        model_name = self._name
        for field_name, description in result.items():
            if not isinstance(description, dict) or "string" not in description:
                continue
            label = overrides.get((model_name, field_name))
            if label:
                description["string"] = label
        return result

    @api.model
    @api.readonly
    def get_views(self, views, options=None):
        """Apply the custom labels to every compiled view's arch too.

        A view can hardcode ``string="..."`` on a ``<field/>`` node,
        which always takes precedence over the label returned by
        ``fields_get()``. This rewrites those explicit labels as well,
        recursing into one2many/many2many sub-views with the
        corresponding comodel so the right overrides apply at each
        nesting level.
        """
        result = super().get_views(views, options=options)
        overrides = self._get_field_label_overrides()
        if not overrides:
            return result

        for view in result.get("views", {}).values():
            arch = view.get("arch")
            if not arch:
                continue
            view["arch"] = self._apply_label_overrides_to_arch(
                arch, self._name, overrides
            )
        return result

    def _apply_label_overrides_to_arch(self, arch, model_name, overrides):
        try:
            tree = etree.fromstring(arch.encode())
        except etree.XMLSyntaxError:
            return arch
        self._walk_arch_label_overrides(tree, model_name, overrides)
        return etree.tostring(tree, encoding="unicode")

    def _walk_arch_label_overrides(self, element, model_name, overrides):
        model = self.env.get(model_name)
        model_fields = model._fields if model is not None else {}
        for child in element:
            child_model_name = model_name
            if child.tag == "field":
                field_name = child.get("name")
                label = overrides.get((model_name, field_name))
                if label:
                    child.set("string", label)
                field = model_fields.get(field_name)
                if field is not None and field.type in ("one2many", "many2many"):
                    child_model_name = field.comodel_name
            self._walk_arch_label_overrides(child, child_model_name, overrides)
