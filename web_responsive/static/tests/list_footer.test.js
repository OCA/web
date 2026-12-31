/* Copyright 2026 Niccolò Ciavarella
 * License LGPL-3.0 or later (http://www.gnu.org/licenses/lgpl). */

import "@web_responsive/views/list/list_renderer.esm";
import {
    defineModels,
    fields,
    models,
    mountView,
    serverState,
} from "@web/../tests/web_test_helpers";
import {expect, queryAll, test} from "@odoo/hoot";
import {defineMailModels} from "@mail/../tests/mail_test_helpers";

class Order extends models.Model {
    _name = "order";

    name = fields.Char();
    sequence = fields.Integer();
    amount = fields.Integer();
    state = fields.Char();
    note = fields.Char();
    line_ids = fields.One2many({relation: "order.line"});

    _records = [
        {id: 1, name: "Order 1", amount: 10, state: "Done", line_ids: [1, 2]},
        {id: 2, name: "Order 2", amount: 20, state: "Draft"},
    ];
}

class OrderLine extends models.Model {
    _name = "order.line";

    name = fields.Char();
    amount = fields.Integer();
    note = fields.Char();

    _records = [
        {id: 1, name: "Line 1", amount: 4},
        {id: 2, name: "Line 2", amount: 6},
    ];
}

defineMailModels();
defineModels([Order, OrderLine]);

const NAME = `<field name="name"/>`;
const TOTAL = `<field name="amount" sum="Total"/>`;
const STATE = `<field name="state"/>`;
const NOTE = `<field name="note"/>`;
const OPTIONAL_NOTE = `<field name="note" optional="show"/>`;

function countColumns(selector) {
    return queryAll(selector).reduce((total, cell) => total + cell.colSpan, 0);
}

function expectFullFooter() {
    const columns = countColumns(".o_list_table thead tr > *");
    expect(columns).toBeGreaterThan(0);
    expect(countColumns(".o_list_table tfoot tr > *")).toBe(columns);
}

const LISTS = {
    "columns after the total": {arch: `<list>${NAME}${TOTAL}${STATE}${NOTE}</list>`},
    "total in the first column": {arch: `<list>${TOTAL}${NAME}${STATE}</list>`},
    "total in the last column": {arch: `<list>${NAME}${STATE}${TOTAL}</list>`},
    "without totals": {arch: `<list>${NAME}${STATE}</list>`},
    "optional columns": {arch: `<list>${NAME}${TOTAL}${STATE}${OPTIONAL_NOTE}</list>`},
    "handle column": {
        arch: `<list><field name="sequence" widget="handle"/>${NAME}${TOTAL}${STATE}</list>`,
    },
    "button column": {
        arch: `<list>${NAME}${TOTAL}<button name="action" type="object" string="Go"/></list>`,
    },
    "view button": {
        arch: `<list editable="bottom" open_form_view="1">${NAME}${TOTAL}${STATE}</list>`,
    },
    grouped: {arch: `<list>${NAME}${TOTAL}${STATE}</list>`, groupBy: ["state"]},
    "grouped without totals": {
        arch: `<list>${NAME}${STATE}</list>`,
        groupBy: ["state"],
    },
    "grouped with optional columns": {
        arch: `<list>${NAME}${TOTAL}${STATE}${OPTIONAL_NOTE}</list>`,
        groupBy: ["state"],
    },
};

for (const [name, params] of Object.entries(LISTS)) {
    test(`the footer covers all the columns: ${name}`, async () => {
        await mountView({resModel: "order", type: "list", ...params});
        expectFullFooter();
    });
}

test("the footer covers all the columns: editable in debug mode", async () => {
    serverState.debug = "1";
    await mountView({
        resModel: "order",
        type: "list",
        arch: `<list editable="bottom">${NAME}${TOTAL}${STATE}</list>`,
    });
    expectFullFooter();
});

test("the footer covers all the columns: one2many", async () => {
    await mountView({
        resModel: "order",
        type: "form",
        resId: 1,
        arch: `
            <form>
                <field name="line_ids">
                    <list editable="bottom">${NAME}${TOTAL}${NOTE}</list>
                </field>
            </form>`,
    });
    expectFullFooter();
    expect(".o_list_table tfoot .o_list_number").toHaveText("10");
});

test("the totals stay under their column", async () => {
    await mountView({resModel: "order", type: "list", ...LISTS.grouped});
    expect("tfoot td.o_list_number").toHaveCount(1);
    expect("tfoot td.o_list_number").toHaveText("30");
    expect(".o_group_header:first .o_list_number").toHaveCount(1);
});
