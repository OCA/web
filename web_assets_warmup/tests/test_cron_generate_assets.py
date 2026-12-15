# Copyright 2026 Akretion (https://www.akretion.com).
# License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl)

from unittest import mock

from odoo.tests.common import TransactionCase


class TestCronGenerateAssets(TransactionCase):
    def _get_report_css_attachments(self):
        return self.env["ir.attachment"].search(
            [("url", "=like", "/web/assets/%/web.report_assets_common.min.css")]
        )

    def test_cron_generate_assets(self):
        self._get_report_css_attachments().unlink()
        self.env.registry.clear_caches()
        self.assertFalse(self._get_report_css_attachments())
        with mock.patch.object(self.env.cr, "commit") as commit:
            self.env["ir.actions.report"].cron_generate_assets()
        commit.assert_not_called()
        self.assertTrue(self._get_report_css_attachments())
