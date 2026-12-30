/** @odoo-module **/
/* Copyright 2026 Pekkaniska Oy
 * License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl). */

import {browser} from "@web/core/browser/browser";
import {registry} from "@web/core/registry";
import {session} from "@web/session";

const RELOAD_KEY = "web_company_color.reloaded_for";

/**
 * The server renders the company colors for the first company of the "cids"
 * cookie, or for the company of the user when the cookie is missing. The web
 * client takes the active company from the "cids" of the URL first and only
 * then writes the cookie. When the two differ, e.g. a link from an email or a
 * tab reloaded after the company was switched in another tab, the page shows
 * the colors of the wrong company.
 *
 * @returns {Number|null} id of the first company of the cookie, if any
 */
function readCookieCompanyId() {
    const match = document.cookie.match(/(?:^|;\s*)cids=([^;]*)/);
    const first = match
        ? parseInt(decodeURIComponent(match[1]).split(",")[0], 10)
        : NaN;
    return Number.isInteger(first) ? first : null;
}

// Read when the bundle is loaded: the company service overwrites the cookie
// when it starts, and services start only after web.assets_backend is loaded.
const cookieCompanyId = readCookieCompanyId();

export const companyColorReloadService = {
    dependencies: ["company"],
    start(env, {company}) {
        const activeCompanyId = String(company.currentCompany.id);
        const renderedCompanyId =
            cookieCompanyId === null
                ? session.user_companies.current_company
                : cookieCompanyId;
        if (String(renderedCompanyId) === activeCompanyId) {
            browser.sessionStorage.removeItem(RELOAD_KEY);
            return;
        }
        if (browser.sessionStorage.getItem(RELOAD_KEY) === activeCompanyId) {
            // Already reloaded for this company and the colors still differ
            // (the cookie could not be written): do not loop.
            return;
        }
        browser.sessionStorage.setItem(RELOAD_KEY, activeCompanyId);
        // The company service has written the active company to the cookie,
        // so the reloaded page gets the right colors.
        browser.location.reload();
        // Keep the web client from mounting in the wrong colors meanwhile.
        return new Promise(() => {
            // Never resolved: the page is being reloaded
        });
    },
};

registry.category("services").add("company_color_reload", companyColorReloadService);
