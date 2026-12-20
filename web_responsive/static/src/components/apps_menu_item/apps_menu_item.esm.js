/** @odoo-module **/
/* Copyright 2018 Tecnativa - Jairo Llopis
 * Copyright 2021 ITerra - Sergey Shebanin
 * Copyright 2023 Onestein - Anjeel Haria
 * Copyright 2023 Taras Shabaranskyi
 * Copyright 2026 Rooteam
 * License LGPL-3.0 or later (http://www.gnu.org/licenses/lgpl). */

import {Component, onWillUpdateProps} from "@odoo/owl";
import {
    getWebIconData,
    isPlainLeftClick,
} from "@web_responsive/components/apps_menu_tools.esm";

export class AppMenuItem extends Component {
    setup() {
        super.setup();
        this.webIconData = getWebIconData(this.props.app);
        onWillUpdateProps(this.onUpdateProps);
    }

    get isActive() {
        const {currentApp} = this.props;
        return currentApp && currentApp.id === this.props.app.id;
    }

    get className() {
        const classItems = ["o-app-menu-item"];
        if (this.isActive) {
            classItems.push("active");
        }
        return classItems.join(" ");
    }

    onUpdateProps(nextProps) {
        this.webIconData = getWebIconData(nextProps.app);
    }

    onClick(ev) {
        if (!isPlainLeftClick(ev)) {
            return;
        }
        // Let the menu service navigate without also triggering a hash change.
        ev.preventDefault();
        if (typeof this.props.onClick === "function") {
            this.props.onClick(this.props.app);
        }
    }
}

Object.assign(AppMenuItem, {
    template: "web_responsive.AppMenuItem",
    props: {
        app: Object,
        href: String,
        currentApp: {
            type: Object,
            optional: true,
        },
        onClick: Function,
    },
});
