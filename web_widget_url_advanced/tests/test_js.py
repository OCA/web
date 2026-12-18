# License LGPLv3.0 or later (https://www.gnu.org/licenses/lgpl-3.0.en.html).
from odoo.tests import HttpCase, tagged


@tagged("post_install", "-at_install")
class TestUrlWidgetJs(HttpCase):
    def test_url_widget_js(self):
        self.browser_js(
            "/web/tests?headless&loglevel=2&preset=desktop&timeout=15000"
            "&filter=web_widget_url_advanced",
            "",
            "",
            login="admin",
            timeout=600,
            success_signal="[HOOT] Test suite succeeded",
        )
