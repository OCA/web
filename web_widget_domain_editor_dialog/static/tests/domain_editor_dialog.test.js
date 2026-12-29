import {describe, expect, test} from "@odoo/hoot";
import {click} from "@odoo/hoot-dom";
import {animationFrame} from "@odoo/hoot-mock";
import {
    Country,
    Partner,
    Player,
    Product,
    Stage,
    Team,
} from "@web/../tests/core/tree_editor/condition_tree_editor_test_helpers";
import {
    contains,
    defineModels,
    defineWebModels,
    mountView,
    onRpc,
} from "@web/../tests/web_test_helpers";

describe.current.tags("desktop");

defineWebModels();
defineModels([Partner, Product, Team, Player, Country, Stage]);

const FORM_ARCH = `
    <form>
        <field name="foo" widget="domain" options="{'model': 'partner'}"/>
    </form>`;

test("the record button opens the domain editor dialog with a multi select list", async () => {
    Partner._records[0].foo = "[]";
    await mountView({type: "form", resModel: "partner", resId: 1, arch: FORM_ARCH});
    await contains(".o_domain_show_selection_button").click();
    expect(".o_dialog .modal-title").toHaveText("Select records...");
    expect(".o_dialog .o_data_row").toHaveCount(3);
    expect(".o_dialog .o_list_record_selector").toHaveCount(4);
    expect(".o_dialog .o_select_button").toHaveCount(1);
});

test("selecting records writes their ids in the domain field", async () => {
    Partner._records[0].foo = "[]";
    let saved = null;
    onRpc("web_save", ({args}) => {
        saved = args[1];
    });
    await mountView({type: "form", resModel: "partner", resId: 1, arch: FORM_ARCH});
    await contains(".o_domain_show_selection_button").click();
    await contains(".o_dialog .o_data_row:eq(0) .o_list_record_selector input").click();
    await contains(".o_dialog .o_data_row:eq(1) .o_list_record_selector input").click();
    await contains(".o_dialog .o_select_button").click();
    expect(".o_dialog").toHaveCount(0);
    await contains(".o_form_button_save").click();
    expect(saved.foo).toBe(JSON.stringify([["id", "in", [1, 2]]]));
});

test("selecting all records keeps the filters of the dialog instead of the ids", async () => {
    Partner._records[0].foo = "[('bar', '=', True)]";
    let saved = null;
    onRpc("web_save", ({args}) => {
        saved = args[1];
    });
    await mountView({type: "form", resModel: "partner", resId: 1, arch: FORM_ARCH});
    await contains(".o_domain_show_selection_button").click();
    expect(".o_dialog .o_data_row").toHaveCount(2);
    await contains(".o_dialog thead .o_list_record_selector input").click();
    await animationFrame();
    await contains(".o_dialog .o_select_button").click();
    await contains(".o_form_button_save").click();
    expect(saved.foo).toBe(JSON.stringify([["bar", "=", true]]));
});

test("a readonly domain field still opens the standard dialog", async () => {
    Partner._records[0].foo = "[]";
    await mountView({
        type: "form",
        resModel: "partner",
        resId: 1,
        arch: `<form><field name="foo" widget="domain" readonly="1" options="{'model': 'partner'}"/></form>`,
    });
    await click(".o_domain_show_selection_button");
    await animationFrame();
    expect(".o_dialog .modal-title").toHaveText("Selected records");
    expect(".o_dialog .o_select_button").toHaveCount(0);
});
