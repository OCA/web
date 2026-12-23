# License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl).
import re

from odoo.tests import HttpCase, tagged


@tagged("post_install", "-at_install")
class TestThemeColor(HttpCase):
    def _replace_theme_color(self):
        """Replace the tag like a module that is installed later"""
        self.env["ir.ui.view"].create(
            {
                "name": "Another theme color",
                "type": "qweb",
                "mode": "extension",
                "inherit_id": self.env.ref("web.webclient_bootstrap").id,
                "arch": """
                    <xpath expr="//meta[@name='theme-color']" position="replace">
                        <meta name="theme-color" content="#123456"/>
                    </xpath>
                """,
            }
        )

    def _get_theme_color_tags(self, **company_values):
        company = self.env["res.company"].create(
            {"name": "Company Test", **company_values}
        )
        self.env.ref("base.user_admin").company_ids |= company
        self.authenticate("admin", "admin")
        self.opener.cookies["cids"] = str(company.id)
        html = self.url_open("/odoo").text
        return re.findall(r'<meta name="theme-color" content="([^"]*)"', html)

    def test_theme_color(self):
        self.assertEqual(
            self._get_theme_color_tags(color_navbar_bg="desaturate(#d2e1dd, 30%)"),
            ["#dadada"],
        )

    def test_theme_color_replaced_by_other_view(self):
        """The color is applied after views of modules installed later."""
        self._replace_theme_color()
        self.assertEqual(
            self._get_theme_color_tags(color_navbar_bg="desaturate(#d2e1dd, 30%)"),
            ["#dadada"],
        )

    def test_no_color_keeps_theme_color_of_other_view(self):
        """Without a company color the existing tag is kept."""
        self._replace_theme_color()
        self.assertEqual(self._get_theme_color_tags(), ["#123456"])
