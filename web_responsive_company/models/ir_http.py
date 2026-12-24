# Copyright (C) 2021-Today: GRAP (http://www.grap.coop)
# @author: Sylvain LE GAL (https://twitter.com/legalsylvain)
# License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl.html).

from odoo import models
from odoo.http import request


class IrHttp(models.AbstractModel):
    _inherit = "ir.http"

    def session_info(self):
        res = super().session_info()
        user = request.env.user

        if not self.env.user.has_group("base.group_user"):
            return res

        for company in user.company_ids:
            res["user_companies"]["allowed_companies"][company.id].update(
                {
                    "menu_background_color": company.menu_background_color,
                    "menu_font_color": company.menu_font_color,
                }
            )

        #     # Lazy dependency to res_company_code module
        #     # if installed, return code and complete name
        #     # to allow to display code separately, and
        #     # search by code and name. (complete_name)
        #     companies.append(
        #         {
        #             "id": company.id,
        #             "code": "code" in company._fields and company.code or "",
        #             "name": company.name,
        #             "complete_name": "complete_name" in company._fields
        #             and company.complete_name
        #             or company.name,
        #         }
        #     )
        # res["allowed_companiescomplete_companies"] = companies
        # print(res)
        return res


bob = {
    "uid": 2,
    "is_system": True,
    "is_admin": True,
    "user_context": {"lang": "fr_FR", "tz": "Europe/Paris", "uid": 2},
    "db": "web_responsive_company_2",
    "server_version": "16.0",
    "server_version_info": (16, 0, 0, "final", 0, ""),
    "support_url": "https://www.odoo.com/buy",
    "name": "Mitchell Admin",
    "username": "admin",
    "partner_display_name": "YourCompany, Mitchell Admin",
    "company_id": 1,
    "partner_id": 3,
    "web.base.url": "http://localhost:8016",
    "active_ids_limit": 20000,
    "profile_session": None,
    "profile_collectors": None,
    "profile_params": None,
    "max_file_upload_size": 134217728,
    "home_action_id": False,
    "cache_hashes": {
        "translations": "f0deb09ecfdee611d11b7ea6c3c287bcd4d5ccb8",
        "load_menus": "679e093fac002f3b284b51018f0a4c6503562afb391603e89e7e6be0929be9a2",
    },
    "currencies": {1: {"symbol": "€", "position": "after", "digits": [69, 2]}},
    "bundle_params": {"lang": "fr_FR", "debug": "assets"},
    "user_companies": {
        "current_company": 1,
        "allowed_companies": {
            5: {"id": 5, "name": "Acsone", "sequence": 10},
            6: {"id": 6, "name": "Akretion", "sequence": 10},
            4: {"id": 4, "name": "Camp To Camp", "sequence": 10},
            7: {"id": 7, "name": "Coop It Easy", "sequence": 10},
            3: {"id": 3, "name": "GRAP", "sequence": 10},
            2: {"id": 2, "name": "Tecnativa", "sequence": 10},
            1: {"id": 1, "name": "YourCompany", "sequence": 0},
        },
    },
    "show_effect": True,
    "display_switch_company_menu": True,
    "web_tours": [],
    "tour_disable": True,
    "notification_type": "email",
    "complete_companies": [
        {
            "id": 5,
            "code": "",
            "name": "Acsone",
            "complete_name": "Acsone",
            "menu_background_color": "#62a0ea",
            "menu_font_color": False,
        },
        {
            "id": 6,
            "code": "",
            "name": "Akretion",
            "complete_name": "Akretion",
            "menu_background_color": "#ffbe6f",
            "menu_font_color": False,
        },
        {
            "id": 4,
            "code": "",
            "name": "Camp To Camp",
            "complete_name": "Camp To Camp",
            "menu_background_color": "#f9f06b",
            "menu_font_color": False,
        },
        {
            "id": 7,
            "code": "",
            "name": "Coop It Easy",
            "complete_name": "Coop It Easy",
            "menu_background_color": False,
            "menu_font_color": False,
        },
        {
            "id": 3,
            "code": "",
            "name": "GRAP",
            "complete_name": "GRAP",
            "menu_background_color": "#CCF",
            "menu_font_color": "#000",
        },
        {
            "id": 2,
            "code": "",
            "name": "Tecnativa",
            "complete_name": "Tecnativa",
            "menu_background_color": "#f9f06b",
            "menu_font_color": False,
        },
        {
            "id": 1,
            "code": "",
            "name": "YourCompany",
            "complete_name": "YourCompany",
            "menu_background_color": False,
            "menu_font_color": False,
        },
    ],
}
