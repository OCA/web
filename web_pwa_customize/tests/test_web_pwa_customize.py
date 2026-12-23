# Copyright 2024 Tecnativa - Víctor Martínez
# License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl).

import base64
import io

from PIL import Image

from odoo import exceptions
from odoo.tests.common import tagged

from odoo.addons.base.tests.common import HttpCaseWithUserDemo


@tagged("-at_install", "post_install")
class TestWebPwaCustomize(HttpCaseWithUserDemo):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        icp = cls.env["ir.config_parameter"].sudo()
        icp.set_str("pwa.manifest.short_name", "SHORT-NAME")
        icp.set_str("pwa.manifest.background_color", "#2E69B5")
        icp.set_str("pwa.manifest.theme_color", "#2E69B4")

    def test_webmanifest_customize(self):
        response = self.url_open("/web/manifest.webmanifest")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers["Content-Type"], "application/manifest+json")
        data = response.json()
        self.assertEqual(data["short_name"], "SHORT-NAME")
        self.assertEqual(data["background_color"], "#2E69B5")
        self.assertEqual(data["theme_color"], "#2E69B4")

    def test_pwa_settings_processing(self):
        """Test the settings logic and icon attachment generation"""
        # 1. Test PNG (valid 512x512)
        img = Image.new("RGB", (512, 512), color="red")
        img_byte_arr = io.BytesIO()
        img.save(img_byte_arr, format="PNG")
        icon_base64 = base64.b64encode(img_byte_arr.getvalue()).decode()
        config = self.env["res.config.settings"].create(
            {
                "pwa_short_name": "New Name",
                "pwa_icon": icon_base64,
            }
        )
        config.execute()
        # Check manifest endpoint with icons
        response = self.url_open("/web/manifest.webmanifest")
        data = response.json()
        self.assertIn("icons", data)
        self.assertGreaterEqual(len(data["icons"]), 6)
        for icon_entry in data["icons"]:
            self.assertEqual(icon_entry.get("purpose"), "any maskable")
        # 2. Test SVG (valid)
        svg_content = (
            '<svg width="100" height="100">'
            '<circle cx="50" cy="50" r="40" stroke="green" '
            'stroke-width="4" fill="yellow" />'
            "</svg>"
        )
        svg_base64 = base64.b64encode(svg_content.encode("utf-8")).decode()
        config.write({"pwa_icon": svg_base64})
        config.execute()
        response = self.url_open("/web/manifest.webmanifest")
        data = response.json()
        self.assertEqual(len(data["icons"]), 1)
        self.assertEqual(data["icons"][0]["type"], "image/svg+xml")
        self.assertEqual(data["icons"][0]["purpose"], "any maskable")
        # 3. Test Clearing Icons
        config.write({"pwa_icon": False})
        config.execute()
        attachments = self.env["ir.attachment"].search(
            [("url", "like", "/web_pwa_customize/icon")]
        )
        self.assertEqual(len(attachments), 0)
        # 4. Test PNG too small (< 512x512)
        small_img = Image.new("RGB", (100, 100), color="blue")
        small_img_byte_arr = io.BytesIO()
        small_img.save(small_img_byte_arr, format="PNG")
        small_icon_base64 = base64.b64encode(small_img_byte_arr.getvalue()).decode()
        with self.assertRaises(exceptions.UserError):
            config.write({"pwa_icon": small_icon_base64})
            config.execute()
        # 5. Test File too large (> 2 MB)
        large_content = b"0" * 2196609
        large_base64 = base64.b64encode(large_content).decode()
        with self.assertRaisesRegex(exceptions.UserError, "2 MB"):
            config.write({"pwa_icon": large_base64})
            config.execute()
        # 6. Test Invalid Image type (gif)
        gif_img = Image.new("RGB", (512, 512), color="green")
        gif_byte_arr = io.BytesIO()
        gif_img.save(gif_byte_arr, format="GIF")
        gif_base64 = base64.b64encode(gif_byte_arr.getvalue()).decode()
        with self.assertRaises(exceptions.UserError):
            config.write({"pwa_icon": gif_base64})
            config.execute()

    def test_pwa_icon_rewrites_existing_attachment(self):
        """_write_icon_to_attachment updates an attachment when the URL exists."""
        img = Image.new("RGB", (512, 512), color="red")
        img_byte_arr = io.BytesIO()
        img.save(img_byte_arr, format="PNG")
        icon_base64 = base64.b64encode(img_byte_arr.getvalue()).decode()
        config = self.env["res.config.settings"].create({"pwa_icon": icon_base64})
        url = "/web_pwa_customize/icon.png"
        config._write_icon_to_attachment(".png", "image/png")
        attachment = self.env["ir.attachment"].search([("url", "=", url)])
        self.assertEqual(len(attachment), 1)
        attachment_id = attachment.id
        config._write_icon_to_attachment(".png", "image/png")
        attachment_after = self.env["ir.attachment"].search([("url", "=", url)])
        self.assertEqual(len(attachment_after), 1)
        self.assertEqual(attachment_after.id, attachment_id)

    def test_get_pwa_icon_returns_single_record(self):
        """SVG is preferred and a single record is returned with duplicate icons."""
        attachment_model = self.env["ir.attachment"].sudo()
        attachment_model.create(
            {
                "name": "/web_pwa_customize/icon.png",
                "url": "/web_pwa_customize/icon.png",
                "type": "binary",
                "raw": b"png",
                "mimetype": "image/png",
            }
        )
        attachment_model.create(
            {
                "name": "/web_pwa_customize/icon.svg",
                "url": "/web_pwa_customize/icon.svg",
                "type": "binary",
                "raw": b"<svg/>",
                "mimetype": "image/svg+xml",
            }
        )
        pwa_icon = attachment_model._get_pwa_icon()
        self.assertEqual(len(pwa_icon), 1)
        self.assertEqual(pwa_icon.url, "/web_pwa_customize/icon.svg")

    def test_get_pwa_icon_returns_empty_without_attachments(self):
        attachment_model = self.env["ir.attachment"].sudo()
        attachment_model.search([("url", "like", "/web_pwa_customize/icon")]).unlink()
        pwa_icon = attachment_model._get_pwa_icon()
        self.assertFalse(pwa_icon)

    def test_default_get_colors(self):
        """Test default colors are set in res.config.settings"""
        # Clear ICP to test defaults
        icp = self.env["ir.config_parameter"].sudo()
        icp.set_str("pwa.manifest.background_color", False)
        icp.set_str("pwa.manifest.theme_color", False)

        res = self.env["res.config.settings"].default_get(
            ["pwa_background_color", "pwa_theme_color"]
        )
        self.assertEqual(res.get("pwa_background_color"), "#714B67")
        self.assertEqual(res.get("pwa_theme_color"), "#714B67")

    def test_web_client_meta_tags(self):
        self.authenticate("admin", "admin")
        html = self.url_open("/odoo").text
        self.assertIn('<meta name="theme-color" content="#2E69B4"', html)
        self.assertIn(
            '<meta name="apple-mobile-web-app-title" content="SHORT-NAME"', html
        )

    def test_save_settings_without_any_icon(self):
        attachments = self.env["ir.attachment"].sudo()
        attachments.search([("url", "like", "/web_pwa_customize/icon")]).unlink()
        self.env["res.config.settings"].create({}).set_values()
        self.assertFalse(
            attachments.search([("url", "like", "/web_pwa_customize/icon")])
        )
