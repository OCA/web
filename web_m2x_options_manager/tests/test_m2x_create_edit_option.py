# Copyright 2021 Camptocamp SA
# License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl).

from unittest.mock import patch

from lxml import etree

from odoo.exceptions import ValidationError

from ..tools import prepare_column_can_have_options, prepare_column_comodel_id
from .common import Common


class TestM2xCreateEditOption(Common):
    def test_errors(self):
        with self.assertRaises(ValidationError):
            # Fails ``_check_field_type``: users_field is a One2many
            self._create_opt("res.partner", "user_ids")

    def test_apply_options(self):
        # Check fields on res.partner form view before applying options
        form_doc = self._get_test_view_parsed()
        self.assertEqual(
            self._eval_node_options(form_doc.xpath("//field[@name='parent_id']")[0]),
            {"no_create": True, "no_create_edit": True},
        )
        self.assertEqual(
            self._eval_node_options(form_doc.xpath("//field[@name='category_id']")[0]),
            {"no_create": True, "no_create_edit": True},
        )

        # Create options, check view has been updated
        self._create_opt(
            "res.partner",
            "parent_id",
            {
                "option_create": "set_true",
                "option_create_edit": "set_true",
            },
        )
        self._create_opt(
            "res.partner",
            "category_id",
            {
                "option_create": "force_true",
                "option_create_edit": "force_true",
            },
        )
        form_doc = self._get_test_view_parsed()
        self.assertEqual(
            self._eval_node_options(form_doc.xpath("//field[@name='parent_id']")[0]),
            # These remain the same because the options are defined w/ 'set_true':
            # but the node already contains them, so no override is applied
            {"no_create": True, "no_create_edit": True},
        )
        self.assertEqual(
            self._eval_node_options(form_doc.xpath("//field[@name='category_id']")[0]),
            # These change values because the options are defined w/ 'force_true':
            # options' values are overridden even if the node already contains them
            {"no_create": False, "no_create_edit": False},
        )

        # Update options on ``res.partner.parent_id``, check its node has been updated
        opt = self.env["m2x.create.edit.option"].get("res.partner", "parent_id")
        opt.option_create = "force_true"
        opt.option_create_edit = "force_true"
        form_doc = self._get_test_view_parsed()
        self.assertEqual(
            self._eval_node_options(form_doc.xpath("//field[@name='parent_id']")[0]),
            {"no_create": False, "no_create_edit": False},
        )

    def test_m2x_option_name(self):
        opt = self._create_opt(
            "res.partner",
            "parent_id",
            {
                "option_create": "set_true",
                "option_create_edit": "set_true",
            },
        )
        self.assertEqual(opt.name, "res.partner.parent_id")
        opt = opt.new({"field_id": self._get_field("res.partner", "category_id").id})
        self.assertEqual(opt.name, "res.partner.category_id")

    def test_m2x_option_name_invalid_field(self):
        field = self._get_field("res.partner", "parent_id")
        opt = self.env["m2x.create.edit.option"].new({"field_id": field.id})
        partner_model = self.env["res.partner"]
        fields_without = {
            key: value
            for key, value in partner_model._fields.items()
            if key != field.name
        }
        env_type = type(self.env)
        env_getitem = env_type.__getitem__

        def getitem(env, model_name):
            stub = type("ModelStub", (), {"_fields": fields_without})()
            return stub if model_name == field.model else env_getitem(env, model_name)

        with patch.object(env_type, "__getitem__", getitem):
            opt._compute_name()
        self.assertEqual(opt.name, "Invalid field")

    def test_eval_node_options_without_options(self):
        node = etree.Element("field", name="parent_id")
        self.assertEqual(self._eval_node_options(node), {})

    def test_write_unrelated_field_keeps_option(self):
        opt = self._create_opt("res.partner", "parent_id")
        opt.write({"name": "Renamed"})
        self.assertEqual(opt.name, "Renamed")

    def test_set_option_keeps_value_from_view(self):
        opt = self._create_opt(
            "res.partner",
            "parent_id",
            vals={"option_create": "set_true", "option_create_edit": "none"},
        )
        node = etree.Element("field", name="parent_id", options="{'no_create': True}")
        opt._apply_options(node)
        self.assertEqual(self._eval_node_options(node), {"no_create": True})

    def test_get_unknown_field(self):
        model = self.env["m2x.create.edit.option"]
        self.assertFalse(model.get("res.partner", "no_such_field"))

    def test_prepare_existing_columns(self):
        with (
            patch.object(self.env.cr, "execute") as execute,
            patch(
                "odoo.addons.web_m2x_options_manager.tools.column_exists",
                return_value=True,
            ),
        ):
            prepare_column_can_have_options(self.env.cr)
            prepare_column_comodel_id(self.env.cr)
        execute.assert_not_called()

    def test_no_option_to_apply(self):
        opt = self._create_opt(
            "res.partner",
            "parent_id",
            vals={"option_create": "none", "option_create_edit": "none"},
        )
        node = etree.Element("field", name="parent_id")
        opt._apply_options(node)
        self.assertEqual(self._eval_node_options(node), {})
