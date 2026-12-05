import {SearchModel} from "@web/search/search_model";
import {browser} from "@web/core/browser/browser";
import {deepCopy} from "@web/core/utils/objects";
import {patch} from "@web/core/utils/patch";

patch(SearchModel.prototype, {
    // In Odoo 20 the group by is computed from the query, so it changes at once.
    // While auto search is off, keep returning the group by of the last search.
    get groupBy() {
        if (this.frozenGroupBy) {
            return deepCopy(this.frozenGroupBy);
        }
        return super.groupBy;
    },

    freezeGroupBy() {
        this.frozenGroupBy = undefined;
        this.frozenGroupBy = this.groupBy;
    },

    unfreezeGroupBy() {
        this.frozenGroupBy = undefined;
    },

    async _notify() {
        const deactivateAutoSearch =
            browser.localStorage.getItem(
                `odoo.deactivateAutoSearch.${this.resModel}`
            ) === "true";
        if (deactivateAutoSearch) {
            if (this.blockNotification) {
                return;
            }
            // Do not reset the cached domain, context and order by here. In Odoo 20
            // the view renders again when the query changes, and it must keep
            // reading the old search until the user clicks the search icon.
            await this._reloadSections();
            this.trigger("force-search-bar-update");
            return;
        }
        return super._notify(...arguments);
    },

    async trigger_search() {
        if (this.blockNotification) {
            return;
        }
        this.unfreezeGroupBy();
        this._reset();
        await this._reloadSections();
        this.freezeGroupBy();
        this.trigger("update");
    },
});
