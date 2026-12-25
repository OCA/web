# License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl).
# Copyright 2020 Tecnativa - João Marques
# Copyright 2022 Tecnativa - Víctor Martínez
import odoo.tests
from odoo.exceptions import UserError
from odoo.tests import TransactionCase, new_test_user


@odoo.tests.tagged("post_install", "-at_install")
class TestTour(odoo.tests.HttpCase):
    def setUp(self):
        super().setUp()
        new_test_user(
            self.env,
            login="user_not_export",
            password="user_not_export",
            groups="base.group_user",
        )
        new_test_user(
            self.env,
            login="user_export_xlsx",
            password="user_export_xlsx",
            groups=("base.group_user,web_disable_export_group.group_export_xlsx_data"),
        )

    def test_admin(self):
        self.start_tour("/web", "export_tour_xlsx_button_ok", login="admin")

    def test_user_not_export(self):
        self.start_tour("/web", "export_tour_xlsx_button_ko", login="user_not_export")

    def test_user_export_xlsx(self):
        self.start_tour("/web", "export_tour_xlsx_button_ok", login="user_export_xlsx")


class TestExportData(TransactionCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.partner = cls.env["res.partner"].create({"name": "Export test"})
        cls.user_with_export = new_test_user(
            cls.env,
            login="user_export_data",
            password="user_export_data",
            groups="base.group_user,web_disable_export_group.group_export_xlsx_data",
        )
        cls.user_without_export = new_test_user(
            cls.env,
            login="user_no_export_data",
            password="user_no_export_data",
            groups="base.group_user",
        )

    def test_direct_export_group_uses_rows(self):
        result = self.partner.with_user(self.user_with_export).export_data(["name"])

        self.assertEqual(result, {"datas": [[self.partner.name]]})

    def test_other_users_use_standard_export(self):
        with self.assertRaises(UserError):
            self.partner.with_user(self.user_without_export).export_data(["name"])
