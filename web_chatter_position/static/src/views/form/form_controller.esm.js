/*
    Copyright 2026 ForgeFlow S.L. (https://www.forgeflow.com).
    License LGPL-3.0 or later (https://www.gnu.org/licenses/lgpl).
*/
import {useState, useSubEnv} from "@odoo/owl";

import {SIZES} from "@web/core/ui/ui_service";
import {patch} from "@web/core/utils/patch";
import {FormController} from "@web/views/form/form_controller";

patch(FormController.prototype, {
    setup() {
        super.setup(...arguments);
        this.chatterPositionState = useState({
            currentPosition: odoo.web_chatter_position || "auto",
        });
        // Read by the FormRenderer: changing the position re-renders the form
        // with the right layout (see web_chatter_position.esm.js)
        useSubEnv({chatterPositionState: this.chatterPositionState});
    },

    onClickChangePosition() {
        this.chatterPositionState.currentPosition =
            this.chatterPositionState.currentPosition === "bottom" ? "sided" : "bottom";
    },

    get isChatterToggleVisible() {
        if (this.env.inDialog || this.env.isSmall) {
            return false;
        }
        if (this.ui.size < SIZES.XXL) {
            return false;
        }
        const xmlDoc = this.archInfo?.xmlDoc;
        if (!xmlDoc) {
            return false;
        }
        return Boolean(xmlDoc.querySelector("chatter"));
    },
});
