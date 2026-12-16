# Copyright 2026 Escodoo
# License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl).

from lxml import etree
from psycopg2 import IntegrityError

from odoo.tests import tagged
from odoo.tests.common import TransactionCase
from odoo.tools import mute_logger


@tagged("post_install", "-at_install")
class TestBaseFieldLabelOverride(TransactionCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.override_model = cls.env["base.field.label.override"]
        cls.partner_model_id = cls.env.ref("base.model_res_partner").id
        cls.partner_name_field_id = cls.env["ir.model.fields"].search(
            [("model", "=", "res.partner"), ("name", "=", "name")], limit=1
        )
        cls.partner_email_field_id = cls.env["ir.model.fields"].search(
            [("model", "=", "res.partner"), ("name", "=", "email")], limit=1
        )
        cls.partner_website_field_id = cls.env["ir.model.fields"].search(
            [("model", "=", "res.partner"), ("name", "=", "website")], limit=1
        )

    def _create_override(self, field, label, active=True, model_id=None):
        return self.override_model.create(
            {
                "model_id": model_id or self.partner_model_id,
                "field_id": field.id,
                "label": label,
                "active": active,
            }
        )

    def test_label_override_applied_in_fields_get(self):
        """fields_get() must return the custom label once an active
        override exists for that model/field."""
        original = self.env["res.partner"].fields_get(["name"])["name"]["string"]
        self._create_override(self.partner_name_field_id, "Nome Completo")

        new_label = self.env["res.partner"].fields_get(["name"])["name"]["string"]
        self.assertEqual(new_label, "Nome Completo")
        self.assertNotEqual(new_label, original)

    def test_label_override_without_filtering_fields(self):
        """fields_get() called with no field filter must also be
        patched (allfields=None covers every field of the model)."""
        self._create_override(self.partner_email_field_id, "Endereço de E-mail")

        all_fields = self.env["res.partner"].fields_get()
        self.assertEqual(all_fields["email"]["string"], "Endereço de E-mail")
        # Untouched fields keep their original label.
        self.assertNotEqual(all_fields["name"]["string"], "")

    def test_inactive_override_has_no_effect(self):
        """An inactive override must not change the label."""
        original = self.env["res.partner"].fields_get(["name"])["name"]["string"]
        self._create_override(self.partner_name_field_id, "Nome Completo", active=False)

        label = self.env["res.partner"].fields_get(["name"])["name"]["string"]
        self.assertEqual(label, original)

    def test_write_updates_the_applied_label(self):
        """Changing the override's label must be reflected immediately
        (cache invalidation on write)."""
        override = self._create_override(self.partner_name_field_id, "Primeiro Nome")
        self.assertEqual(
            self.env["res.partner"].fields_get(["name"])["name"]["string"],
            "Primeiro Nome",
        )

        override.write({"label": "Nome do Cliente"})
        self.assertEqual(
            self.env["res.partner"].fields_get(["name"])["name"]["string"],
            "Nome do Cliente",
        )

    def test_unlink_restores_the_original_label(self):
        """Deleting the override must restore the field's original
        label (cache invalidation on unlink)."""
        original = self.env["res.partner"].fields_get(["name"])["name"]["string"]
        override = self._create_override(self.partner_name_field_id, "Nome Completo")
        self.assertNotEqual(
            self.env["res.partner"].fields_get(["name"])["name"]["string"], original
        )

        override.unlink()
        self.assertEqual(
            self.env["res.partner"].fields_get(["name"])["name"]["string"], original
        )

    def test_deactivate_restores_the_original_label(self):
        """Toggling active=False must restore the original label
        without deleting the record."""
        original = self.env["res.partner"].fields_get(["name"])["name"]["string"]
        override = self._create_override(self.partner_name_field_id, "Nome Completo")
        override.write({"active": False})

        self.assertEqual(
            self.env["res.partner"].fields_get(["name"])["name"]["string"], original
        )

    def test_unique_constraint_per_model_field(self):
        """Only one override is allowed per (model, field) pair."""
        self._create_override(self.partner_name_field_id, "Nome Completo")
        with self.assertRaises(IntegrityError), mute_logger("odoo.sql_db"):
            self._create_override(self.partner_name_field_id, "Outro Label")

    def test_override_does_not_leak_to_other_models(self):
        """An override registered for res.partner must not affect a
        field with the same name on a different model."""
        self._create_override(self.partner_name_field_id, "Nome Completo")

        company_label = self.env["res.company"].fields_get(["name"])["name"]["string"]
        self.assertNotEqual(company_label, "Nome Completo")

    def test_survives_registry_fields_setup(self):
        """The override must still apply after the registry re-runs
        model/field setup, simulating what happens on a module
        update: this proves the override is independent from
        ir.model.fields synchronization."""
        self._create_override(self.partner_name_field_id, "Nome Completo")

        self.env.registry.setup_models(self.env.cr)

        self.assertEqual(
            self.env["res.partner"].fields_get(["name"])["name"]["string"],
            "Nome Completo",
        )
        # The underlying field metadata must remain untouched: the
        # override never writes into ir.model.fields.
        self.assertEqual(self.partner_name_field_id.field_description, "Name")

    def test_label_is_required(self):
        with self.assertRaises(IntegrityError), mute_logger("odoo.sql_db"):
            self.override_model.create(
                {
                    "model_id": self.partner_model_id,
                    "field_id": self.partner_name_field_id.id,
                    "label": False,
                }
            )

    def test_overridden_methods_keep_their_api_model_marker(self):
        """fields_get() and get_views() are called through RPC without
        record ids (@api.model). If an override forgets to redeclare
        that decorator, odoo.api.call_kw misreads the first RPC
        argument as `ids`, breaking every page that calls them (e.g.
        Settings), with no error until it hits a real request. Guard
        against a missing decorator without needing a full HTTP call.
        """
        partner = self.env["res.partner"]
        self.assertEqual(getattr(partner.fields_get, "_api", None), "model")
        self.assertEqual(getattr(partner.get_views, "_api", None), "model")

    def test_get_views_rewrites_hardcoded_view_string(self):
        """Many base/OCA views hardcode string="..." on a <field/>
        node, which otherwise always wins over fields_get(). get_views()
        must rewrite it too, end to end."""
        view = self.env["ir.ui.view"].create(
            {
                "name": "test_web_field_label_override_partner_form",
                "model": "res.partner",
                "arch": """
                    <form>
                        <field name="name"/>
                        <field name="website" string="Website"/>
                    </form>
                """,
            }
        )
        self._create_override(self.partner_website_field_id, "Link do Site")

        result = self.env["res.partner"].get_views([(view.id, "form")])
        arch = result["views"]["form"]["arch"]
        self.assertIn('string="Link do Site"', arch)
        self.assertNotIn('string="Website"', arch)

    def test_get_views_without_overrides_leaves_arch_untouched(self):
        """No active override: get_views() must not touch the arch at
        all."""
        view = self.env["ir.ui.view"].create(
            {
                "name": "test_web_field_label_override_partner_form_plain",
                "model": "res.partner",
                "arch": '<form><field name="website" string="Website"/></form>',
            }
        )

        result = self.env["res.partner"].get_views([(view.id, "form")])
        self.assertIn('string="Website"', result["views"]["form"]["arch"])

    def test_arch_override_is_scoped_to_the_right_model(self):
        """A one2many/many2many sub-view switches the model context:
        an override for the parent model's field must not leak into
        the nested comodel's field with the same technical name, and
        vice versa."""
        arch = (
            "<form>"
            '<field name="name"/>'
            '<field name="category_id">'
            "<list>"
            '<field name="name"/>'
            "</list>"
            "</field>"
            "</form>"
        )
        partner = self.env["res.partner"]

        outer_only = partner._apply_label_overrides_to_arch(
            arch, "res.partner", {("res.partner", "name"): "Nome do Contato"}
        )
        fields = etree.fromstring(outer_only.encode()).findall(".//field[@name='name']")
        self.assertEqual(fields[0].get("string"), "Nome do Contato")
        self.assertIsNone(fields[1].get("string"))

        inner_only = partner._apply_label_overrides_to_arch(
            arch,
            "res.partner",
            {("res.partner.category", "name"): "Nome da Marcação"},
        )
        fields = etree.fromstring(inner_only.encode()).findall(".//field[@name='name']")
        self.assertIsNone(fields[0].get("string"))
        self.assertEqual(fields[1].get("string"), "Nome da Marcação")

    def test_missing_override_model_falls_back_gracefully(self):
        """If, for any reason, the override model cannot be reached
        from the environment, fields_get() must still work instead of
        raising."""
        env_without_model = self.env(context=self.env.context)
        original_get = env_without_model.__class__.get

        def _patched_get(self, model_name, *args, **kwargs):
            if model_name == "base.field.label.override":
                return None
            return original_get(self, model_name, *args, **kwargs)

        env_without_model.__class__.get = _patched_get
        try:
            result = env_without_model["res.partner"].fields_get(["name"])
            self.assertIn("name", result)
        finally:
            env_without_model.__class__.get = original_get
