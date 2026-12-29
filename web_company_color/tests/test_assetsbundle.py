# Copyright 2019 Alexandre Díaz <dev@redneboa.es>
# License AGPL-3.0 or later (https://www.gnu.org/licenses/agpl).

from unittest.mock import MagicMock, patch

from odoo.tests import common

from odoo.addons.web_company_color.models import res_company as res_company_module
from odoo.addons.web_company_color.models.assetsbundle import AssetsBundleCompanyColor


class TestAssetsBundleCompanyColor(common.TransactionCase):
    def _bundle(self):
        return AssetsBundleCompanyColor(
            "web_company_color.company_color_assets", [], env=self.env
        )

    def test_get_company_color_asset_node_uses_active_company(self):
        company = self.env["res.company"].create({"name": "Cookie Company"})
        self.env.user.company_ids |= company
        mock_request = MagicMock()
        mock_request.httprequest = MagicMock()
        mock_request.httprequest.cookies.get.return_value = str(company.id)
        with patch.dict(res_company_module.__dict__, {"request": mock_request}):
            self.assertEqual(
                self._bundle().get_company_color_asset_node(),
                company.scss_get_url(),
            )
