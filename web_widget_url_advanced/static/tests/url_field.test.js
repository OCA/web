import {expect, test} from "@odoo/hoot";
import {
    defineModels,
    fields,
    models,
    mountView,
    onRpc,
} from "@web/../tests/web_test_helpers";

class Partner extends models.Model {
    _name = "res.partner";
    name = fields.Char();
}

class Product extends models.Model {
    url = fields.Char();
    label = fields.Char();
    partner_id = fields.Many2one({relation: "res.partner"});
    _records = [{id: 1, url: "www.example.com", label: "My label", partner_id: 7}];
}
Partner._records = [{id: 7, name: "Azure Interior"}];

defineModels([Product, Partner]);
onRpc("has_group", () => true);

test("url widget shows the text of another char field", async () => {
    await mountView({
        type: "form",
        resModel: "product",
        resId: 1,
        arch: `<form><field name="label"/><field name="url" widget="url" readonly="1" options="{'text_field': 'label'}"/></form>`,
    });
    expect(".o_field_url a").toHaveText("My label");
    expect(".o_field_url a").toHaveAttribute("href", "http://www.example.com");
});

test("url widget shows the name of a many2one field", async () => {
    await mountView({
        type: "form",
        resModel: "product",
        resId: 1,
        arch: `<form><field name="partner_id"/><field name="url" widget="url" readonly="1" text_field="partner_id"/></form>`,
    });
    expect(".o_field_url a").toHaveText("Azure Interior");
});

test("url widget adds a prefix to the link", async () => {
    await mountView({
        type: "form",
        resModel: "product",
        resId: 1,
        arch: `<form><field name="url" widget="url" readonly="1" options="{'prefix_name': 'tel', 'website_path': True}"/></form>`,
    });
    expect(".o_field_url a").toHaveAttribute("href", "tel:www.example.com");
});

test("copy clipboard url widget keeps the custom text", async () => {
    await mountView({
        type: "form",
        resModel: "product",
        resId: 1,
        arch: `<form><field name="label"/><field name="url" widget="CopyClipboardURL" readonly="1" options="{'text_field': 'label'}"/></form>`,
    });
    expect(".o_field_CopyClipboardURL a").toHaveText("My label");
});

test("plain url widget still works", async () => {
    await mountView({
        type: "form",
        resModel: "product",
        resId: 1,
        arch: `<form><field name="url" widget="url" readonly="1"/></form>`,
    });
    expect(".o_field_url a").toHaveText("www.example.com");
});
