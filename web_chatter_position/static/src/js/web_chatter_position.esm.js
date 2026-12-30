/*
    Copyright 2023 Camptocamp SA (https://www.camptocamp.com).
    Copyright 2026 Camptocamp SA (https://www.camptocamp.com).
    License LGPL-3.0 or later (https://www.gnu.org/licenses/lgpl).
*/

// Odoo 20 — integration du layout stable "optimized" de web_form_fullwidth_chatter.
//
// Philosophie des 3 modes (decision definitive d'Olivier) :
//
//   auto   -> plein ecran, DYNAMIQUE.
//              - SANS apercu PDF : form (GAUCHE) | splitter vertical | chatter
//                (DROITE), en flex.
//              - AVEC apercu PDF : colonne GAUCHE = [form en haut / chatter en
//                dessous] | splitter vertical | apercu PDF (DROITE), en CSS grid.
//              Repli en colonne unique native (form, chatter, preview empiles,
//              splitter masque) sous le breakpoint responsive.
//
//   bottom -> plein ecran, form pleine largeur en haut, puis EN BAS chatter
//              (gauche) + apercu PDF (droite) COTE A COTE, splitter horizontal.
//              Option "hide preview" : le chatter prend toute la rangee basse.
//
//   sided  -> comportement Odoo natif o-aside : form a GAUCHE, chatter + PDF a
//              DROITE. STRICT, le chatter DOIT rester visible. Le compiler ne
//              neutralise RIEN (return res immediat).
//
// LECON du module stable web_form_fullwidth_chatter : pour obtenir le chatter
// et le preview comme ENFANTS DIRECTS de .o_form_renderer (siblings de
// .o_form_sheet_bg), on garde le hook chatter natif (externe), on neutralise
// son t-if natif (mailLayout), et on elargit le t-if du preview a hasFile().
// Le SCSS fait la mise en page.
//
// On garde EXACTEMENT UN hook chatter monte, sinon le composant Chatter est
// instancie plusieurs fois pour le meme thread et /mail/thread/data crashe
// avec "Expected singleton".

import {FormCompiler} from "@web/views/form/form_compiler";
import {FormRenderer} from "@web/views/form/form_renderer";
import {patch} from "@web/core/utils/patch";
import {setAttributes} from "@web/core/utils/xml";

/** Mode courant expose par le serveur sur l'objet global `odoo`. */
function wcpPosition() {
    return odoo.web_chatter_position || "auto";
}

/** Le PDF preview doit-il etre masque (mode bottom uniquement) ? */
function wcpHidePreview() {
    return Boolean(odoo.web_chatter_hide_attachment_preview);
}

// --- FormRenderer : pose les classes sur document.body ----------------------

patch(FormRenderer.prototype, {
    setup() {
        super.setup();
        const position = wcpPosition();
        document.body.classList.toggle("o_wcp_auto", position === "auto");
        document.body.classList.toggle("o_wcp_bottom", position === "bottom");
        document.body.classList.toggle("o_wcp_sided", position === "sided");
        document.body.classList.toggle(
            "o_wcp_hide_preview",
            position === "bottom" && wcpHidePreview()
        );
    },
});

// --- FormCompiler : wiring statique du chatter / preview --------------------

patch(FormCompiler.prototype, {
    compile(node, params) {
        const res = super.compile(node, params);

        const position = wcpPosition();
        // NOTE sided : meme disposition que auto (form gauche | splitter |
        // chatter/preview droite), mais STRICT (pas de repli responsive, gere
        // cote SCSS). On ne fait donc PLUS de passthrough natif ; on applique le
        // meme wiring que auto. Seul le SCSS differe (pas de media query).

        // Tous les hooks chatter compiles (hook externe + clone sheet-bg).
        const chatterHooks = res.querySelectorAll(".o-mail-Form-chatter");
        if (!chatterHooks.length) {
            return res;
        }

        // Garder le hook chatter "externe" (pas le clone sheet-bg) comme unique
        // chatter rendu : il est sibling de .o_form_sheet_bg sous le renderer.
        let kept = null;
        for (const hook of chatterHooks) {
            if (!hook.classList.contains("o-isInFormSheetBg")) {
                kept = hook;
                break;
            }
        }
        if (!kept) {
            kept = chatterHooks[0];
        }

        // Desactiver tous les autres hooks (un seul Chatter monte).
        for (const hook of chatterHooks) {
            if (hook !== kept) {
                setAttributes(hook, {"t-if": "false"});
            }
        }

        // Forcer le hook garde a toujours se rendre en sibling du sheet-bg,
        // pas aside / dans le sheet-bg (override du wiring natif mailLayout()).
        setAttributes(kept, {
            "t-if": "true",
            "t-attf-class": "o-full-width",
        });
        const keptComp = kept.querySelector(
            "t[t-component='__comp__.mailComponents.Chatter']"
        );
        if (keptComp) {
            setAttributes(keptComp, {
                isChatterAside: "false",
                isInFormSheetBg: "false",
            });
        }

        const preview = res.querySelector(".o_attachment_preview");

        if (position === "bottom") {
            // Chatter : toujours rendu, en bas (le SCSS le place a gauche du
            // preview via :has + order quand un PDF est present).
            setAttributes(kept, {
                "t-if": "true",
                "t-attf-class": "mt-4 mt-md-0 o-full-width",
            });

            if (preview) {
                if (wcpHidePreview()) {
                    setAttributes(preview, {"t-if": "false"});
                } else {
                    setAttributes(preview, {"t-if": "__comp__.hasFile()"});
                }
            }
            return res;
        }

        // Position === "auto" ou "sided" : garder le preview visible des qu'un
        // fichier est present, sibling apres le sheet-bg (le t-if natif le
        // restreint a COMBO). Le SCSS (grid / flex) fait la mise en page.
        if (preview) {
            setAttributes(preview, {"t-if": "__comp__.hasFile()"});
        }
        return res;
    },
});
