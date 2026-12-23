import {Component, t, useProps} from "@odoo/owl";
import {_t} from "@web/core/l10n/translation";
import {registry} from "@web/core/registry";
import {standardFieldProps} from "@web/views/fields/standard_field_props";

// Odoo 20 ships no Font Awesome CSS: icons are Odoo's own (Material Symbols names).
// Old "fa-..." names still work for the common cases.
const FA_TO_ODOO = {
    "info-circle": "info",
    info: "info",
    warning: "warning",
    "exclamation-triangle": "warning",
    "exclamation-circle": "error",
    "question-circle": "help",
    comment: "chat",
    "sticky-note": "sticky_note_2",
};

export function iconName(icon) {
    const name = (icon || "info").replace(/^fa-/, "");
    return FA_TO_ODOO[name] || name.replace(/-/g, "_");
}

export class IconPopoverField extends Component {
    static template = "web_widget_popover.IconPopoverField";
    props = useProps({
        ...standardFieldProps,
        icon: t.string().optional("info"),
    });

    get value() {
        return this.props.record.data[this.props.name] || "";
    }
    get iconName() {
        return iconName(this.props.icon);
    }
    get tooltipInfo() {
        return JSON.stringify({message: this.value});
    }
}

export const iconPopoverField = {
    component: IconPopoverField,
    displayName: _t("Icon Popover"),
    supportedTypes: ["char", "text"],
    // In list views the column only holds an icon: keep it as narrow as the
    // handle column, unless a header label is displayed.
    listViewWidth: ({hasLabel}) => (hasLabel ? false : 20),
    supportedOptions: [
        {
            label: _t("Icon"),
            name: "icon",
            type: "string",
            help: _t("Icon name, e.g. info or warning (old fa-... names also work)"),
        },
    ],
    extractProps: ({attrs}) => (attrs.icon ? {icon: attrs.icon} : {}),
};

registry.category("fields").add("popover", iconPopoverField);
