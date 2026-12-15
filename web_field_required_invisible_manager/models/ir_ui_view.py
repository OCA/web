# Copyright 2023 ooops404
# Copyright 2025 Simone Rubino - PyTech
# License LGPL-3.0 or later (http://www.gnu.org/licenses/lgpl.html)
from lxml import etree

from odoo import models


class IrUiView(models.Model):
    _inherit = "ir.ui.view"

    def postprocess_and_fields(self, node, model=None, **options):
        if node.tag in ("form", "list"):
            self._wire_restrictions(node, model or self.model)
        return super().postprocess_and_fields(node, model, **options)

    def _get_restrictions(self, model_name):
        restrictions_ids = self.env["custom.field.restriction"]._get_ids_by_model(
            model_name
        )
        if not restrictions_ids:
            return self.env["custom.field.restriction"]
        # Reading the restriction configuration (not the user's own data) must
        # not depend on the current user's access rights on ir.model.fields.
        return self.env["custom.field.restriction"].sudo().browse(restrictions_ids)

    def _wire_restrictions(self, node, model_name):
        """Apply ``model_name``'s restrictions on ``node``, then recurse into
        any relational ``<field/>`` whose sub-view is already embedded in the
        arch (statically, as part of this same node tree): such a sub-view
        never goes through its own ``postprocess_and_fields()`` call, so its
        model's restrictions must be wired here too.
        """
        restrictions = self._get_restrictions(model_name)
        if restrictions:
            self.create_restrictions_fields(restrictions, node.tag, node)
        if model_name not in self.env:
            return
        model = self.env[model_name]
        for field_node in node.xpath(".//field[./list or ./form or ./kanban]"):
            field = model._fields.get(field_node.get("name"))
            if not field or not field.relational:
                continue
            for sub_view in field_node.xpath("./list | ./form | ./kanban"):
                self._wire_restrictions(sub_view, field.comodel_name)

    def create_restrictions_fields(self, restrictions, view_type, node):
        """Wire ``restrictions`` on the ``<field/>`` nodes of ``node`` that
        belong to ``node``'s own model (not to a nested embedded sub-view of
        a relational field, which belongs to a different model and is wired
        separately by ``_wire_restrictions``).

        The view is cached globally (not per user, see ``_get_view_cache``), so
        the arch must always contain every restriction's technical fields and
        modifiers: per-user filtering only happens later, when the technical
        fields are computed (see ``base.py``).
        """
        for field_node in node.xpath(".//field[@name]"):
            ancestor = field_node.getparent()
            while ancestor is not None and ancestor.tag not in (
                "list",
                "form",
                "kanban",
            ):
                ancestor = ancestor.getparent()
            if ancestor is not node:
                # Belongs to a nested sub-view, already wired on its own.
                continue
            name = field_node.get("name")
            restrictions_filtered = restrictions.filtered(
                lambda x, name=name: x.field_id.name == name
            )
            for r in restrictions_filtered:
                if r.field_invisible and r.invisible_model_id:
                    self._add_restriction_modifier(
                        node,
                        field_node,
                        view_type,
                        r.get_field_name("visibility"),
                        "invisible",
                    )
                if r.required_field_id and r.required_model_id:
                    self._add_restriction_modifier(
                        node,
                        field_node,
                        view_type,
                        r.get_field_name("required"),
                        "required",
                    )
                if r.readonly_field_id and r.readonly_model_id:
                    self._add_restriction_modifier(
                        node,
                        field_node,
                        view_type,
                        r.get_field_name("readonly"),
                        "readonly",
                    )

    def _add_restriction_modifier(
        self, node, field_node, view_type, tech_field_name, modifier
    ):
        """Combine ``modifier`` on ``field_node`` with ``tech_field_name``, and
        add ``tech_field_name`` as a hidden sibling ``<field/>`` so its value
        is available to the client.
        """
        existing = field_node.get(modifier)
        field_node.set(
            modifier,
            f"({existing}) or {tech_field_name}" if existing else tech_field_name,
        )
        if node.xpath(f".//field[@name='{tech_field_name}']"):
            return
        hidden_attr = "column_invisible" if view_type == "list" else "invisible"
        etree.SubElement(
            field_node.getparent(),
            "field",
            {"name": tech_field_name, hidden_attr: "1"},
        )
