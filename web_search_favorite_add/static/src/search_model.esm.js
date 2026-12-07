/* Copyright 2026 ForgeFlow S.L. (https://www.forgeflow.com)
 * License LGPL-3.0 or later (http://www.gnu.org/licenses/lgpl.html). */
import {SearchModel} from "@web/search/search_model";
import {patch} from "@web/core/utils/patch";

patch(SearchModel.prototype, {
    isSearchItemInQuery(searchItemId) {
        return this.query.some((queryElem) => queryElem.searchItemId === searchItemId);
    },
    addFavoriteToSearch(favoriteId) {
        const favorite = this.searchItems[favoriteId];
        if (favorite?.type !== "favorite" || this.isSearchItemInQuery(favoriteId)) {
            return;
        }
        const addedFilter = Object.values(this.searchItems).find(
            (searchItem) => searchItem.addedFavoriteId === favoriteId
        );
        if (!addedFilter) {
            this.createNewFilters([
                {
                    description: favorite.description,
                    domain: favorite.domain,
                    addedFavoriteId: favoriteId,
                },
            ]);
        } else if (!this.isSearchItemInQuery(addedFilter.id)) {
            this.toggleSearchItem(addedFilter.id);
        }
    },
});
