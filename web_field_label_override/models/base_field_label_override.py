# Copyright 2026 Escodoo
# License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl).

from odoo import api, fields, models, tools


class BaseFieldLabelOverride(models.Model):
    _name = "base.field.label.override"
    _description = "Custom Field Label Override"
    _rec_name = "field_id"

    model_id = fields.Many2one(
        "ir.model",
        string="Model",
        required=True,
        ondelete="cascade",
        index=True,
    )
    field_id = fields.Many2one(
        "ir.model.fields",
        string="Field",
        required=True,
        ondelete="cascade",
        domain="[('model_id', '=', model_id)]",
        index=True,
    )
    label = fields.Char(string="Custom Label", required=True)
    active = fields.Boolean(default=True)

    _sql_constraints = [
        (
            "model_field_uniq",
            "unique(model_id, field_id)",
            "Only one label override is allowed per model field.",
        )
    ]

    @api.model
    @tools.ormcache()
    def _get_label_overrides(self):
        """Return {(model_name, field_name): label} for active overrides.

        Cached on purpose: this is read on every fields_get() call.
        The cache is invalidated in create/write/unlink below. The
        query joins ir_model/ir_model_fields directly instead of
        relying on stored related fields, so the uniqueness
        constraint below is enforced by a single, immediate INSERT
        (no follow-up UPDATE from a deferred related-field flush).
        """
        self.flush_model(["model_id", "field_id", "label", "active"])
        self.env.cr.execute(
            """
            SELECT m.model, f.name, o.label
            FROM base_field_label_override o
            JOIN ir_model m ON m.id = o.model_id
            JOIN ir_model_fields f ON f.id = o.field_id
            WHERE o.active IS TRUE
            """
        )
        return {
            (model_name, field_name): label
            for model_name, field_name, label in self.env.cr.fetchall()
        }

    def _invalidate_label_overrides_cache(self):
        self.env.registry.clear_cache()

    @api.model_create_multi
    def create(self, vals_list):
        records = super().create(vals_list)
        records._invalidate_label_overrides_cache()
        return records

    def write(self, vals):
        res = super().write(vals)
        self._invalidate_label_overrides_cache()
        return res

    def unlink(self):
        res = super().unlink()
        self._invalidate_label_overrides_cache()
        return res
