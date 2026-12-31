/* Copyright 2026 Odoo Community Association (OCA)
 * License LGPL-3.0 or later (http://www.gnu.org/licenses/lgpl). */

import {beforeEach, describe, expect, test} from "@odoo/hoot";
import {
    click,
    drag,
    hover,
    manuallyDispatchProgrammaticEvent,
    queryAllTexts,
    queryFirst,
} from "@odoo/hoot-dom";
import {
    advanceFrame,
    advanceTime,
    animationFrame,
    disableAnimations,
} from "@odoo/hoot-mock";
import {
    contains,
    defineMenus,
    defineStyle,
    getService,
    mockService,
    mountWithCleanup,
    patchWithCleanup,
} from "@web/../tests/web_test_helpers";

import {NavBar} from "@web/webclient/navbar/navbar";
import {session} from "@web/session";
import {user} from "@web/core/user";
import {getAppKey, sortApps} from "@web_responsive/components/apps_menu_tools.esm";
import {defineMailModels} from "@mail/../tests/mail_test_helpers";

describe.current.tags("desktop");
defineMailModels();

beforeEach(() => {
    disableAnimations();
    patchWithCleanup(session, {
        apps_menu: {
            search_type: "canonical",
            theme: "milk",
            order: {desktop: [], mobile: []},
        },
    });
});

test("getAppKey and sortApps preserve ranked order and append new apps", () => {
    const apps = [
        {id: 1, name: "App1", xmlid: "menu_1"},
        {id: 2, name: "App2", xmlid: "menu_2"},
        {id: 3, name: "CustomApp"},
        {id: 4, name: "App4", xmlid: "menu_4"},
    ];
    expect(getAppKey(apps[0])).toBe("menu_1");
    expect(getAppKey(apps[2])).toBe("3");

    const sorted = sortApps(apps, ["menu_4", "stale_menu", "3"]);
    expect(sorted.map((app) => app.name)).toEqual([
        "App4",
        "CustomApp",
        "App1",
        "App2",
    ]);
});

test("apps menu renders in saved session order and reorders on drag and drop", async () => {
    defineStyle(`
        .o-app-menu-list {
            display: grid;
            grid-template-columns: repeat(3, 120px);
            gap: 4px;
        }
        .o-app-menu-item {
            display: flex;
            flex-direction: column;
            width: 120px;
            height: 100px;
        }
    `);
    session.apps_menu.order.desktop = ["menu_3", "menu_1", "menu_2"];
    defineMenus([
        {id: 1, name: "App0", xmlid: "menu_1", actionID: 101},
        {id: 2, name: "App1", xmlid: "menu_2", actionID: 102},
        {id: 3, name: "App2", xmlid: "menu_3", actionID: 103},
    ]);

    const writeCalls = [];
    const selectedMenus = [];
    mockService("orm", {
        write(model, ids, vals) {
            writeCalls.push({model, ids, vals});
            return true;
        },
    });
    patchWithCleanup(user, {userId: 7});

    await mountWithCleanup(NavBar, {noMainContainer: true});
    const menuService = getService("menu");
    patchWithCleanup(menuService, {
        selectMenu(menu) {
            selectedMenus.push(menu.xmlid);
        },
    });

    await contains("button.o_grid_apps_menu__button").click();
    expect(queryAllTexts(".o-app-menu-item__name")).toEqual(["App2", "App0", "App1"]);

    // Drag first item ("App2" / menu_3) onto last item ("App1" / menu_2)
    const {moveTo, drop} = await drag('.o-app-menu-item[data-app-key="menu_3"]');
    await advanceTime(150);
    await hover('.o-app-menu-item[data-app-key="menu_3"]', {
        position: {x: 20, y: 20},
        relative: true,
    });
    await advanceFrame();
    await moveTo('.o-app-menu-item[data-app-key="menu_2"]');
    await advanceFrame();
    await drop();
    // Simulate pointerup-triggered click on the dragged tile before timer clears
    await manuallyDispatchProgrammaticEvent(
        queryFirst('.o-app-menu-item[data-app-key="menu_3"]'),
        "click"
    );
    await animationFrame();

    expect(queryAllTexts(".o-app-menu-item__name")).toEqual(["App0", "App1", "App2"]);
    expect(session.apps_menu.order).toEqual({
        desktop: ["menu_1", "menu_2", "menu_3"],
        mobile: [],
    });
    expect(writeCalls).toEqual([
        {
            model: "res.users",
            ids: [7],
            vals: {
                apps_menu_order: {
                    desktop: ["menu_1", "menu_2", "menu_3"],
                    mobile: [],
                },
            },
        },
    ]);
    expect(selectedMenus).toEqual([]);

    // After the drag-end timer runs, clicking an icon opens the app normally
    await advanceTime(1);
    await click('.o-app-menu-item[data-app-key="menu_3"]');
    await animationFrame();
    expect(selectedMenus).toEqual(["menu_3"]);
});
