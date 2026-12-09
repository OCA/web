import {SearchBar} from "@web/search/search_bar/search_bar";
import {patch} from "@web/core/utils/patch";
import {useExternalListener} from "@odoo/owl";

patch(SearchBar.prototype, {
    setup(...args) {
        super.setup(...args);
        this._searchWithAndShiftPressed = false;

        const syncShiftState = (ev) => {
            this._searchWithAndShiftPressed = Boolean(ev.shiftKey);
        };
        useExternalListener(document, "keydown", syncShiftState, {capture: true});
        useExternalListener(document, "keyup", syncShiftState, {capture: true});
    },

    getDropdownNavigation() {
        const originalNav = super.getDropdownNavigation(...arguments);
        originalNav.hotkeys["shift+enter"] = {
            bypassEditableProtection: true,
            isAvailable: ({navigator}) => Boolean(navigator.activeItem),
            callback: (navigator) => {
                const item = this.items[navigator.activeItemIndex];
                if (item) {
                    this._searchWithAndShiftPressed = true;
                    this.selectItem(item);
                }
            },
        };
        return originalNav;
    },

    selectItem() {
        const isShiftPressed = Boolean(
            (window.event && window.event.shiftKey) || this._searchWithAndShiftPressed
        );
        if (this.env.searchModel) {
            this.env.searchModel._searchWithAndShift = isShiftPressed;
        }
        try {
            return super.selectItem(...arguments);
        } finally {
            if (this.env.searchModel) {
                this.env.searchModel._searchWithAndShift = false;
            }
            this._searchWithAndShiftPressed = false;
        }
    },
});
