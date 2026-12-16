# Copyright 2026 glueckkanja AG
# License AGPL-3.0 or later (https://www.gnu.org/licenses/agpl).

import json

from odoo.exceptions import AccessError
from odoo.orm.model_classes import add_to_registry
from odoo.tests.common import HttpCase, new_test_user, tagged

COLOR_SPEC = {"display_name": {}, "many2one_color": {}, "many2one_color_message": {}}


@tagged("post_install", "-at_install")
class TestMany2oneColor(HttpCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        from .fake_models import Many2oneColorTestRecord, Many2oneColorTestTarget

        fake_models = (Many2oneColorTestTarget, Many2oneColorTestRecord)
        model_names = [model._name for model in fake_models]
        for model in fake_models:
            add_to_registry(cls.registry, model)
        cls.registry._setup_models__(cls.env.cr, model_names)
        cls.registry.init_models(cls.env.cr, model_names, {"models_to_check": True})
        for model_name in model_names:
            cls.addClassCleanup(cls.registry.__delitem__, model_name)

        cls.user = new_test_user(cls.env, login="m2o_color_user")
        group_user = cls.env.ref("base.group_user")
        for model in ("many2one.color.test.target", "many2one.color.test.record"):
            cls.env["ir.model.access"].create(
                {
                    "name": f"{model} user",
                    "model_id": cls.env["ir.model"]._get_id(model),
                    "group_id": group_user.id,
                    "perm_read": True,
                }
            )
        cls.env["ir.rule"].create(
            {
                "name": "Confidential targets are hidden",
                "model_id": cls.env["ir.model"]._get_id("many2one.color.test.target"),
                "domain_force": "[('name', '!=', 'Confidential')]",
            }
        )
        Target = cls.env["many2one.color.test.target"]
        cls.target_warning = Target.create(
            {
                "name": "Late payer",
                "many2one_color": "warning",
                "many2one_color_message": "Pays late",
            }
        )
        cls.target_hidden = Target.create(
            {
                "name": "Confidential",
                "many2one_color": "critical",
                "many2one_color_message": "Blocked",
            }
        )
        Record = cls.env["many2one.color.test.record"]
        cls.record_warning = Record.create(
            {"name": "Order 1", "target_id": cls.target_warning.id}
        )
        cls.record_hidden = Record.create(
            {"name": "Order 2", "target_id": cls.target_hidden.id}
        )

    def test_session_info_lists_color_models(self):
        """The web client learns which concrete models provide a color state."""
        self.authenticate(self.user.login, self.user.login)
        response = self.url_open(
            "/web/session/get_session_info",
            data=json.dumps({"jsonrpc": "2.0", "method": "call", "params": {}}),
            headers={"Content-Type": "application/json"},
        )
        response.raise_for_status()
        color_models = response.json()["result"]["many2one_color_models"]
        self.assertIn("many2one.color.test.target", color_models)
        self.assertNotIn("many2one.color.mixin", color_models)
        self.assertNotIn("many2one.color.test.record", color_models)

    def test_web_read_colors_of_unreadable_target(self):
        """A many2one to a record the user cannot read shows it without color.

        The view must still load: the color fields are read as sub-fields of
        the many2one value, like the web client does for every many2one to a
        model inheriting the mixin.
        """
        records = (self.record_warning | self.record_hidden).with_user(self.user)
        result = records.web_read({"name": {}, "target_id": {"fields": COLOR_SPEC}})
        self.assertEqual(
            [values["target_id"] for values in result],
            [
                {
                    "id": self.target_warning.id,
                    "display_name": "Late payer",
                    "many2one_color": "warning",
                    "many2one_color_message": "Pays late",
                },
                {
                    "id": self.target_hidden.id,
                    "display_name": "Confidential",
                    "many2one_color": False,
                    "many2one_color_message": False,
                },
            ],
        )

    def test_web_read_other_fields_of_unreadable_target(self):
        """Only the color fields fall back: other fields still need read access."""
        with self.assertRaises(AccessError):
            self.target_hidden.with_user(self.user).web_read({"name": {}})
