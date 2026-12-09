# Copyright 2026 ForgeFlow S.L. (https://www.forgeflow.com)
# License LGPL-3.0 or later (http://www.gnu.org/licenses/lgpl.html).
{
    "name": "Web Search Favorite Add",
    "summary": "Add a favorite to the current search instead of replacing it",
    "version": "18.0.1.0.0",
    "category": "Web",
    "website": "https://github.com/OCA/web",
    "author": "ForgeFlow, Odoo Community Association (OCA)",
    "license": "LGPL-3",
    "depends": ["web"],
    "assets": {
        "web.assets_backend": ["web_search_favorite_add/static/src/**/*"],
        "web.assets_unit_tests": ["web_search_favorite_add/static/tests/**/*"],
    },
    "installable": True,
}
