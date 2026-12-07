/* Copyright 2026 ForgeFlow S.L. (https://www.forgeflow.com)
 * License LGPL-3.0 or later (http://www.gnu.org/licenses/lgpl.html). */
import {SearchBarMenu} from "@web/search/search_bar_menu/search_bar_menu";
import {patch} from "@web/core/utils/patch";

patch(SearchBarMenu.prototype, {
    onFavoriteClickCapture(ev) {
        this.addFavoriteOnSelect = ev.shiftKey;
    },
    onAddFavorite(itemId) {
        this.addFavoriteOnSelect = false;
        this.env.searchModel.addFavoriteToSearch(itemId);
    },
    onFavoriteSelected(itemId) {
        const searchModel = this.env.searchModel;
        if (this.addFavoriteOnSelect && !searchModel.isSearchItemInQuery(itemId)) {
            this.onAddFavorite(itemId);
            return;
        }
        this.addFavoriteOnSelect = false;
        super.onFavoriteSelected(itemId);
    },
});
