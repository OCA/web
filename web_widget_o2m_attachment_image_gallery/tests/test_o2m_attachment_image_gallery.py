# Copyright 2026 Omar A. Saeed
# License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl)

import odoo

from odoo.addons.web.tests.test_js import WebSuite


@odoo.tests.tagged("post_install", "-at_install")
class TestO2mAttachmentImageGalleryHoot(WebSuite):
    def get_hoot_filters(self):
        self._test_params = [("+", "@web_widget_o2m_attachment_image_gallery")]
        return super().get_hoot_filters()

    def test_o2m_attachment_image_gallery(self):
        self.test_unit_desktop()
