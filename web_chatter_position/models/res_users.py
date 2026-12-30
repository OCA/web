# Copyright 2022 Hynsys Technologies
# Copyright 2026 Camptocamp SA
# License LGPL-3.0 or later (http://www.gnu.org/licenses/lgpl).

from odoo import fields, models


class ResUsers(models.Model):
    _inherit = "res.users"

    chatter_position = fields.Selection(
        [
            ("auto", "Automatic"),
            ("bottom", "Bottom"),
            ("sided", "Sided"),
        ],
        default="auto",
        user_writeable=True,
    )
    chatter_hide_attachment_preview = fields.Boolean(
        string="Hide PDF preview (bottom layout)",
        help="When the chatter is set to Bottom and a PDF attachment is present, "
        "hide the preview pane so the chatter takes the full bottom row.",
        user_writeable=True,
    )
