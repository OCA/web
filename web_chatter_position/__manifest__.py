# Copyright 2022 Hynsys Technologies
# Copyright 2024 Alitec Pte Ltd
# Copyright 2026 ForgeFlow S.L. (https://www.forgeflow.com)
# Copyright 2026 Camptocamp SA (https://www.camptocamp.com)
# License LGPL-3.0 or later (http://www.gnu.org/licenses/lgpl).

{
    "name": "Chatter Position",
    "summary": "Configurable chatter position with draggable splitter"
    " and PDF preview toggle",
    "version": "20.0.2.0.0",
    "author": "Hynsys Technologies, Camptocamp, Alitec Pte Ltd,"
    " Odoo Community Association (OCA)",
    "maintainers": ["trisdoan"],
    "website": "https://github.com/OCA/web",
    "license": "LGPL-3",
    "category": "Extra Tools",
    "depends": ["web", "mail"],
    "data": ["views/res_users.xml", "views/web.xml"],
    "assets": {
        "web.assets_backend": [
            "/web_chatter_position/static/src/**/*.js",
            "/web_chatter_position/static/src/**/*.scss",
            (
                "after",
                "/web/static/src/views/form/form_controller.xml",
                "/web_chatter_position/static/src/views/form/form_controller.xml",
            ),
        ],
    },
}
