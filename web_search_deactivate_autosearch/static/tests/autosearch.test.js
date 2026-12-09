import {beforeEach, describe, expect, test} from "@odoo/hoot";
import {click} from "@odoo/hoot-dom";
import {animationFrame} from "@odoo/hoot-mock";
import {
    contains,
    defineModels,
    defineWebModels,
    editSearch,
    fields,
    models,
    mountView,
    onRpc,
    patchWithCleanup,
    validateSearch,
} from "@web/../tests/web_test_helpers";
import {SearchModel} from "@web/search/search_model";
import {browser} from "@web/core/browser/browser";

describe.current.tags("desktop");

class Item extends models.Model {
    _name = "test.item";
    name = fields.Char();
    _records = [
        {id: 1, name: "Alice"},
        {id: 2, name: "Bob"},
    ];
}
defineWebModels();
defineModels([Item]);

const STORAGE_KEY = "odoo.deactivateAutoSearch.test.item";

beforeEach(() => {
    browser.localStorage.removeItem(STORAGE_KEY);
});

async function mountPartnerList() {
    const searchCalls = [];
    onRpc("web_search_read", ({kwargs}) => {
        searchCalls.push(kwargs.domain);
    });
    await mountView({
        type: "list",
        resModel: "test.item",
        arch: `<list><field name="name"/></list>`,
        searchViewArch: `<search>
            <field name="name"/>
            <filter name="by_name" string="By name" context="{'group_by': 'name'}"/>
        </search>`,
    });
    return searchCalls;
}

test("auto search checkbox is shown and checked by default", async () => {
    await mountPartnerList();
    expect("#autosearch_input").toHaveCount(1);
    expect("#autosearch_input").toBeChecked();
});

test("with auto search on, a filter reloads the list at once", async () => {
    const searchCalls = await mountPartnerList();
    expect(".o_data_row").toHaveCount(2);
    await editSearch("Ali");
    await validateSearch();
    expect(".o_data_row").toHaveCount(1);
    expect(searchCalls.length).toBe(2);
});

test("with auto search off, a filter waits for the search icon", async () => {
    const searchCalls = await mountPartnerList();
    await contains("#autosearch_input").click();
    expect("#autosearch_input").not.toBeChecked();
    expect(browser.localStorage.getItem(STORAGE_KEY)).toBe("true");
    const filtered = (domain) => domain.length > 0;

    await editSearch("Ali");
    await validateSearch();
    // The facet is added but the list is not searched with it.
    expect(".o_searchview_facet").toHaveCount(1);
    expect(".o_data_row").toHaveCount(2);
    expect(searchCalls.filter(filtered)).toHaveLength(0);

    await click(".o_searchview_icon");
    await animationFrame();
    expect(".o_data_row").toHaveCount(1);
    expect(searchCalls.filter(filtered)).toEqual([[["name", "ilike", "Ali"]]]);
});

test("turning auto search back on restores the default behaviour", async () => {
    const searchCalls = await mountPartnerList();
    await contains("#autosearch_input").click();
    await contains("#autosearch_input").click();
    expect("#autosearch_input").toBeChecked();
    expect(browser.localStorage.getItem(STORAGE_KEY)).toBe("false");
    await editSearch("Ali");
    await validateSearch();
    expect(".o_data_row").toHaveCount(1);
    expect(searchCalls.at(-1)).toEqual([["name", "ilike", "Ali"]]);
});

test("with auto search off, a group by waits for the search icon", async () => {
    const groupCalls = [];
    onRpc("web_read_group", ({kwargs}) => {
        groupCalls.push(kwargs.groupby);
    });
    let searchModel = null;
    patchWithCleanup(SearchModel.prototype, {
        setup() {
            super.setup(...arguments);
            searchModel = this;
        },
    });
    await mountPartnerList();
    await contains("#autosearch_input").click();
    const item = Object.values(searchModel.searchItems).find(
        (i) => i.name === "by_name"
    );
    searchModel.toggleSearchItem(item.id);
    await animationFrame();
    expect(".o_searchview_facet").toHaveCount(1);
    expect(".o_group_header").toHaveCount(0);
    expect(groupCalls).toHaveLength(0);

    await click(".o_searchview_icon");
    await animationFrame();
    expect(".o_group_header").toHaveCount(2);
    expect(groupCalls).toEqual([["name"]]);
});
