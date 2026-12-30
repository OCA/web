/*
    Copyright 2026 ForgeFlow S.L. (https://www.forgeflow.com).
    Copyright 2026 Camptocamp SA (https://www.camptocamp.com).
    License LGPL-3.0 or later (https://www.gnu.org/licenses/lgpl).
*/

// Odoo 20 — pilote la pose des splitters selon le mode courant.
//
// Les deux splitters operent sur .o_form_renderer (le chatter et le preview y
// sont des enfants directs, siblings de .o_form_sheet_bg).
//
//   auto   -> splitter VERTICAL (colonne gauche | colonne droite). Le repli en
//             colonne unique sous le breakpoint responsive est PUREMENT CSS
//             (media query dans splitter.scss) : le handle reste pose mais le
//             SCSS le masque. On installe donc le splitter a toutes les largeurs.
//   bottom -> splitter HORIZONTAL (chatter | PDF), gere par le splitter via
//             MutationObserver (le preview PDF est monte async).
//   sided  -> splitter VERTICAL (comme auto), mais STRICT : aucun repli
//             responsive (le SCSS n'a pas de media query pour sided).

import {onMounted, onPatched, onWillUnmount} from "@odoo/owl";
import {FormController} from "@web/views/form/form_controller";
import {SIZES} from "@web/core/ui/ui_utils";
import {patch} from "@web/core/utils/patch";
import {user} from "@web/core/user";
import {wcpSetupSplitter} from "@web_chatter_position/js/splitter.esm";

/** Ordre de bascule du bouton de position du chatter. */
const WCP_CYCLE = ["auto", "bottom", "sided"];

patch(FormController.prototype, {
    setup() {
        super.setup(...arguments);
        this._wcpSplitterTeardown = null;

        onMounted(() => {
            this._wcpApplyLayout();
        });
        onPatched(() => {
            this._wcpApplyLayout();
        });
        onWillUnmount(() => {
            this._wcpTeardownSplitter();
        });
    },

    get isChatterToggleVisible() {
        if (this.env.inDialog || this.ui.isSmall) {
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

    /** Bascule la preference de position du chatter et recharge la page. */
    async onClickChangePosition() {
        const current = odoo.web_chatter_position || "auto";
        const idx = WCP_CYCLE.indexOf(current);
        const next = WCP_CYCLE[(idx + 1 + WCP_CYCLE.length) % WCP_CYCLE.length];
        await this.orm.write("res.users", [user.userId], {
            chatter_position: next,
        });
        window.location.reload();
    },

    /** Resout l'element .o_form_renderer depuis la racine de la vue compilee. */
    _wcpRendererEl() {
        // RootRef est un signal ref en v20 : l'appeler comme une fonction.
        let root = null;
        try {
            const ref = this.rootRef;
            if (typeof ref === "function") {
                root = ref();
            } else if (ref && ref.el) {
                root = ref.el;
            }
        } catch {
            root = null;
        }
        if (!root) {
            return null;
        }
        return root.classList.contains("o_form_renderer")
            ? root
            : root.querySelector(".o_form_renderer");
    },

    _wcpApplyLayout() {
        const renderer = this._wcpRendererEl();
        if (!renderer) {
            return;
        }

        const position = odoo.web_chatter_position || "auto";

        if (position === "auto" || position === "bottom" || position === "sided") {
            // (Re)installer le splitter si pas deja pose. wcpSetupSplitter est
            // idempotent (il verifie la presence du handle avant d'inserer).
            // sided utilise le meme splitter vertical qu'auto (layout identique,
            // juste STRICT cote SCSS, sans repli responsive).
            if (!this._wcpSplitterTeardown) {
                const resModel = this.model?.root?.resModel || "";
                this._wcpSplitterTeardown = wcpSetupSplitter(renderer, resModel);
            }
        } else {
            this._wcpTeardownSplitter();
        }
    },

    _wcpTeardownSplitter() {
        if (this._wcpSplitterTeardown) {
            this._wcpSplitterTeardown();
            this._wcpSplitterTeardown = null;
        }
    },
});
