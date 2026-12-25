/* Copyright 2020 Tecnativa - João Marques
   Copyright 2022 Tecnativa - Víctor Martínez
   Copyright 2025 Tecnativa - Carlos Lopez
   License LGPL-3.0 or later (https://www.gnu.org/licenses/lgpl). */

import {registry} from "@web/core/registry";

registry.category("web_tour.tours").add("export_tour_xlsx_button_ok", {
    test: true,
    url: "/web#model=res.partner&view_type=list&cids=&action=base.action_partner_form",
    steps: () => [
        {
            content: "Open cog menu",
            trigger: ".o_cp_action_menus button.dropdown-toggle",
            run: "click",
        },
        {
            content: "Check if 'Export all' button exists",
            trigger: ".dropdown-menu:has(.o_export_all_menu)",
        },
    ],
});
registry.category("web_tour.tours").add("export_tour_xlsx_button_ko", {
    test: true,
    url: "/web#model=res.partner&view_type=list&cids=&action=base.action_partner_form",
    steps: () => [
        {
            content: "Check if 'Export all' button is hidden",
            trigger: ".o_control_panel",
            run: async () => {
                const menuButton = document.querySelector(".o_cp_action_menus button");
                if (menuButton) {
                    menuButton.click();
                    await new Promise((resolve) =>
                        requestAnimationFrame(() => requestAnimationFrame(resolve))
                    );
                }
                if (document.querySelector(".o_export_all_menu")) {
                    throw new Error(
                        "Users without the export group must not see 'Export All'"
                    );
                }
            },
        },
    ],
});
