# Copyright 2026 glueckkanja AG
# License AGPL-3.0 or later (https://www.gnu.org/licenses/agpl).

from odoo import fields, models


class Many2oneColorTestTarget(models.Model):
    _name = "many2one.color.test.target"
    _inherit = ["many2one.color.mixin"]
    _description = "Many2one Color Test Target"

    name = fields.Char()


class Many2oneColorTestRecord(models.Model):
    _name = "many2one.color.test.record"
    _description = "Many2one Color Test Record"

    name = fields.Char()
    target_id = fields.Many2one("many2one.color.test.target")
