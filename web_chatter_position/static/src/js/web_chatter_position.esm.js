/*
    Copyright 2023 Camptocamp SA (https://www.camptocamp.com).
    License LGPL-3.0 or later (https://www.gnu.org/licenses/lgpl).
*/

import {append, setAttributes} from "@web/core/utils/xml";
import {FormCompiler} from "@web/views/form/form_compiler";
import {FormRenderer} from "@web/views/form/form_renderer";
import {SIZES} from "@web/core/ui/ui_service";
import {patch} from "@web/core/utils/patch";
import {useState} from "@odoo/owl";

const CHATTER_SELECTOR = "t[t-component='__comp__.mailComponents.Chatter']";

/**
 * The chatter position is NOT resolved at compile time: compiled form
 * templates are cached by arch (see useViewCompiler), so anything decided
 * while compiling cannot change afterwards. Instead, the compiled template
 * calls the FormRenderer methods below, which read a reactive state shared
 * with the FormController. Toggling the position then simply re-renders the
 * form with Owl, without touching the DOM by hand.
 */
patch(FormCompiler.prototype, {
    /**
     * @override
     */
    compile(node, params) {
        const res = super.compile(node, params);
        const chatterContainerHookXml = res.querySelector(
            ".o-mail-Form-chatter:not(.o-isInFormSheetBg)"
        );
        if (
            !chatterContainerHookXml ||
            chatterContainerHookXml.parentNode.classList.contains("o_form_sheet")
        ) {
            // No chatter, or chatter explicitly placed inside the sheet
            return res;
        }
        const formSheetBgXml = res.querySelector(".o_form_sheet_bg");
        if (!formSheetBgXml || !formSheetBgXml.parentNode) {
            // Miss-config: a sheet-bg is required for the rest
            return res;
        }
        const hasPreview = Boolean(res.querySelector(".o_attachment_preview"));
        const forcedBottom = `__comp__.isChatterForcedBottom(${hasPreview})`;
        const forcedSided = `__comp__.isChatterForcedSided(${hasPreview})`;

        // Chatter inside the sheet bg, used when forced to the bottom.
        // Mail already creates one when there is an attachment preview (COMBO
        // layout), otherwise we create it from the standard one.
        let sheetBgChatterContainerHookXml = res.querySelector(
            ".o-mail-Form-chatter.o-isInFormSheetBg"
        );
        if (!sheetBgChatterContainerHookXml) {
            sheetBgChatterContainerHookXml = chatterContainerHookXml.cloneNode(true);
            sheetBgChatterContainerHookXml.removeAttribute("t-attf-class");
            sheetBgChatterContainerHookXml.removeAttribute("t-if");
            sheetBgChatterContainerHookXml.classList.add(
                "o-isInFormSheetBg",
                "w-auto",
                "mt-4",
                "mt-md-0"
            );
            setAttributes(
                sheetBgChatterContainerHookXml.querySelector(CHATTER_SELECTOR),
                {isInFormSheetBg: "true", isChatterAside: "false"}
            );
            append(formSheetBgXml, sheetBgChatterContainerHookXml);
        }
        const sheetBgTIf = sheetBgChatterContainerHookXml.getAttribute("t-if");
        setAttributes(sheetBgChatterContainerHookXml, {
            "t-if": sheetBgTIf ? `(${sheetBgTIf}) or ${forcedBottom}` : forcedBottom,
        });

        // Standard chatter (after the sheet bg): hidden when forced to the
        // bottom, displayed aside when forced to the side.
        const tIf = chatterContainerHookXml.getAttribute("t-if") || "true";
        const tAttfClass = chatterContainerHookXml.getAttribute("t-attf-class") || "";
        setAttributes(chatterContainerHookXml, {
            "t-if": `(${tIf}) and !${forcedBottom}`,
            "t-attf-class": `{{ ${forcedSided} ? "o-aside w-print-100" : "" }} ${
                tAttfClass
            }`,
        });
        const chatterContainerXml =
            chatterContainerHookXml.querySelector(CHATTER_SELECTOR);
        const isChatterAside = chatterContainerXml.getAttribute("isChatterAside");
        const isInFormSheetBg = chatterContainerXml.getAttribute("isInFormSheetBg");
        setAttributes(chatterContainerXml, {
            isChatterAside: `${forcedSided} or (${isChatterAside || "false"})`,
            isInFormSheetBg: `!${forcedSided} and (${isInFormSheetBg || "false"})`,
        });

        // Full width sheet when the chatter is set to the bottom
        setAttributes(formSheetBgXml, {
            "t-att-class": "{o_fullwidth: __comp__.isChatterPositionBottom()}",
        });
        return res;
    },
    /**
     * @override
     */
    compileForm(el, params) {
        const form = super.compileForm(el, params);
        const chatterXml = el.querySelector("chatter");
        if (!chatterXml || chatterXml.closest("sheet")) {
            return form;
        }
        const tAttfClass = form.getAttribute("t-attf-class");
        const sizeCondition = `__comp__.uiService.size < ${SIZES.XXL} ? "flex-column"`;
        if (tAttfClass && tAttfClass.includes(sizeCondition)) {
            // Keep the form in a row layout when the chatter is forced aside
            setAttributes(form, {
                "t-attf-class": tAttfClass.replace(
                    sizeCondition,
                    `__comp__.isFormColumnLayout() ? "flex-column"`
                ),
            });
        }
        return form;
    },
});

patch(FormRenderer.prototype, {
    setup() {
        super.setup(...arguments);
        // Shared with the FormController (toggle button), if any
        this.chatterPositionState = this.env.chatterPositionState
            ? useState(this.env.chatterPositionState)
            : {currentPosition: odoo.web_chatter_position || "auto"};
    },
    /**
     * @returns {Boolean} whether the user chose to display the chatter at the
     *  bottom (and the position can be forced in this context)
     */
    isChatterPositionBottom() {
        return (
            this._canForceChatterPosition() &&
            this.chatterPositionState.currentPosition === "bottom"
        );
    },
    /**
     * @param {Boolean} hasAttachmentContainer
     * @returns {Boolean} whether the chatter is displayed in the sheet bg,
     *  at the bottom, instead of the layout computed by mail
     */
    isChatterForcedBottom(hasAttachmentContainer) {
        return (
            this.isChatterPositionBottom() &&
            ["SIDE_CHATTER", "EXTERNAL_COMBO_XXL", "BOTTOM_CHATTER"].includes(
                this.mailLayout(hasAttachmentContainer)
            )
        );
    },
    /**
     * @param {Boolean} hasAttachmentContainer
     * @returns {Boolean} whether the chatter is displayed aside, instead of
     *  the bottom layout computed by mail on smaller screens
     */
    isChatterForcedSided(hasAttachmentContainer) {
        return (
            this._canForceChatterPosition() &&
            this.chatterPositionState.currentPosition === "sided" &&
            this.mailLayout(hasAttachmentContainer) === "BOTTOM_CHATTER"
        );
    },
    /**
     * @returns {Boolean} whether the form renderer stacks its content
     *  vertically (core behaviour: below XXL screens)
     */
    isFormColumnLayout() {
        if (this.uiService.size >= SIZES.XXL) {
            return false;
        }
        return !(
            this._canForceChatterPosition() &&
            this.chatterPositionState.currentPosition === "sided"
        );
    },
    _canForceChatterPosition() {
        return !this.env.inDialog && !this.env.isSmall;
    },
});
