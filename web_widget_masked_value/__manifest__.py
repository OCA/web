# Copyright 2026 KMEE
# License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl).

{
    "name": "Web Widget Masked Value",
    "summary": "Mask values behind an eye icon until the user reveals them",
    "version": "18.0.1.0.0",
    "category": "Web",
    "license": "AGPL-3",
    "author": "KMEE,Odoo Community Association (OCA)",
    "maintainers": ["mileo"],
    "website": "https://github.com/OCA/web",
    "depends": ["web"],
    "assets": {
        "web.assets_backend": [
            "web_widget_masked_value/static/src/**/*",
        ],
        "web.assets_unit_tests": [
            "web_widget_masked_value/static/tests/**/*",
        ],
    },
    "installable": True,
}
