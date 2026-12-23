# Copyright 2019 Tecnativa - David Vidal
# License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl.html).
{
    "name": "Web Widget Domain Editor Dialog",
    "summary": "Recovers the Domain Editor Dialog functionality",
    "version": "20.0.1.0.0",
    "category": "Web",
    "author": "Tecnativa,Odoo Community Association (OCA)",
    "website": "https://github.com/OCA/web",
    "license": "AGPL-3",
    "depends": ["web"],
    "assets": {
        "web.assets_backend": [
            "/web_widget_domain_editor_dialog/static/src/js/*.esm.js",
        ],
        "web.assets_unit_tests": [
            "web_widget_domain_editor_dialog/static/tests/**/*",
        ],
    },
    "installable": True,
}
