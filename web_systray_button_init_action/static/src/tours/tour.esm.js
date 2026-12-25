/* Copyright 2024 Tecnativa - Carlos Roca
 * License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl.html) */

import {registry} from "@web/core/registry";
import {user} from "@web/core/user";

registry.category("web_tour.tours").add("web_systray_button_init_action_not_set_tour", {
    url: "/web",
    test: true,
    steps: () => [
        {
            trigger: ":not(:has(button[name='init_action']))",
        },
    ],
});
registry.category("web_tour.tours").add("web_systray_button_init_action_set_tour", {
    url: "/web",
    test: true,
    steps: () => [
        {
            trigger: "button[name='init_action']",
            run: "click",
            expectUnloadPage: true,
        },
        {
            trigger: ".o_action_manager",
            run: () => {
                const homeActionPath = `/odoo/action-${user.homeActionId}`;
                if (!window.location.pathname.startsWith(homeActionPath)) {
                    throw new Error(
                        "The init action button must open the user's home action"
                    );
                }
            },
        },
    ],
});
