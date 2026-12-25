import {
    contains,
    defineModels,
    fields,
    models,
    mountView,
    patchWithCleanup,
} from "@web/../tests/web_test_helpers";
import {describe, expect, test} from "@odoo/hoot";
import {queryAll} from "@odoo/hoot-dom";
import {runAllTimers} from "@odoo/hoot-mock";
import {session} from "@web/session";

describe.current.tags("desktop");

class Partner extends models.Model {
    name = fields.Char();
    type = fields.Selection({
        selection: [
            ["contact", "Contact"],
            ["delivery", "Delivery"],
            ["other", "Other"],
        ],
    });
    parent_id = fields.Many2one({relation: "partner"});
    tag_ids = fields.Many2many({relation: "partner"});

    _records = [
        {id: 1, name: "Acme", type: "contact"},
        {id: 2, name: "Acme Warehouse", type: "delivery"},
        {id: 3, name: "Acme Misc", type: "other"},
        {id: 4, name: "Jane", type: "contact", parent_id: 1},
    ];
}

defineModels([Partner]);

async function suggestionStyles(options, {field = "parent_id", widget = ""} = {}) {
    patchWithCleanup(session, {web_m2x_options: {}});
    await mountView({
        type: "form",
        resModel: "partner",
        resId: 4,
        arch: `
            <form>
                <field name="${field}" ${widget && `widget="${widget}"`} options="${options}"/>
            </form>`,
    });
    await contains(`.o_field_widget[name='${field}'] input`).edit("Acme", {
        confirm: false,
    });
    await runAllTimers();
    const items = queryAll(
        `.o_field_widget[name='${field}'] .o-autocomplete--dropdown-item:not(.o_m2o_dropdown_option) .dropdown-item`
    );
    expect(items).toHaveLength(3);
    return Object.fromEntries(
        items.map((el) => [el.textContent.trim(), el.getAttribute("style")])
    );
}

test("many2one dropdown suggestions are coloured by field_color", async () => {
    const styles = await suggestionStyles(
        "{'field_color': 'type', 'colors': {'contact': 'success', 'delivery': 'blue'}}"
    );
    expect(styles).toEqual({
        Acme: "color:var(--success)",
        "Acme Warehouse": "color:blue",
        "Acme Misc": "color:black",
    });
});

test("color_style 'bar' draws a theme-aware left accent bar", async () => {
    const styles = await suggestionStyles(
        "{'field_color': 'type', 'color_style': 'bar', 'colors': {'contact': 'success', 'delivery': '#123456'}}"
    );
    expect(styles).toEqual({
        Acme: "box-shadow: inset 3px 0 0 var(--success)",
        "Acme Warehouse": "box-shadow: inset 3px 0 0 #123456",
        // An unmapped value gets no bar rather than a black one
        "Acme Misc": null,
    });
    // The theme variable must resolve, or the bar silently disappears.
    const acme = queryAll(".o-autocomplete--dropdown-item .dropdown-item").find(
        (el) => el.textContent.trim() === "Acme"
    );
    expect(getComputedStyle(acme).boxShadow).toMatch(/rgb/);
});

test("many2many_tags suggestions are coloured by field_color", async () => {
    const styles = await suggestionStyles(
        "{'field_color': 'type', 'color_style': 'bar', 'colors': {'contact': 'success', 'delivery': '#123456'}}",
        {field: "tag_ids", widget: "many2many_tags"}
    );
    expect(styles).toEqual({
        Acme: "box-shadow: inset 3px 0 0 var(--success)",
        "Acme Warehouse": "box-shadow: inset 3px 0 0 #123456",
        "Acme Misc": null,
    });
});
