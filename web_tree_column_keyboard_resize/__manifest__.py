# Copyright 2026 ForgeFlow (https://www.forgeflow.com)
# License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl)

{
    "name": "Web Tree Column Keyboard Resize",
    "summary": "Allow resizing tree view columns using keyboard shortcuts",
    "version": "19.0.1.0.0",
    "category": "Extra Tools",
    "website": "https://github.com/OCA/web",
    "author": "ForgeFlow, Odoo Community Association (OCA)",
    "license": "AGPL-3",
    "depends": ["web"],
    "assets": {
        "web.assets_backend": [
            "web_tree_column_keyboard_resize/static/src/js/list_renderer.esm.js",
        ],
        "web.assets_unit_tests": [
            "web_tree_column_keyboard_resize/static/tests/**/*",
        ],
    },
}
