# Copyright 2023 ooops404
# Copyright 2025 Simone Rubino - PyTech
# License LGPL-3.0 or later (http://www.gnu.org/licenses/lgpl.html)
from odoo import _, api, fields, models, tools
from odoo.exceptions import ValidationError
from odoo.tools.safe_eval import safe_eval


class CustomFieldRestriction(models.Model):
    _name = "custom.field.restriction"
    _description = "Make field invisible or required"

    field_id = fields.Many2one(
        "ir.model.fields",
        ondelete="cascade",
        required=True,
        string="Field",
    )
    field_name = fields.Char(
        related="field_id.name",
        store=True,
        string="Field Name",
    )
    required_model_id = fields.Many2one(
        "ir.model",
        ondelete="cascade",
        string="Model (required)",
        index=True,
    )
    invisible_model_id = fields.Many2one(
        "ir.model",
        ondelete="cascade",
        string="Model (visibility)",
        index=True,
    )
    readonly_model_id = fields.Many2one(
        "ir.model",
        ondelete="cascade",
        string="Model (readonly)",
        index=True,
    )
    model_name = fields.Char(
        compute="_compute_model_name",
        store=True,
        index=True,
    )
    condition_domain = fields.Char()
    group_ids = fields.Many2many("res.groups", required=True)
    default_required = fields.Boolean(
        related="field_id.required", string="Required by Default"
    )
    required = fields.Boolean()
    field_invisible = fields.Boolean()
    field_readonly = fields.Boolean()
    # generated technical fields used in form attrs:
    visibility_field_id = fields.Many2one("ir.model.fields")
    readonly_field_id = fields.Many2one("ir.model.fields")
    required_field_id = fields.Many2one("ir.model.fields")

    @api.onchange("field_id")
    def onchange_field_id(self):
        vals = {}
        if self.env.context.get("default_readonly_model_id"):
            vals["readonly_model_id"] = (
                self.env["ir.model"]
                ._get(self.env.context.get("default_readonly_model_id"))
                .id
            )
        elif self.env.context.get("default_required_model_id"):
            vals["required_model_id"] = (
                self.env["ir.model"]
                ._get(self.env.context.get("default_required_model_id"))
                .id
            )
        elif self.env.context.get("default_invisible_model_id"):
            vals["invisible_model_id"] = (
                self.env["ir.model"]
                ._get(self.env.context.get("default_invisible_model_id"))
                .id
            )
        self.update(vals)

    @api.constrains("required_model_id", "invisible_model_id", "readonly_model_id")
    def _check_one_model_id(self):
        for rec in self:
            if (
                len(
                    rec.required_model_id
                    + rec.invisible_model_id
                    + rec.readonly_model_id
                )
                != 1
            ):
                raise ValidationError(
                    _(
                        "Choose exactly one of Model (required), "
                        "Model (visibility) or Model (readonly)."
                    )
                )

    @api.depends("required_model_id", "invisible_model_id", "readonly_model_id")
    def _compute_model_name(self):
        for rec in self:
            if rec.required_model_id:
                rec.model_name = rec.required_model_id.model
                rec.required = True
            elif rec.invisible_model_id:
                rec.model_name = rec.invisible_model_id.model
                rec.field_invisible = True
            elif rec.readonly_model_id:
                rec.model_name = rec.readonly_model_id.model
                rec.field_readonly = True

    @api.model_create_multi
    def create(self, vals_list):
        records = super().create(vals_list)
        for rec in records:
            if rec.invisible_model_id and rec.field_invisible:
                rec.create_restriction_field("visibility")
            elif rec.readonly_model_id and rec.field_readonly:
                rec.create_restriction_field("readonly")
            elif rec.required_model_id and rec.required:
                rec.create_restriction_field("required")
        self._clear_restriction_caches()
        return records

    def write(self, vals):
        res = super().write(vals)
        if vals.get("field_id"):
            if self.visibility_field_id:
                self.visibility_field_id.unlink()
                self.create_restriction_field("visibility")
            elif self.readonly_field_id:
                self.readonly_field_id.unlink()
                self.create_restriction_field("readonly")
            elif self.required_field_id:
                self.required_field_id.unlink()
                self.create_restriction_field("required")
        if "model_name" in vals:
            self._clear_restriction_caches()
        return res

    def _clear_restriction_caches(self):
        # ``_get_ids_by_model`` and the view's own ``_get_view_cache`` are both
        # process-wide caches: they must be cleared whenever a restriction is
        # added, changed or removed, otherwise other users (or this one, on
        # a cached view) would keep seeing the previous restrictions.
        self.env.registry.clear_cache()
        self.env.registry.clear_cache("templates")

    def create_restriction_field(self, f_type):
        field_name = self.get_field_name(f_type)
        field_id = self.env["ir.model.fields"].search(
            [("name", "=", field_name), ("state", "=", "manual")]
        )
        if f_type == "required":
            rec_model_id = self.required_model_id.id
            rec_field_name = "required_field_id"
        elif f_type == "readonly":
            rec_model_id = self.readonly_model_id.id
            rec_field_name = "readonly_field_id"
        elif f_type == "visibility":
            rec_model_id = self.invisible_model_id.id
            rec_field_name = "visibility_field_id"
        if not field_id:
            deps = ""
            if self.condition_domain:
                deps = ",".join(
                    {r[0] for r in safe_eval(self.condition_domain)} - {"id", "&", "|"}
                )
            field_id = self.env["ir.model.fields"].create(
                {
                    "name": field_name,
                    "model_id": rec_model_id,
                    "state": "manual",
                    "field_description": f"{self.field_id.name} {f_type} field",
                    "store": False,
                    "ttype": "boolean",
                    "compute": "for r in self: r._compute_restrictions_fields()",
                    "depends": deps,
                }
            )
        self[rec_field_name] = field_id

    def get_field_name(self, f_type):
        # e.g. x_computed_res_partner_name_readonly
        model_name = self.field_id.model.replace(".", "_")
        return f"x_computed_{model_name}_{self.field_id.name}_{f_type}"

    def unlink(self):
        for rec in self:
            rec.visibility_field_id.unlink()
            rec.readonly_field_id.unlink()
            rec.required_field_id.unlink()
        self._clear_restriction_caches()
        return super().unlink()

    @tools.ormcache("model_name")
    def _get_ids_by_model(self, model_name):
        return (
            self.env["custom.field.restriction"]
            .sudo()
            .search(
                [
                    ("model_name", "=", model_name),
                ],
            )
            .ids
        )
