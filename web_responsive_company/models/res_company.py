# Copyright 2026-Today: Sylvain LE GAL - GRAP (http://www.grap.coop)
# License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl.html).

from odoo import fields, models


class ResCompany(models.Model):
    _inherit = "res.company"

    menu_background_color = fields.Char(default="#F5F5F5")
    menu_font_color = fields.Char(default="#495057")
