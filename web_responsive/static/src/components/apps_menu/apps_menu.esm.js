/* global document, location, window */

/* Copyright 2018 Tecnativa - Jairo Llopis
 * Copyright 2021 ITerra - Sergey Shebanin
 * Copyright 2023 Onestein - Anjeel Haria
 * Copyright 2023 Taras Shabaranskyi
 * License LGPL-3.0 or later (http://www.gnu.org/licenses/lgpl). */

import {Component, onWillStart, useEffect, useRef, useState} from "@odoo/owl";
import {useBus, useService} from "@web/core/utils/hooks";
import {AppMenuItem} from "@web_responsive/components/apps_menu_item/apps_menu_item.esm";
import {AppsMenuSearchBar} from "@web_responsive/components/menu_searchbar/searchbar.esm";
import {getAppKey, sortApps} from "@web_responsive/components/apps_menu_tools.esm";
import {NavBar} from "@web/webclient/navbar/navbar";
import {WebClient} from "@web/webclient/webclient";
import {browser} from "@web/core/browser/browser";
import {patch} from "@web/core/utils/patch";
import {router} from "@web/core/browser/router";
import {session} from "@web/session";
import {useHotkey} from "@web/core/hotkeys/hotkey_hook";
import {useSortable} from "@web/core/utils/sortable_owl";
import {user} from "@web/core/user";
import {BurgerMenu} from "@web/webclient/burger_menu/burger_menu";

// Patch WebClient to show AppsMenu instead of default app
patch(WebClient.prototype, {
    setup() {
        super.setup();
        useBus(this.env.bus, "APPS_MENU:STATE_CHANGED", ({detail: state}) => {
            document.body.classList.toggle("o_apps_menu_opened", state);
        });
        this.user = user;
        onWillStart(async () => {
            const is_redirect_home = await this.orm.searchRead(
                "res.users",
                [["id", "=", this.user.userId]],
                ["is_redirect_home"]
            );
            user.updateContext({
                is_redirect_to_home: is_redirect_home[0]?.is_redirect_home,
            });
        });
        this.redirect = false;
    },
    _loadDefaultApp() {
        if (user.context.is_redirect_to_home) {
            this.env.bus.trigger("APPS_MENU:STATE_CHANGED", true);
        } else {
            super._loadDefaultApp();
        }
    },
});

export class AppsMenu extends Component {
    setup() {
        super.setup();
        this.theme = session.apps_menu?.theme || "milk";
        this.menuService = useService("menu");
        this.ui = useState(useService("ui"));
        this.orm = "orm" in this.env.services ? useService("orm") : null;
        this.appMenuListRef = useRef("appMenuList");
        this.dragging = false;
        browser.localStorage.setItem("redirect_menuId", "");
        let isOpen = false;
        if (user.context.is_redirect_to_home) {
            this.router = router;
            const menuId = Number(this.router.current.menu_id || 0);
            isOpen = menuId === 0;
        }
        this.state = useState({
            open: isOpen,
            appOrders: this._getSavedOrders(),
        });
        useBus(this.env.bus, "ACTION_MANAGER:UI-UPDATED", () => {
            this.setOpenState(false);
        });
        this._setupKeyNavigation();
        this._setupSortable();
    }

    _getSavedOrders() {
        const saved = session.apps_menu?.order;
        return {
            desktop: Array.isArray(saved?.desktop) ? saved.desktop : [],
            mobile: Array.isArray(saved?.mobile) ? saved.mobile : [],
        };
    }

    get activeOrderType() {
        return this.ui.isSmall ? "mobile" : "desktop";
    }

    get activeOrder() {
        return this.state.appOrders[this.activeOrderType];
    }

    /**
     * Allow reordering app icons by dragging when the grid is open and unfiltered.
     */
    _setupSortable() {
        useSortable({
            ref: this.appMenuListRef,
            elements: ".o-app-menu-item",
            enable: () =>
                this.state.open &&
                !this.appMenuListRef.el?.parentElement?.querySelector(
                    ".search-container.has-results"
                ),
            delay: 0,
            tolerance: 5,
            touchDelay: 400,
            cursor: "grabbing",
            placeholderClasses: ["o-app-menu-item-placeholder"],
            onDragStart: () => {
                this.dragging = true;
            },
            onDrag: ({x, y}) => this._movePlaceholderToEnd(x, y),
            onDrop: (params) => this.onAppDrop(params),
            onDragEnd: () => {
                // The pointerup ending a drag emits a click on the link before
                // bubbling up to the sortable container.
                browser.setTimeout(() => {
                    this.dragging = false;
                });
            },
        });

        useEffect(
            (el) => {
                if (!el) {
                    return;
                }
                const onClickCapture = (ev) => {
                    if (this.dragging) {
                        ev.preventDefault();
                        ev.stopPropagation();
                    }
                };
                el.addEventListener("click", onClickCapture, {capture: true});
                return () =>
                    el.removeEventListener("click", onClickCapture, {capture: true});
            },
            () => [this.appMenuListRef.el]
        );
    }

    /**
     * Move the sortable placeholder to the end when the pointer enters the
     * empty part of the final grid row.
     *
     * @param {Number} x
     * @param {Number} y
     */
    _movePlaceholderToEnd(x, y) {
        const list = this.appMenuListRef.el;
        const placeholder = list?.querySelector(".o-app-menu-item-placeholder");
        const dragged = list?.querySelector(".o-app-menu-item.o_dragged");
        if (!list || !placeholder || !dragged) {
            return;
        }

        const apps = sortApps(this.menuService.getApps(), this.activeOrder);
        const remaining = apps.filter(
            (app) => getAppKey(app) !== dragged.dataset.appKey
        );
        const lastKey = getAppKey(remaining[remaining.length - 1] || {});
        const lastItem = [...list.querySelectorAll(".o-app-menu-item")].find(
            (item) =>
                item.dataset.appKey === lastKey &&
                !item.classList.contains("o-app-menu-item-placeholder") &&
                !item.classList.contains("o_dragged")
        );
        if (!lastItem) {
            return;
        }

        const rect = lastItem.getBoundingClientRect();
        const listRect = list.getBoundingClientRect();
        const isRTL = getComputedStyle(list).direction === "rtl";
        const pastLastItem = isRTL ? x <= rect.left : x >= rect.right;
        if (
            (y >= rect.top && y <= rect.bottom && pastLastItem) ||
            (y > rect.bottom && y <= listRect.bottom)
        ) {
            lastItem.after(placeholder);
        }
    }

    /**
     * Compute and persist the updated app order after a drag-and-drop.
     *
     * @param {Object} params
     * @param {HTMLElement} params.element
     * @param {HTMLElement|null} params.previous
     * @param {Number} params.x
     * @param {Number} params.y
     */
    async onAppDrop({element, previous, x, y}) {
        const apps = sortApps(this.menuService.getApps(), this.activeOrder);
        const keys = apps.map((app) => getAppKey(app));
        const moved = element.dataset.appKey;
        if (!moved || !keys.includes(moved)) {
            return;
        }
        const order = keys.filter((key) => key !== moved);
        let after = previous ? order.indexOf(previous.dataset.appKey) : -1;
        if (previous && after < 0) {
            return;
        }

        // The sortable hook detects item boundaries, but a CSS grid has empty
        // space after its final item. Treat that part of the final row as the
        // end of the list as well.
        const list = this.appMenuListRef.el;
        const lastKey = order[order.length - 1];
        const lastItem = [...list.querySelectorAll(".o-app-menu-item")].find(
            (item) =>
                item.dataset.appKey === lastKey &&
                !item.classList.contains("o-app-menu-item-placeholder") &&
                !item.classList.contains("o_dragged")
        );
        if (lastItem && Number.isFinite(x) && Number.isFinite(y)) {
            const rect = lastItem.getBoundingClientRect();
            const listRect = list.getBoundingClientRect();
            const isRTL = getComputedStyle(list).direction === "rtl";
            const pastLastItem = isRTL ? x <= rect.left : x >= rect.right;
            if (
                (y >= rect.top && y <= rect.bottom && pastLastItem) ||
                (y > rect.bottom && y <= listRect.bottom)
            ) {
                after = order.length - 1;
            }
        }
        order.splice(after + 1, 0, moved);
        await this.saveOrder(order);
    }

    /**
     * Apply the new order immediately and save it on the current user record.
     *
     * @param {String[]} order
     */
    async saveOrder(order) {
        const orderType = this.activeOrderType;
        const previousOrders = {...this.state.appOrders};
        this.state.appOrders[orderType] = order;
        const savedOrders = {
            desktop: this.state.appOrders.desktop,
            mobile: this.state.appOrders.mobile,
        };
        if (session.apps_menu) {
            session.apps_menu.order = savedOrders;
        }
        this.env.bus.trigger("APPS_MENU:ORDER_CHANGED", savedOrders);
        if (this.orm && user.userId) {
            try {
                await this.orm.write("res.users", [user.userId], {
                    apps_menu_order: savedOrders,
                });
            } catch (error) {
                this.state.appOrders = previousOrders;
                if (session.apps_menu) {
                    session.apps_menu.order = previousOrders;
                }
                this.env.bus.trigger("APPS_MENU:ORDER_CHANGED", previousOrders);
                throw error;
            }
        }
    }

    setOpenState(open_state) {
        this.state.open = open_state;
        this.env.bus.trigger("APPS_MENU:STATE_CHANGED", open_state);
    }

    /**
     * Setup navigation among app menus
     */
    _setupKeyNavigation() {
        const repeatable = {
            allowRepeat: true,
        };
        useHotkey(
            "ArrowRight",
            () => {
                this._onWindowKeydown("next");
            },
            repeatable
        );
        useHotkey(
            "ArrowLeft",
            () => {
                this._onWindowKeydown("prev");
            },
            repeatable
        );
        useHotkey(
            "ArrowDown",
            () => {
                this._onWindowKeydown("next");
            },
            repeatable
        );
        useHotkey(
            "ArrowUp",
            () => {
                this._onWindowKeydown("prev");
            },
            repeatable
        );
        useHotkey("Escape", () => {
            this.env.bus.trigger("ACTION_MANAGER:UI-UPDATED");
        });
    }

    _onWindowKeydown(direction) {
        const focusableInputElements = document.querySelectorAll(".o-app-menu-item");
        if (focusableInputElements.length) {
            const focusable = [...focusableInputElements];
            const index = focusable.indexOf(document.activeElement);
            let nextIndex = 0;
            if (direction === "prev" && index >= 0) {
                if (index > 0) {
                    nextIndex = index - 1;
                } else {
                    nextIndex = focusable.length - 1;
                }
            } else if (direction === "next") {
                if (index + 1 < focusable.length) {
                    nextIndex = index + 1;
                } else {
                    nextIndex = 0;
                }
            }
            focusableInputElements[nextIndex].focus();
        }
    }

    onMenuClick() {
        if (!user.context.is_redirect_to_home) {
            this.setOpenState(!this.state.open);
        } else {
            const redirect_menuId =
                browser.localStorage.getItem("redirect_menuId") || "";
            if (!redirect_menuId) {
                this.setOpenState(true);
            } else {
                this.setOpenState(!this.state.open);
            }
            const {href, hash} = location;
            const menuId = this.router.current.menu_id;
            if (menuId && menuId !== redirect_menuId) {
                browser.localStorage.setItem(
                    "redirect_menuId",
                    this.router.current.menu_id
                );
            }

            if (href.includes(hash)) {
                window.history.replaceState(null, "", href.replace(hash, ""));
            }
        }
    }
}

// Add this patch after the WebClient patch
patch(NavBar.prototype, {
    setup() {
        super.setup();
        this.appsMenuOrderState = useState({
            orders: {
                desktop: Array.isArray(session.apps_menu?.order?.desktop)
                    ? session.apps_menu.order.desktop
                    : [],
                mobile: Array.isArray(session.apps_menu?.order?.mobile)
                    ? session.apps_menu.order.mobile
                    : [],
            },
        });

        useBus(this.env.bus, "APP_MENU:TOGGLE_SIDEBAR", () => {
            this._openAppMenuSidebar();
        });
        useBus(this.env.bus, "APPS_MENU:ORDER_CHANGED", ({detail: order}) => {
            this.appsMenuOrderState.orders = order;
        });
    },

    getOrderedApps(apps) {
        const order = this.ui.isSmall
            ? this.appsMenuOrderState.orders.mobile
            : this.appsMenuOrderState.orders.desktop;
        return sortApps(apps, order);
    },

    openAppMenu() {
        this.env.bus.trigger("APP_MENU:OPEN_APP_MENU");
        this._closeAppMenuSidebar();
    },
});

Object.assign(AppsMenu, {
    template: "web_responsive.AppsMenu",
    props: {
        slots: {
            type: Object,
            optional: true,
        },
    },
});

Object.assign(NavBar.components, {AppsMenu, AppMenuItem, AppsMenuSearchBar});

// Add this patch after the WebClient patch
patch(BurgerMenu.prototype, {
    setup() {
        super.setup();
    },

    _openAppMenuSidebarMobile() {
        this.env.bus.trigger("APP_MENU:TOGGLE_SIDEBAR");
    },
});
