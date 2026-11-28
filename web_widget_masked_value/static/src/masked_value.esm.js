/* Copyright 2026 KMEE
   License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl). */

import {Component, onMounted, onWillUnmount, reactive, useState} from "@odoo/owl";
import {_t} from "@web/core/l10n/translation";
import {registry} from "@web/core/registry";
import {standardFieldProps} from "@web/views/fields/standard_field_props";

export const maskedValues = reactive({visible: false, count: 0});

export class MaskedValueToggle extends Component {
    static template = "web_widget_masked_value.MaskedValueToggle";
    static props = {};

    setup() {
        this.state = useState(maskedValues);
    }

    get title() {
        return this.state.visible ? _t("Hide values") : _t("Show values");
    }

    toggle() {
        this.state.visible = !this.state.visible;
    }
}

export class MaskedValueSystray extends MaskedValueToggle {
    static template = "web_widget_masked_value.MaskedValueSystray";
}

export class MaskedValue extends Component {
    static template = "web_widget_masked_value.MaskedValue";
    static props = {value: {type: [String, Number], optional: true}};

    setup() {
        this.state = useState(maskedValues);
        onMounted(() => maskedValues.count++);
        onWillUnmount(() => maskedValues.count--);
    }
}

export class MaskedValueField extends Component {
    static template = "web_widget_masked_value.MaskedValueField";
    static components = {MaskedValue, MaskedValueToggle};
    static props = {
        ...standardFieldProps,
        showToggle: {type: Boolean, optional: true},
        currencyField: {type: String, optional: true},
    };

    get formattedValue() {
        const field = this.props.record.fields[this.props.name];
        const format = registry.category("formatters").get(field.type);
        return format(this.props.record.data[this.props.name], {
            field,
            data: this.props.record.data,
            digits: field.digits,
            currencyField: this.props.currencyField,
        });
    }
}

registry.category("fields").add("masked_value", {
    component: MaskedValueField,
    displayName: _t("Masked Value"),
    supportedTypes: ["char", "integer", "float", "monetary"],
    supportedOptions: [
        {
            label: _t("Show eye icon next to the value"),
            name: "show_toggle",
            type: "boolean",
        },
    ],
    extractProps: ({options}) => ({
        showToggle: Boolean(options.show_toggle),
        currencyField: options.currency_field,
    }),
});

registry
    .category("systray")
    .add(
        "web_widget_masked_value.MaskedValueSystray",
        {Component: MaskedValueSystray},
        {sequence: 30}
    );
