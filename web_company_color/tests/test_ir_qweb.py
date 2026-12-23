# Copyright 2019 Alexandre Díaz <dev@redneboa.es>
# License AGPL-3.0 or later (https://www.gnu.org/licenses/agpl).

from odoo.tests import common

BUNDLE = "web_company_color.company_color_assets"
CUSTOM_COLORS_PREFIX = "/web_company_color/static/src/scss/custom_colors."


class TestIrQWeb(common.TransactionCase):
    def test_get_asset_content_special_bundle(self):
        files, external = self.env["ir.qweb"]._get_asset_content(BUNDLE)
        self.assertEqual(files, [])
        self.assertEqual(external, [])

    def test_get_asset_links_injects_active_company_scss(self):
        company = self.env.company
        company.sudo().write({"color_navbar_bg": "#112233"})
        links = self.env["ir.qweb"]._get_asset_links(BUNDLE, css=True, js=False)
        self.assertIn(company.scss_get_url(), links)

    def test_get_asset_nodes_strips_scss_link_type(self):
        nodes = self.env["ir.qweb"]._get_asset_nodes(BUNDLE, css=True, js=False)
        custom_links = [
            attributes
            for tag, attributes in nodes
            if tag == "link"
            and attributes.get("href", "").startswith(CUSTOM_COLORS_PREFIX)
        ]
        self.assertTrue(custom_links, "expected a custom company color link node")
        for attributes in custom_links:
            self.assertNotIn("type", attributes)
