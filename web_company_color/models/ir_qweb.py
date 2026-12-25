# Copyright 2020 Alexandre Díaz <dev@redneboa.es>
# License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl).
from odoo import models

from .assetsbundle import AssetsBundleCompanyColor


class QWeb(models.AbstractModel):
    _inherit = "ir.qweb"

    def _get_asset_links(
        self, bundle, css=True, js=True, binary=False, debug=None, autoprefix=False
    ):
        """Inject the active company scss.

        This must be done outside of the cached methods
        (``_generate_asset_links_cache``), because their cache key does not
        depend on the company and the cached list is shared by all requests.
        """
        res = super()._get_asset_links(
            bundle,
            css=css,
            js=js,
            binary=binary,
            debug=debug,
            autoprefix=autoprefix,
        )
        if bundle == "web_company_color.company_color_assets":
            asset = AssetsBundleCompanyColor(
                bundle, [], env=self.env, css=True, js=True
            )
            # Build a new list to not alter the (possibly cached) one
            res = res + [asset.get_company_color_asset_node()]
        return res

    def _get_asset_content(self, bundle, assets_params=None):
        """Handle 'special' web_company_color bundle"""
        if bundle == "web_company_color.company_color_assets":
            return [], []
        return super()._get_asset_content(bundle, assets_params=assets_params)

    def _get_asset_nodes(
        self,
        bundle,
        css=True,
        js=True,
        binary=False,
        debug=False,
        defer_load=False,
        lazy_load=False,
        media=None,
        autoprefix=False,
    ):
        res = super()._get_asset_nodes(
            bundle,
            css=css,
            js=js,
            binary=binary,
            debug=debug,
            defer_load=defer_load,
            lazy_load=lazy_load,
            media=media,
            autoprefix=autoprefix,
        )
        for tag, attributes in res:
            if tag == "link" and attributes.get("href", "").startswith(
                "/web_company_color/static/src/scss/custom_colors."
            ):
                attributes.pop("type", None)
        return res
