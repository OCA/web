# Copyright 2026 Tecnativa - Sergio Teruel
# License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl).
from odoo.tests import tagged

from odoo.addons.web.tests.test_js import WebSuite


@tagged("post_install", "-at_install")
class TestWebRefresherHoot(WebSuite):
    def get_hoot_filters(self):
        self._test_params = [("+", "@web_refresher")]
        return super().get_hoot_filters()

    def test_web_refresher(self):
        self.test_unit_desktop()
