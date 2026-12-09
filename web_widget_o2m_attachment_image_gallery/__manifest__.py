# Copyright 2026 Tecnativa - Víctor Martínez
# License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl).

{
    "name": "Widget o2m Attachment Image Gallery Widget",
    "version": "19.0.1.0.0",
    "license": "AGPL-3",
    "author": "Tecnativa, Odoo Community Association (OCA)",
    "website": "https://github.com/OCA/web",
    "depends": ["web", "mail"],
    "assets": {
        "web.assets_backend": [
            "web_widget_o2m_attachment_image_gallery/static/src/**/*.js",
            "web_widget_o2m_attachment_image_gallery/static/src/**/*.xml",
        ],
        "web.assets_unit_tests": [
            "web_widget_o2m_attachment_image_gallery/static/tests/**/*",
        ],
    },
    "installable": True,
    "maintainers": ["victoralmau"],
}
