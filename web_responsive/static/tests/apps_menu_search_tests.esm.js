/** @odoo-module **/
/* global QUnit */
/* eslint init-declarations: "warn" */
/* Copyright 2023 Taras Shabaranskyi
 * Copyright 2026 Rooteam
 * License LGPL-3.0 or later (http://www.gnu.org/licenses/lgpl). */

import {
    click,
    editInput,
    getFixture,
    mount,
    nextTick,
    patchWithCleanup,
    triggerEvent,
} from "@web/../tests/helpers/utils";
import {Component, xml} from "@odoo/owl";
import {makeTestEnv} from "@web/../tests/helpers/mock_env";
import {actionService} from "@web/webclient/actions/action_service";
import {browser} from "@web/core/browser/browser";
import {menuService} from "@web/webclient/menus/menu_service";
import {notificationService} from "@web/core/notifications/notification_service";
import {NavBar} from "@web/webclient/navbar/navbar";
import {registry} from "@web/core/registry";
import {hotkeyService} from "@web/core/hotkeys/hotkey_service";
import {uiService} from "@web/core/ui/ui_service";

const serviceRegistry = registry.category("services");

class MySystrayItem extends Component {}

MySystrayItem.template = xml`<li class="my-item">my item</li>`;
let baseConfig;
let target;

QUnit.module("AppsMenu Search", {
    async beforeEach() {
        target = getFixture();
        serviceRegistry.add("menu", menuService);
        serviceRegistry.add("action", actionService);
        serviceRegistry.add("notification", notificationService);
        serviceRegistry.add("hotkey", hotkeyService);
        serviceRegistry.add("ui", uiService);
        patchWithCleanup(browser, {
            setTimeout: (handler, delay, ...args) => handler(...args),
            clearTimeout: () => undefined,
        });
        const menus = {
            root: {id: "root", children: [1, 2], name: "root", appID: "root"},
            1: {id: 1, children: [], name: "App0", appID: 1, xmlid: "menu_1"},
            2: {id: 2, children: [], name: "App1", appID: 2, xmlid: "menu_2"},
        };
        const serverData = {menus};
        baseConfig = {serverData};
    },
});

QUnit.test("can be rendered", async (assert) => {
    const env = await makeTestEnv(baseConfig);
    await mount(NavBar, target, {env});
    await click(target, "button.o_grid_apps_menu__button");
    assert.containsOnce(target, ".app-menu-container .search-input");
});

QUnit.test(
    "search result uses menu selection only for an ordinary click",
    async (assert) => {
        baseConfig.serverData.menus[1].actionID = 42;
        const env = await makeTestEnv(baseConfig);
        patchWithCleanup(env.services.menu, {
            selectMenu(menuId) {
                assert.step(String(menuId));
            },
        });
        await mount(NavBar, target, {env});
        await click(target, "button.o_grid_apps_menu__button");
        await editInput(target, ".search-input input", "App0");
        await nextTick();
        const link = target.querySelector('.search-item__link[data-menu-id="1"]');
        assert.strictEqual(link.getAttribute("href"), "#menu_id=1&action=42");

        for (const [modifiers, shouldPrevent] of [
            [{}, true],
            [{ctrlKey: true}, false],
            [{shiftKey: true}, false],
        ]) {
            target.addEventListener(
                "click",
                (ev) => {
                    assert.strictEqual(ev.defaultPrevented, shouldPrevent);
                    // Don't navigate away from the test page.
                    ev.preventDefault();
                },
                {once: true}
            );
            link.dispatchEvent(
                new MouseEvent("click", {bubbles: true, cancelable: true, ...modifiers})
            );
            assert.verifySteps(shouldPrevent ? ["1"] : []);
        }

        // Enter on the highlighted result goes through the same path.
        target.addEventListener("click", (ev) => ev.preventDefault(), {once: true});
        await triggerEvent(target, ".search-input input", "keydown", {code: "Enter"});
        assert.verifySteps(["1"]);
    }
);
