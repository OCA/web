import {
    contains,
    defineModels,
    fields,
    models,
    mountView,
    webModels,
} from "@web/../tests/web_test_helpers";
import {describe, expect, test} from "@odoo/hoot";
import {press, queryAll} from "@odoo/hoot-dom";
import {animationFrame} from "@odoo/hoot-mock";

describe.current.tags("desktop");

const {ResCompany, ResPartner, ResUsers} = webModels;

class PartnerLine extends models.Model {
    _name = "partner.line";

    name = fields.Char();
    code = fields.Char();

    _records = [{id: 1, name: "Line 1", code: "L1"}];
}

class Partner extends models.Model {
    _name = "partner";

    name = fields.Char();
    ref = fields.Char();
    comment = fields.Char();
    line_ids = fields.One2many({relation: "partner.line"});

    _records = [
        {id: 1, name: "First", ref: "A1", comment: "Hello", line_ids: [1]},
        {id: 2, name: "Second", ref: "B2", comment: "World"},
    ];
}

defineModels([Partner, PartnerLine, ResCompany, ResPartner, ResUsers]);

const LIST_ARCH = `
    <list editable="bottom">
        <field name="name"/>
        <field name="ref"/>
        <field name="comment"/>
    </list>`;

function getColumnWidths() {
    return Object.fromEntries(
        queryAll("thead th[data-name]").map((th) => [
            th.dataset.name,
            th.getBoundingClientRect().width,
        ])
    );
}

async function pressAndWait(keys) {
    await press(keys);
    await animationFrame();
}

describe("WebTreeColumnKeyboardResize", () => {
    test("Shift+Up widens and Shift+Down narrows the focused column in a list with checkboxes", async () => {
        await mountView({type: "list", resModel: "partner", arch: LIST_ARCH});
        expect("thead th.o_list_record_selector").toHaveCount(1);

        await contains(".o_data_row:eq(0) td[name='ref']").click();
        const before = getColumnWidths();

        await pressAndWait(["shift", "ArrowUp"]);
        const widened = getColumnWidths();
        expect(widened.ref - before.ref).toBeGreaterThan(10);
        expect(Math.abs(widened.name - before.name)).toBeLessThan(5);
        expect(Math.abs(widened.comment - before.comment)).toBeLessThan(5);

        await pressAndWait(["shift", "ArrowDown"]);
        const narrowed = getColumnWidths();
        expect(widened.ref - narrowed.ref).toBeGreaterThan(10);
        expect(Math.abs(narrowed.comment - widened.comment)).toBeLessThan(5);
    });

    test("Shift+Up widens the last column in a list with checkboxes", async () => {
        await mountView({type: "list", resModel: "partner", arch: LIST_ARCH});

        await contains(".o_data_row:eq(0) td[name='comment']").click();
        const before = getColumnWidths();

        await pressAndWait(["shift", "ArrowUp"]);
        const after = getColumnWidths();
        expect(after.comment - before.comment).toBeGreaterThan(10);
    });

    test("Shift+Up widens the focused column in a list without checkboxes", async () => {
        await mountView({
            type: "form",
            resModel: "partner",
            resId: 1,
            arch: `
                <form>
                    <field name="line_ids">
                        <list editable="bottom">
                            <field name="name"/>
                            <field name="code"/>
                        </list>
                    </field>
                </form>`,
        });
        expect(".o_field_x2many_list thead th.o_list_record_selector").toHaveCount(0);

        await contains(
            ".o_field_x2many_list .o_data_row:eq(0) td[name='name']"
        ).click();
        const before = getColumnWidths();

        await pressAndWait(["shift", "ArrowUp"]);
        const after = getColumnWidths();
        expect(after.name - before.name).toBeGreaterThan(10);
        expect(Math.abs(after.code - before.code)).toBeLessThan(5);
    });
});
