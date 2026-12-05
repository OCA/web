import {expect, test} from "@odoo/hoot";
import {
    defineModels,
    fields,
    models,
    mountView,
    onRpc,
} from "@web/../tests/web_test_helpers";
import {iconName} from "@web_widget_popover/popover.esm";

class Partner extends models.Model {
    _name = "res.partner";
    note = fields.Char();
    _records = [
        {id: 1, note: "Check the credit limit"},
        {id: 2, note: false},
    ];
}
defineModels([Partner]);
onRpc("has_group", () => true);

test("popover icon shows with the default icon and holds the text", async () => {
    await mountView({
        type: "form",
        resModel: "res.partner",
        resId: 1,
        arch: `<form><field name="note" widget="popover" nolabel="1"/></form>`,
    });
    expect(".o_field_popover_icon").toHaveCount(1);
    expect(".o_field_popover_icon").toHaveAttribute("data-icon", "info");
    expect(".o_field_popover_icon").toHaveAttribute(
        "data-tooltip-info",
        JSON.stringify({message: "Check the credit limit"})
    );
});

test("popover icon uses the icon attribute, old fa- names included", async () => {
    await mountView({
        type: "form",
        resModel: "res.partner",
        resId: 1,
        arch: `<form><field name="note" widget="popover" icon="fa-warning"/></form>`,
    });
    expect(".o_field_popover_icon").toHaveAttribute("data-icon", "warning");
});

test("no icon when the field is empty", async () => {
    await mountView({
        type: "form",
        resModel: "res.partner",
        resId: 2,
        arch: `<form><field name="note" widget="popover"/></form>`,
    });
    expect(".o_field_popover_icon").toHaveCount(0);
});

test("icon names", () => {
    expect(iconName("fa-info-circle")).toBe("info");
    expect(iconName("fa-exclamation-triangle")).toBe("warning");
    expect(iconName("dock_to_left")).toBe("dock_to_left");
    expect(iconName(undefined)).toBe("info");
});
