import {CssSelectorPlugin} from "../css_selector/css_selector_plugin.esm";
import {HtmlField} from "@html_editor/fields/html_field";
import {createCustomCssFormatSpecs} from "../utils/utils.esm";
import {onWillStart} from "@odoo/owl";
import {patch} from "@web/core/utils/patch";

patch(HtmlField.prototype, {
    setup() {
        super.setup(...arguments);
        this.custom_class_css = [];
        onWillStart(async () => {
            this.custom_class_css = await this.ormService.searchRead(
                "web.editor.class",
                [],
                ["name", "class_name"]
            );
        });
    },
    getConfig() {
        const config = super.getConfig(...arguments);
        config.Plugins.push(CssSelectorPlugin);
        config.custom_class_css = this.custom_class_css;
        if (this.custom_class_css.length) {
            // Keep the format specs that are already in the config.
            config.resources = {
                ...config.resources,
                format_specs: [
                    config.resources?.format_specs || [],
                    createCustomCssFormatSpecs(this.custom_class_css),
                ].flat(),
            };
        }
        return config;
    },
});
