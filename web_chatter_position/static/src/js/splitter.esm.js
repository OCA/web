/*
    Copyright 2026 Camptocamp SA (https://www.camptocamp.com).
    License LGPL-3.0 or later (https://www.gnu.org/licenses/lgpl).
*/

// Splitters draggables pour web_chatter_position — integration du code stable
// "optimized" de web_form_fullwidth_chatter (ratio localStorage + MutationObserver).
//
// IMPORTANT (lecon du module stable) : le chatter et le preview sont des
// ENFANTS DIRECTS de .o_form_renderer (siblings de .o_form_sheet_bg). Les deux
// splitters operent donc sur le RENDERER, pas sur le sheetBg.
//
//  "auto"   -> splitter VERTICAL. Le JS ne possede que le *ratio* (fraction de
//              la colonne GAUCHE) ; il l'ecrit dans --o_wcp_auto_form_ratio sur
//              le renderer et le SCSS en deduit les largeurs.
//              - SANS PDF : colonne droite = chatter ; le handle vit juste avant
//                le chatter.
//              - AVEC PDF : colonne droite = preview ; le handle vit juste avant
//                le preview (la colonne gauche = sheet+chatter empiles).
//              localStorage: "web_chatter_position.split.auto.<model>"
//
//  "bottom" -> splitter HORIZONTAL entre .o-mail-Form-chatter (gauche) et
//              .o_attachment_preview (droite), sur la rangee basse.
//              Ratio = part du CHATTER dans la rangee basse.
//              localStorage: "web_chatter_position.split.bottom.<model>"
//
// Le preview PDF est monte de facon asynchrone par le viewer : il peut ne pas
// etre dans le DOM au mount. On reessaie via un MutationObserver jusqu'a son
// apparition (ou celle de la colonne droite).

const STORAGE_PREFIX = "web_chatter_position.split.";
const MIN_RATIO = 0.2;
const MAX_RATIO = 0.8;
// Le form prend 65% de la largeur par defaut
const DEFAULT_RATIO_AUTO = 0.65;
// Chatter et preview se partagent la rangee basse 50/50 par defaut
const DEFAULT_RATIO_BOTTOM = 0.5;
const SPLITTER_CLASS = "o_wcp_splitter";
const RESIZING_CLASS = "o_wcp_resizing";

/** Teardown vide : aucune ressource a liberer. */
function noop() {
    // No resources to release; intentionally empty.
}

/** Borne le ratio dans [MIN_RATIO, MAX_RATIO]. */
function clamp(r) {
    return Math.min(MAX_RATIO, Math.max(MIN_RATIO, r));
}

/** Cle localStorage, scopee par mode + modele. */
function storageKey(mode, resModel) {
    return STORAGE_PREFIX + mode + "." + (resModel || "default");
}

/** Lit le ratio persiste, avec repli sur la valeur par defaut si invalide. */
function readRatio(mode, resModel, defaultVal) {
    const v = parseFloat(window.localStorage.getItem(storageKey(mode, resModel)));
    return isNaN(v) || v < MIN_RATIO || v > MAX_RATIO ? defaultVal : v;
}

/** Persiste le ratio pour le mode + modele courant. */
function writeRatio(mode, resModel, ratio) {
    window.localStorage.setItem(storageKey(mode, resModel), String(ratio));
}

// --- AUTO : splitter vertical (colonne gauche | colonne droite) --------------
//
// La colonne droite est le preview PDF quand il est present, sinon le chatter.
// Le handle est insere juste avant la colonne droite. Le preview etant monte
// async, on reessaie jusqu'a ce qu'il apparaisse.

function trySetupAutoSplitter(renderer, resModel, mode = "auto") {
    const sheetBg = renderer.querySelector(":scope > .o_form_sheet_bg");
    if (!sheetBg) {
        return {done: false, cleanup: null};
    }
    const preview = renderer.querySelector(":scope > .o_attachment_preview");
    const chatter = renderer.querySelector(":scope > .o-mail-Form-chatter");
    // La colonne droite : le preview PDF si present, sinon le chatter.
    const right = preview || chatter;
    if (!right) {
        return {done: false, cleanup: null};
    }
    // Deja installe.
    if (renderer.querySelector(":scope > ." + SPLITTER_CLASS + ".o_wcp_vertical")) {
        return {done: true, cleanup: null};
    }

    let ratio = readRatio(mode, resModel, DEFAULT_RATIO_AUTO);

    function applyRatio(r) {
        // Les deux modes (auto, sided) partagent la meme variable CSS de ratio ;
        // seule la cle localStorage differe (voir storageKey / mode).
        renderer.style.setProperty("--o_wcp_auto_form_ratio", String(r));
    }
    applyRatio(ratio);

    const handle = document.createElement("div");
    handle.className = SPLITTER_CLASS + " o_wcp_vertical";
    handle.setAttribute("title", "Faire glisser pour redimensionner form / chatter");
    // Le handle vit juste avant la colonne droite.
    right.parentNode.insertBefore(handle, right);

    let dragging = false;
    const onDown = (ev) => {
        dragging = true;
        document.body.classList.add(RESIZING_CLASS, "o_wcp_resize_col");
        ev.preventDefault();
    };
    const onMove = (ev) => {
        if (!dragging) {
            return;
        }
        const rect = renderer.getBoundingClientRect();
        ratio = clamp((ev.clientX - rect.left) / rect.width);
        applyRatio(ratio);
    };
    const onUp = () => {
        if (!dragging) {
            return;
        }
        dragging = false;
        document.body.classList.remove(RESIZING_CLASS, "o_wcp_resize_col");
        writeRatio(mode, resModel, ratio);
    };

    handle.addEventListener("mousedown", onDown);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);

    const cleanup = () => {
        handle.removeEventListener("mousedown", onDown);
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
        handle.remove();
        renderer.style.removeProperty("--o_wcp_auto_form_ratio");
    };
    return {done: true, cleanup};
}

export function wcpSetupAutoSplitter(renderer, resModel, mode = "auto") {
    if (!renderer) {
        return noop;
    }
    let observer = null;
    let activeCleanup = null;

    const result = trySetupAutoSplitter(renderer, resModel, mode);
    if (result.done && result.cleanup) {
        activeCleanup = result.cleanup;
    }
    if (!result.done) {
        // La colonne droite (chatter / preview) peut apparaitre apres le mount.
        observer = new MutationObserver(() => {
            const r = trySetupAutoSplitter(renderer, resModel, mode);
            if (r.done) {
                if (r.cleanup) {
                    activeCleanup = r.cleanup;
                }
                observer.disconnect();
                observer = null;
            }
        });
        observer.observe(renderer, {childList: true});
    }

    return function teardown() {
        if (observer) {
            observer.disconnect();
            observer = null;
        }
        if (activeCleanup) {
            activeCleanup();
            activeCleanup = null;
        }
    };
}

// --- BOTTOM : splitter horizontal (chatter | PDF preview) --------------------

function trySetupBottomSplitter(renderer, resModel) {
    // L'utilisateur a masque le preview PDF : aucun split a faire.
    if (document.body.classList.contains("o_wcp_hide_preview")) {
        return {done: true, cleanup: null};
    }

    const preview = renderer.querySelector(":scope > .o_attachment_preview");
    const chatter = renderer.querySelector(":scope > .o-mail-Form-chatter");
    if (!preview || !chatter) {
        return {done: false, cleanup: null};
    }
    if (renderer.querySelector(":scope > ." + SPLITTER_CLASS + ".o_wcp_horizontal")) {
        return {done: true, cleanup: null};
    }

    let ratio = readRatio("bottom", resModel, DEFAULT_RATIO_BOTTOM);

    function applyRatio(r) {
        renderer.style.setProperty("--o_wcp_bottom_chatter_ratio", String(r));
    }
    applyRatio(ratio);

    const handle = document.createElement("div");
    handle.className = SPLITTER_CLASS + " o_wcp_horizontal";
    handle.setAttribute("title", "Faire glisser pour redimensionner chatter / preview");
    // Le handle vit entre le chatter (gauche) et le preview (droite).
    renderer.insertBefore(handle, preview);

    let dragging = false;
    const onDown = (ev) => {
        dragging = true;
        document.body.classList.add(RESIZING_CLASS, "o_wcp_resize_col");
        ev.preventDefault();
    };
    const onMove = (ev) => {
        if (!dragging) {
            return;
        }
        const rect = renderer.getBoundingClientRect();
        ratio = clamp((ev.clientX - rect.left) / rect.width);
        applyRatio(ratio);
    };
    const onUp = () => {
        if (!dragging) {
            return;
        }
        dragging = false;
        document.body.classList.remove(RESIZING_CLASS, "o_wcp_resize_col");
        writeRatio("bottom", resModel, ratio);
    };

    handle.addEventListener("mousedown", onDown);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);

    const cleanup = () => {
        handle.removeEventListener("mousedown", onDown);
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
        handle.remove();
        renderer.style.removeProperty("--o_wcp_bottom_chatter_ratio");
    };
    return {done: true, cleanup};
}

export function wcpSetupBottomSplitter(renderer, resModel) {
    if (!renderer) {
        return noop;
    }
    let observer = null;
    let activeCleanup = null;

    const result = trySetupBottomSplitter(renderer, resModel);
    if (result.done && result.cleanup) {
        activeCleanup = result.cleanup;
    }
    if (!result.done) {
        // Le preview PDF n'est pas encore la : on observe jusqu'a son apparition.
        observer = new MutationObserver(() => {
            const r = trySetupBottomSplitter(renderer, resModel);
            if (r.done) {
                if (r.cleanup) {
                    activeCleanup = r.cleanup;
                }
                observer.disconnect();
                observer = null;
            }
        });
        observer.observe(renderer, {childList: true});
    }

    return function teardown() {
        if (observer) {
            observer.disconnect();
            observer = null;
        }
        if (activeCleanup) {
            activeCleanup();
            activeCleanup = null;
        }
    };
}

// --- Point d'entree unifie ---------------------------------------------------

export function wcpSetupSplitter(renderer, resModel) {
    const position = odoo.web_chatter_position;
    if (position === "auto") {
        return wcpSetupAutoSplitter(renderer, resModel, "auto");
    }
    if (position === "sided") {
        // Sided = meme splitter vertical qu'auto, cle localStorage dediee.
        return wcpSetupAutoSplitter(renderer, resModel, "sided");
    }
    if (position === "bottom") {
        return wcpSetupBottomSplitter(renderer, resModel);
    }
    return noop;
}
