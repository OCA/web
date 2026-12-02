# Copyright 2020 Camptocamp SA
# License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl)

import logging

from odoo import api, models

logger = logging.getLogger(__name__)


class IrActionsReport(models.Model):
    _inherit = "ir.actions.report"

    @api.model
    def cron_generate_assets(self):
        """Ensure that the assets are well-generated in the database."""
        logger.info("Ensure that assets are generated and stored in the database...")
        # Call `_get_asset_nodes` as done when printing a report based on
        # `web.report_layout` and `web.minimal_layout` templates
        qweb = self.env["ir.qweb"].with_context(
            commit_assetsbundle=False, inherit_branding=False
        )
        bundles = [
            "web.report_assets_common",
            "web.assets_common",
            "web.report_assets_pdf",
        ]
        for bundle in bundles:
            qweb._get_asset_nodes(bundle, css=True, js=True, debug=False)
        logger.info("Ensure that assets are generated and stored in the database: done")
        return True
