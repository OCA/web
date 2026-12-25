# Copyright 2019 Alexandre Díaz <dev@redneboa.es>
# License AGPL-3.0 or later (https://www.gnu.org/licenses/agpl).

from odoo.tests import common

from odoo.addons.web_company_color.hooks import post_init_hook, uninstall_hook

from ..models.res_company import URL_BASE


class TestHooks(common.TransactionCase):
    def test_post_init_hook_refreshes_company_scss(self):
        attachment = self.env["ir.attachment"].search(
            [("url", "=", self.env.company.scss_get_url())]
        )
        attachment.unlink()
        post_init_hook(self.env)
        attachment = self.env["ir.attachment"].search(
            [("url", "=", self.env.company.scss_get_url())]
        )
        self.assertTrue(attachment, "post_init_hook should create SCSS attachments")

    def test_uninstall_hook_removes_company_scss(self):
        self.env.company.scss_create_or_update_attachment()
        self.assertTrue(
            self.env["ir.attachment"].search_count([("url", "=like", f"{URL_BASE}%")])
        )
        uninstall_hook(self.env)
        self.assertFalse(
            self.env["ir.attachment"].search_count([("url", "=like", f"{URL_BASE}%")])
        )
