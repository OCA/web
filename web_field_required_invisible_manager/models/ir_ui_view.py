# Copyright 2023 ooops404
# Copyright 2025 Simone Rubino - PyTech
# License LGPL-3.0 or later (http://www.gnu.org/licenses/lgpl.html)
from lxml import etree

from odoo import models


class IrUiView(models.Model):
    _inherit = "ir.ui.view"

    def postprocess_and_fields(self, node, model=None, **options):
        if node.tag in ("form", "list"):
            model_name = model or self.model
            restrictions_ids = self.env["custom.field.restriction"]._get_ids_by_model(
                model_name
            )
            if restrictions_ids:
                restrictions = self.env["custom.field.restriction"].browse(
                    restrictions_ids
                )
                self.create_restrictions_fields(restrictions, node.tag, node)
        return super().postprocess_and_fields(node, model, **options)

    def create_restrictions_fields(self, restrictions, view_type, node):
        """Wire ``restrictions`` on the matching ``<field/>`` nodes of ``node``.

        The view is cached globally (not per user, see ``_get_view_cache``), so
        the arch must always contain every restriction's technical fields and
        modifiers: per-user filtering only happens later, when the technical
        fields are computed (see ``base.py``).
        """
        for field_node in node.xpath(".//field[@name]"):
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
