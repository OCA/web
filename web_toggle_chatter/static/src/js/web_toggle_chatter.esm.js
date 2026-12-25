import {FormController} from "@web/views/form/form_controller";
import {_t} from "@web/core/l10n/translation";
import {browser} from "@web/core/browser/browser";
import {patch} from "@web/core/utils/patch";
import {proxy} from "@odoo/owl";

const STORAGE_KEY = "web_toggle_chatter.hidden";

patch(FormController.prototype, {
    setup() {
        super.setup(...arguments);
        this.chatterToggle = proxy({
            hidden: browser.localStorage.getItem(STORAGE_KEY) === "true",
        });
    },

    get className() {
        return {
            ...super.className,
            o_web_toggle_chatter: true,
            o_web_toggle_chatter_hidden: this.chatterToggle.hidden,
        };
    },

    get chatterToggleTitle() {
        return this.chatterToggle.hidden ? _t("Show chatter") : _t("Hide chatter");
    },

    onToggleChatter() {
        this.chatterToggle.hidden = !this.chatterToggle.hidden;
        browser.localStorage.setItem(STORAGE_KEY, this.chatterToggle.hidden);
    },
});
