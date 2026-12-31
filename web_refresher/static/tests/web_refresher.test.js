import {
    contains,
    defineModels,
    fields,
    models,
    mountView,
    webModels,
} from "@web/../tests/web_test_helpers";
import {expect, test} from "@odoo/hoot";
import {mockDate, runAllTimers} from "@odoo/hoot-mock";

class Task extends models.Model {
    name = fields.Char();
    date = fields.Date();
    _records = [
        {id: 1, name: "Monday task", date: "2024-01-01"},
        {id: 2, name: "Tuesday task", date: "2024-01-02"},
        {id: 3, name: "Wednesday task", date: "2024-01-03"},
    ];
}

const {ResCompany, ResPartner, ResUsers} = webModels;

defineModels([Task, ResCompany, ResPartner, ResUsers]);

const SEARCH_ARCH = `
    <search>
        <filter
            name="until_today"
            string="Until today"
            domain="[('date', '&lt;=', context_today().strftime('%Y-%m-%d'))]"
        />
    </search>
`;

async function refresh() {
    await contains(".oe_pager_refresh").click();
    await runAllTimers();
}

test("Refresh shows the records of the new day in a view left open", async () => {
    mockDate("2024-01-02 10:00:00");
    await mountView({
        resModel: "task",
        type: "list",
        arch: `<list limit="1"><field name="name"/><field name="date"/></list>`,
        searchViewArch: SEARCH_ARCH,
        context: {search_default_until_today: 1},
    });
    await contains(".o_pager_next").click();
    // Same day: the user stays on the page being looked at
    await refresh();
    expect(".o_pager_value").toHaveText("2");
    expect(".o_pager_limit").toHaveText("2");
    // The view stays open until the next day: its tasks show up
    mockDate("2024-01-03 10:00:00");
    await refresh();
    expect(".o_pager_limit").toHaveText("3");
});

test("Refresh keeps the record shown in a form left open", async () => {
    mockDate("2024-01-02 10:00:00");
    await mountView({
        resModel: "task",
        type: "form",
        arch: `<form><field name="name"/></form>`,
        searchViewArch: SEARCH_ARCH,
        context: {search_default_until_today: 1},
        resId: 1,
        resIds: [1, 2, 3],
    });
    await contains(".o_pager_next").click();
    await contains(".o_field_widget[name=name] input").edit("Tuesday task edited");
    // The domain of the search model changes, but not the record shown
    mockDate("2024-01-03 10:00:00");
    await refresh();
    expect(".o_pager_value").toHaveText("2");
    expect(".o_field_widget[name=name] input").toHaveValue("Tuesday task edited");
});
