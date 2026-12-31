import {Component, useState, xml} from "@odoo/owl";
import {
    MaskedValue,
    MaskedValueSystray,
    maskedValues,
} from "@web_widget_masked_value/masked_value.esm";
import {beforeEach, expect, test} from "@odoo/hoot";
import {
    contains,
    defineModels,
    fields,
    models,
    mountView,
    mountWithCleanup,
} from "@web/../tests/web_test_helpers";
import {queryAllTexts, waitForNone} from "@odoo/hoot-dom";

class Partner extends models.Model {
    salary = fields.Float();
    bonus = fields.Float();
    _records = [{id: 1, salary: 1500.5, bonus: 20}];
}

defineModels([Partner]);

beforeEach(() => {
    maskedValues.visible = false;
});

test("masked value field reveals every value with one click", async () => {
    await mountView({
        resModel: "partner",
        type: "form",
        resId: 1,
        arch: `
            <form>
                <field name="salary" widget="masked_value" readonly="1"
                    options="{'show_toggle': True}"/>
                <field name="bonus" widget="masked_value" readonly="1"/>
            </form>`,
    });
    expect(queryAllTexts(".o_masked_value")).toEqual(["*****", "*****"]);
    await contains(".o_masked_value_toggle").click();
    expect(queryAllTexts(".o_masked_value")).toEqual(["1,500.50", "20.00"]);
    await contains(".o_masked_value_toggle").click();
    expect(queryAllTexts(".o_masked_value")).toEqual(["*****", "*****"]);
});

test("masked value systray shows only while values are masked", async () => {
    class Parent extends Component {
        static components = {MaskedValue, MaskedValueSystray};
        static props = {};
        static template = xml`
            <div>
                <MaskedValueSystray/>
                <MaskedValue t-if="state.show" value="'42'"/>
            </div>`;

        setup() {
            this.state = useState({show: true});
        }
    }
    const parent = await mountWithCleanup(Parent);
    expect(".o_masked_value").toHaveText("*****");
    await contains(".o_masked_value_systray button").click();
    expect(".o_masked_value").toHaveText("42");
    parent.state.show = false;
    await waitForNone(".o_masked_value_systray");
    expect(".o_masked_value_systray").toHaveCount(0);
});
