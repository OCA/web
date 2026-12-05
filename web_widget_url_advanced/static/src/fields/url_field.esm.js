/* Copyright 2018 Simone Orsi - Camptocamp SA
License LGPLv3.0 or later (https://www.gnu.org/licenses/lgpl-3.0.en.html). */

import {UrlField, formUrlField, urlField} from "@web/views/fields/url/url_field";
import {
    CopyClipboardURLField,
    copyClipboardFieldProps,
    copyClipboardURLField,
} from "@web/views/fields/copy_clipboard/copy_clipboard_field";
import {t, useProps} from "@odoo/owl";
import {patch} from "@web/core/utils/patch";
import {standardFieldProps} from "@web/views/fields/standard_field_props";

// In Odoo 20 a component declares its props with useProps() in the class body,
// so new props need a subclass. The schema below repeats UrlField's own
// (it is not exported), as Odoo's website module does for PageUrlField.
const advancedProps = {
    text_field: t.string().optional(),
    prefix_name: t.string().optional(),
};
const advancedUrlFieldProps = {
    ...standardFieldProps,
    placeholder: t.string().optional(),
    text: t.string().optional(),
    websitePath: t.boolean().optional(),
    ...advancedProps,
};

patch(UrlField.prototype, {
    _get_text_field() {
        if (this.props.text_field) {
            let field_value = this.props.record.data[this.props.text_field];
            if (Array.isArray(field_value) && field_value.length === 2) {
                field_value = field_value[1];
            }
            if (field_value && typeof field_value === "object") {
                field_value = field_value.display_name;
            }
            return field_value;
        }
        return false;
    },

    get title() {
        return (
            this._get_text_field() ||
            this.props.text ||
            this.props.record.data[this.props.name] ||
            ""
        );
    },

    get formattedHrefWithPrefix() {
        let value = this.formattedHref;
        if (this.props.prefix_name) {
            value = this.props.prefix_name + ":" + value;
        }
        return value;
    },
});

export class AdvancedUrlField extends UrlField {
    props = useProps(advancedUrlFieldProps);
}

export class AdvancedFormUrlField extends formUrlField.component {
    props = useProps(advancedUrlFieldProps);
}

export class AdvancedCopyClipboardURLField extends CopyClipboardURLField {
    static components = {...CopyClipboardURLField.components, Field: AdvancedUrlField};
    props = useProps({...copyClipboardFieldProps, ...advancedProps});
}

const patchFieldDescription = (component) => ({
    component,
    extractProps({attrs, options}) {
        const props = super.extractProps(...arguments);
        props.text_field = attrs.text_field || options.text_field;
        props.prefix_name = attrs.prefix_name || options.prefix_name;
        return props;
    },
});

patch(urlField, patchFieldDescription(AdvancedUrlField));
patch(formUrlField, patchFieldDescription(AdvancedFormUrlField));
patch(copyClipboardURLField, patchFieldDescription(AdvancedCopyClipboardURLField));
