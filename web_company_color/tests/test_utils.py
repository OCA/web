# Copyright 2019 Alexandre Díaz <dev@redneboa.es>
# License AGPL-3.0 or later (https://www.gnu.org/licenses/agpl).

from PIL import Image

from odoo.tests import common

from odoo.addons.web_company_color.utils import image_to_rgb, n_rgb_to_hex


class TestUtils(common.TransactionCase):
    def test_n_rgb_to_hex(self):
        self.assertEqual(n_rgb_to_hex(0, 1, 0), "#00ff00")

    def test_image_to_rgb_converts_non_rgba(self):
        img = Image.new("RGB", (8, 8), (0, 128, 0))
        r, g, b = image_to_rgb(img)
        self.assertAlmostEqual(r, 0.0, places=2)
        self.assertAlmostEqual(g, 1.0, places=2)
        self.assertAlmostEqual(b, 0.0, places=2)

    def test_image_to_rgb_ignores_white_pixels(self):
        img = Image.new("RGBA", (80, 80), (255, 255, 255, 255))
        img.paste((0, 0, 255, 255), (0, 0, 40, 80))
        r, g, b = image_to_rgb(img)
        self.assertGreater(b, r)
        self.assertGreater(b, g)
