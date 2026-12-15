import * as many2OneField from "@web/views/fields/many2one/many2one_field";
import * as many2one from "@web/views/fields/many2one/many2one";
import {
    fieldColorProps,
    fieldIconProps,
    m2xOverrideProps,
} from "../views/fields/standard_field_props.esm";
import {FormController} from "@web/views/form/form_controller";
import {KanbanMany2One, Many2One} from "@web/views/fields/many2one/many2one";
import {Many2OneReferenceField} from "@web/views/fields/many2one_reference/many2one_reference_field";
import {Many2XAutocomplete} from "@web/views/fields/relational_utils";
import {evaluateBooleanExpr} from "@web/core/py_js/py";
import {isX2Many} from "@web/views/utils";
import {many2ManyTagsField} from "@web/views/fields/many2many_tags/many2many_tags_field";
import {patch} from "@web/core/utils/patch";
import {registry} from "@web/core/registry";
import {session} from "@web/session";

Many2XAutocomplete.props = {
    ...Many2XAutocomplete.props,
    ...fieldColorProps,
    ...fieldIconProps,
};

Many2One.props = {
    ...Many2One.props,
    ...m2xOverrideProps,
    ...fieldColorProps,
    ...fieldIconProps,
    searchLimit: {type: Number, optional: true},
};

function evaluateSystemParameterDefaultTrue(option) {
    const isOptionSet = session.web_m2x_options[`web_m2x_options.${option}`];
    return isOptionSet ? evaluateBooleanExpr(isOptionSet) : true;
}
function evaluateSystemParameterNumber(option) {
    const isOptionSet = session.web_m2x_options[`web_m2x_options.${option}`];
    return isOptionSet ? Number(isOptionSet) : false;
}

function evaluateHasCreatePermission(attrs) {
    return attrs.can_create ? evaluateBooleanExpr(attrs.can_create) : true;
}

function evaluateFieldBooleanOption(option) {
    if (typeof option === "boolean") {
        return option;
    }
    if (typeof option === "string") {
        return evaluateBooleanExpr(option);
    }
    return true;
}

export function m2o_options_props_create(props, attrs, options) {
    const canQuickCreate = evaluateSystemParameterDefaultTrue("create");
    const hasCreatePermission = evaluateHasCreatePermission(attrs);
    if (options.no_create || options.no_quick_create) {
        props.canQuickCreate = false;
    } else if ("no_quick_create" in options) {
        props.canQuickCreate = hasCreatePermission;
    } else if ("create" in options) {
        // Field option set, but must respect can_create security attribute
        props.canQuickCreate =
            hasCreatePermission && evaluateFieldBooleanOption(options.create);
    } else if (!canQuickCreate && props.canQuickCreate) {
        props.canQuickCreate = false;
    } else if (canQuickCreate && !props.canQuickCreate) {
        props.canQuickCreate = hasCreatePermission;
    }
    return props;
}

export function m2o_options_props_create_edit(props, attrs, options) {
    const canCreateEdit = evaluateSystemParameterDefaultTrue("create_edit");
    const hasCreatePermission = evaluateHasCreatePermission(attrs);
    if (options.no_create || options.no_create_edit) {
        props.canCreateEdit = false;
    } else if ("no_create_edit" in options) {
        // Same condition set in web/views/fields/many2one/many2one_field
        props.canCreateEdit = hasCreatePermission;
    } else if ("create_edit" in options) {
        // Field option set, but must respect can_create security attribute
        props.canCreateEdit =
            hasCreatePermission && evaluateFieldBooleanOption(options.create_edit);
    } else if (!canCreateEdit && props.canCreateEdit) {
        props.canCreateEdit = false;
    } else if (canCreateEdit && !props.canCreateEdit) {
        // Same condition set in web/views/fields/many2one/many2one_field
        props.canCreateEdit = hasCreatePermission;
    }
    return props;
}

export function m2o_options_props_limit(props, attrs, options) {
    const ir_options = session.web_m2x_options;
    if (Number(options.limit)) {
        props.searchLimit = Number(options.limit);
    } else if (Number(ir_options["web_m2x_options.limit"])) {
        props.searchLimit = Number(ir_options["web_m2x_options.limit"]);
    }
    return props;
}

export function m2o_options_props_open(props, attrs, options) {
    if (!("no_open" in options)) {
        props.canOpen = evaluateSystemParameterDefaultTrue("open");
    }
    return props;
}

export function m2o_options_props(props, attrs, options) {
    let newProps = props;
    newProps = m2o_options_props_create(newProps, attrs, options);
    newProps = m2o_options_props_create_edit(newProps, attrs, options);
    newProps = m2o_options_props_limit(newProps, attrs, options);
    newProps = m2o_options_props_open(newProps, attrs, options);
    newProps.fieldColor = options.field_color;
    newProps.fieldColorOptions = options.colors;
    newProps.m2xCreateOverride = "create" in options;
    newProps.m2xCreateEditOverride = "create_edit" in options;
    newProps.fieldColorStyle = options.color_style;
    newProps.fieldIcon = options.field_icon;
    newProps.fieldIconOptions = options.icons;
    return newProps;
}

const oldBuildM2OFieldDescription = many2OneField.buildM2OFieldDescription;
many2OneField.buildM2OFieldDescription = (component) => {
    const _super = oldBuildM2OFieldDescription(component);
    return {
        ..._super,
        extractProps(staticInfo, dynamicInfo) {
            const props = many2OneField.extractM2OFieldProps(staticInfo, dynamicInfo);
            return m2o_options_props(props, staticInfo.attrs, staticInfo.options);
        },
    };
};

const oldcomputeM2OProps = many2one.computeM2OProps;
many2one.computeM2OProps = (fieldProps) => {
    const _super = oldcomputeM2OProps(fieldProps);
    return {
        ..._super,
        searchLimit: fieldProps.searchLimit,
        m2xCreateOverride: fieldProps.m2xCreateOverride,
        m2xCreateEditOverride: fieldProps.m2xCreateEditOverride,
        fieldColor: fieldProps.fieldColor,
        fieldColorOptions: fieldProps.fieldColorOptions,
        fieldColorStyle: fieldProps.fieldColorStyle,
        fieldIcon: fieldProps.fieldIcon,
        fieldIconOptions: fieldProps.fieldIconOptions,
    };
};

// FIXME: Many2OneReferenceField does not support m2o_options_props.
// This no-op prevents crashes, but proper option support is still missing.
// See roadmap note in PR #3191
patch(Many2OneReferenceField, {
    // eslint-disable-next-line no-unused-vars
    m2o_options_props(props, attrs, options) {
        return props;
    },
});

// FIXME: KanbanMany2One does not support m2o_options_props (e.g. searchLimit).
// Accepting these props prevents "unknown key" validation errors when the
// field description is built with m2o_options_props (e.g. kanban many2one avatar).
KanbanMany2One.props = {
    ...KanbanMany2One.props,
    ...fieldColorProps,
    ...m2xOverrideProps,
    ...fieldIconProps,
    searchLimit: {type: Number, optional: true},
};

patch(many2OneField.Many2OneField.prototype, {
    get m2oProps() {
        const props = super.m2oProps;
        props.searchLimit = this.props.searchLimit;
        props.m2xCreateOverride = this.props.m2xCreateOverride;
        props.m2xCreateEditOverride = this.props.m2xCreateEditOverride;
        props.fieldColor = this.props.fieldColor;
        props.fieldColorOptions = this.props.fieldColorOptions;
        props.fieldColorStyle = this.props.fieldColorStyle;
        props.fieldIcon = this.props.fieldIcon;
        props.fieldIconOptions = this.props.fieldIconOptions;
        return props;
    },
});

patch(Many2One.prototype, {
    // Enforce the create/create_edit/open system parameters here, on the shared
    // Many2One component, rather than only in the many2one field's extractProps.
    // Specialized widgets (e.g. sol_product_many2one on sale/purchase order lines)
    // define their own extractProps and never call m2o_options_props, so a
    // field-level override does not reach them. They all render this component,
    // so gating it here covers every many2one. Field-level create/create_edit
    // options still take precedence, see m2o_options_props.
    get activeActions() {
        const actions = super.activeActions;
        if (
            !this.props.m2xCreateEditOverride &&
            !evaluateSystemParameterDefaultTrue("create_edit")
        ) {
            actions.createEdit = false;
        }
        return actions;
    },
    get hasLinkButton() {
        if (!evaluateSystemParameterDefaultTrue("open")) {
            return false;
        }
        return super.hasLinkButton;
    },
    get many2XAutocompleteProps() {
        let search_limit = 0;
        if (this.props.searchLimit) {
            search_limit = this.props.searchLimit;
        } else {
            search_limit = evaluateSystemParameterNumber("limit");
        }
        const field_color = this.props.fieldColor;
        const field_color_options = this.props.fieldColorOptions;
        const props = super.many2XAutocompleteProps;
        const ret_props = {...props};
        if (Number(search_limit) && Number(search_limit) > 1) {
            ret_props.searchLimit = search_limit - 1;
        }
        if (field_color && field_color_options) {
            ret_props.fieldColor = field_color;
            ret_props.fieldColorOptions = field_color_options;
            ret_props.fieldColorStyle = this.props.fieldColorStyle;
        }
        if (this.props.fieldIcon && this.props.fieldIconOptions) {
            ret_props.fieldIcon = this.props.fieldIcon;
            ret_props.fieldIconOptions = this.props.fieldIconOptions;
        }
        if (
            !this.props.m2xCreateOverride &&
            !evaluateSystemParameterDefaultTrue("create")
        ) {
            ret_props.quickCreate = null;
        }
        return ret_props;
    },
});

patch(many2ManyTagsField, {
    m2m_options_props_create(props, attrs, options) {
        const canQuickCreate = evaluateSystemParameterDefaultTrue("create");
        const hasCreatePermission = evaluateHasCreatePermission(attrs);
        // Create option already available for m2m fields
        if (!options.no_quick_create) {
            if ("create" in options) {
                // Field option set, but must respect can_create security attribute
                props.canQuickCreate =
                    hasCreatePermission && evaluateFieldBooleanOption(options.create);
            } else if (!canQuickCreate && props.canQuickCreate) {
                props.canQuickCreate = false;
            } else if (canQuickCreate && !props.canQuickCreate) {
                props.canQuickCreate = hasCreatePermission;
            }
        }
        return props;
    },

    m2m_options_props_create_edit(props, attrs, options) {
        const canCreateEdit = evaluateSystemParameterDefaultTrue("create_edit");
        const hasCreatePermission = evaluateHasCreatePermission(attrs);
        if (options.no_create_edit) {
            props.canCreateEdit = false;
        } else if ("no_create_edit" in options) {
            // Same condition set in web/views/fields/many2one/many2one_field
            props.canCreateEdit = hasCreatePermission;
        } else if ("create_edit" in options) {
            props.canCreateEdit =
                hasCreatePermission && evaluateFieldBooleanOption(options.create_edit);
        } else if (!canCreateEdit && props.canCreateEdit) {
            props.canCreateEdit = false;
        } else if (canCreateEdit && !props.canCreateEdit) {
            // Same condition set in web/views/fields/many2one/many2one_field
            props.canCreateEdit = hasCreatePermission;
        }
        return props;
    },

    m2m_options_props_limit(props, attrs, options) {
        const ir_options = session.web_m2x_options;
        if (Number(options.limit) && options.limit > 1) {
            props.searchLimit = Number(options.limit) - 1;
        } else if (
            Number(ir_options["web_m2x_options.limit"]) &&
            ir_options["web_m2x_options.limit"] > 1
        ) {
            props.searchLimit = Number(ir_options["web_m2x_options.limit"]) - 1;
        }
        return props;
    },

    m2m_options_props(props, attrs, options) {
        let newProps = props;
        newProps = this.m2m_options_props_create(newProps, attrs, options);
        newProps = this.m2m_options_props_create_edit(newProps, attrs, options);
        newProps = this.m2m_options_props_limit(newProps, attrs, options);
        newProps.fieldColor = options.field_color;
        newProps.fieldColorOptions = options.colors;
        newProps.fieldColorStyle = options.color_style;
        newProps.fieldIcon = options.field_icon;
        newProps.fieldIconOptions = options.icons;
        return newProps;
    },
    extractProps({attrs, options, string}, dynamicInfo) {
        const props = super.extractProps({attrs, options, string}, dynamicInfo);
        return this.m2m_options_props(props, attrs, options);
    },
});

// Bootstrap theme colours resolve through CSS variables, which Odoo defines
// for both the light and the dark theme. Odoo compiles Bootstrap without the
// "bs-" prefix, so the variable is --success, not --bs-success.
const BOOTSTRAP_COLORS = new Set([
    "primary",
    "secondary",
    "success",
    "info",
    "warning",
    "danger",
    "light",
    "dark",
]);

function colorStyle(style, color) {
    const css = BOOTSTRAP_COLORS.has(color) ? `var(--${color})` : color;
    if (style === "bar") {
        return `box-shadow: inset 3px 0 0 ${css}`;
    }
    return "color:" + css;
}

patch(Many2XAutocomplete.prototype, {
    async loadOptionsSource(request) {
        var options = await super.loadOptionsSource(request);
        this.field_color = this.props.fieldColor;
        this.colors = this.props.fieldColorOptions;
        const useColor = Boolean(this.colors && this.field_color);
        const fieldIcon = this.props.fieldIcon;
        const icons = this.props.fieldIconOptions;
        const useIcon = Boolean(fieldIcon && icons);
        if (useColor || useIcon) {
            // Record suggestions carry their record in data; the "Search
            // More" and "Create" entries have none.
            const recordId = (option) => option.data?.record?.id;
            var value_ids = options.map(recordId).filter(Boolean);
            if (!value_ids.length) {
                return options;
            }
            const objects = await this.orm.call(
                this.props.resModel,
                "search_read",
                [],
                {
                    domain: [["id", "in", value_ids]],
                    fields: [
                        ...(useColor ? [this.field_color] : []),
                        ...(useIcon ? [fieldIcon] : []),
                    ],
                }
            );
            const objectsById = Object.fromEntries(
                objects.map((object) => [object.id, object])
            );
            for (const option of options) {
                const object = objectsById[recordId(option)];
                if (!object) {
                    continue;
                }
                if (useColor) {
                    // Find color with field value as key. An unmapped value
                    // keeps black text, but gets no bar: a black bar would
                    // read as one more category.
                    const color = this.colors[object[this.field_color]];
                    if (color || this.props.fieldColorStyle !== "bar") {
                        option.style = colorStyle(
                            this.props.fieldColorStyle,
                            color || "black"
                        );
                    }
                }
                if (useIcon) {
                    option.icon = icons[object[fieldIcon]];
                }
            }
        }
        return options;
    },
});

patch(FormController.prototype, {
    /**
     * @override
     */
    setup() {
        super.setup(...arguments);
        this._setSubViewLimit();
    },
    /**
     * @override
     * add more method to add subview limit on formview
     */
    async _setSubViewLimit() {
        const ir_options = session.web_m2x_options || {};
        const activeFields = this.archInfo.fieldNodes,
            isSmall = this.user;

        var limit = ir_options["web_m2x_options.field_limit_entries"];
        if (!(typeof limit === "undefined")) {
            limit = parseInt(limit, 10);
        }
        for (const fieldName in activeFields) {
            const field = activeFields[fieldName];
            if (!isX2Many(field)) {
                // What follows only concerns x2many fields
                continue;
            }
            // Const fieldInfo = activeFields[fieldName];
            if (field.invisible) {
                // No need to fetch the sub view if the field is always invisible
                continue;
            }

            if (!field.field.useSubView) {
                // The FieldComponent used to render the field doesn't need a sub view
                continue;
            }
            let viewType = field.viewMode || "list,kanban";
            viewType = viewType.replace("tree", "list");
            if (viewType.includes(",")) {
                viewType = isSmall ? "kanban" : "list";
            }
            field.viewMode = viewType;
            if (field.views && field.views[viewType] && limit) {
                field.views[viewType].limit = limit;
            }
        }
    },
});

// O.W.L. v18+: schema is validated in dev mode on adding to registry
patch(registry.category("fields").validationSchema, {
    m2o_options_props_create: {type: Function, optional: true},
    m2o_options_props_create_edit: {type: Function, optional: true},
    m2o_options_props_limit: {type: Function, optional: true},
    m2o_options_props_open: {type: Function, optional: true},
    m2o_options_props: {type: Function, optional: true},
    m2m_options_props_create: {type: Function, optional: true},
    m2m_options_props_create_edit: {type: Function, optional: true},
    m2m_options_props_limit: {type: Function, optional: true},
    m2m_options_props: {type: Function, optional: true},
});

registry.category("fields").add(
    "many2one",
    {
        ...many2OneField.buildM2OFieldDescription(many2OneField.Many2OneField),
        extractProps(staticInfo, dynamicInfo) {
            const props = many2OneField.extractM2OFieldProps(staticInfo, dynamicInfo);
            return m2o_options_props(props, staticInfo.attrs, staticInfo.options);
        },
    },
    {force: true}
);
