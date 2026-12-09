/* Copyright 2026 ForgeFlow S.L. (https://www.forgeflow.com)
 * License LGPL-3.0 or later (http://www.gnu.org/licenses/lgpl.html). */
import {
    contains,
    defineModels,
    fields,
    getFacetTexts,
    models,
    mountWithSearch,
    removeFacet,
    toggleMenuItem,
    toggleSearchBarMenu,
} from "@web/../tests/web_test_helpers";
import {describe, expect, test} from "@odoo/hoot";
import {keyDown, keyUp} from "@odoo/hoot-dom";
import {SearchBar} from "@web/search/search_bar/search_bar";

describe.current.tags("desktop");

class Foo extends models.Model {
    foo = fields.Char();
    bar = fields.Integer();
}

defineModels([Foo]);

const IR_FILTERS = [
    {
        context: "{}",
        domain: "[('bar', '=', 1)]",
        id: 1,
        is_default: false,
        name: "Bar is 1",
        sort: "[]",
        user_id: [2, "Mitchell Admin"],
    },
    {
        context: "{'group_by': ['foo']}",
        domain: "[('bar', '>', 5)]",
        id: 2,
        is_default: false,
        name: "Grouped",
        sort: "[]",
        user_id: false,
    },
];

async function mountSearchBar() {
    const searchBar = await mountWithSearch(SearchBar, {
        resModel: "foo",
        searchMenuTypes: ["filter", "groupBy", "favorite"],
        searchViewId: false,
        searchViewArch: `
            <search>
                <filter string="Draft" name="draft" domain="[('foo', '=', 'draft')]"/>
            </search>
        `,
        irFilters: IR_FILTERS,
    });
    await toggleSearchBarMenu();
    await toggleMenuItem("Draft");
    return searchBar;
}

function addButton(favoriteName) {
    return `.o_favorite_menu .o_menu_item:contains(${favoriteName}) .o_web_search_favorite_add_button`;
}

describe("WebSearchFavoriteAdd", () => {
    test("the + button adds the favorite to the current search", async () => {
        const searchBar = await mountSearchBar();
        await contains(addButton("Bar is 1")).click();
        expect(getFacetTexts()).toEqual(["Draft", "Bar is 1"]);
        expect(searchBar.env.searchModel.domain).toEqual([
            "&",
            ["foo", "=", "draft"],
            ["bar", "=", 1],
        ]);
    });

    test("shift + click adds the favorite, a plain click replaces", async () => {
        await mountSearchBar();
        await keyDown("Shift");
        await toggleMenuItem("Bar is 1");
        await keyUp("Shift");
        expect(getFacetTexts()).toEqual(["Draft", "Bar is 1"]);
        await toggleMenuItem("Grouped");
        expect(getFacetTexts()).toEqual(["Grouped"]);
    });

    test("removing the added favorite keeps the rest of the search", async () => {
        const searchBar = await mountSearchBar();
        await contains(addButton("Bar is 1")).click();
        await removeFacet("Bar is 1");
        expect(getFacetTexts()).toEqual(["Draft"]);
        expect(searchBar.env.searchModel.domain).toEqual([["foo", "=", "draft"]]);
    });

    test("only the domain of the favorite is added", async () => {
        const searchBar = await mountSearchBar();
        await contains(addButton("Grouped")).click();
        expect(getFacetTexts()).toEqual(["Draft", "Grouped"]);
        expect(searchBar.env.searchModel.groupBy).toEqual([]);
    });

    test("adding the same favorite twice gives one facet", async () => {
        await mountSearchBar();
        await contains(addButton("Bar is 1")).click();
        await contains(addButton("Bar is 1")).click();
        expect(getFacetTexts()).toEqual(["Draft", "Bar is 1"]);
    });

    test("adding a favorite again after removing it reuses its filter", async () => {
        await mountSearchBar();
        await contains(addButton("Bar is 1")).click();
        await removeFacet("Bar is 1");
        await toggleSearchBarMenu();
        await contains(addButton("Bar is 1")).click();
        expect(getFacetTexts()).toEqual(["Draft", "Bar is 1"]);
        expect(".o_filter_menu .o_menu_item:contains(Bar is 1)").toHaveCount(1);
    });

    test("an active favorite is not added twice", async () => {
        await mountSearchBar();
        await toggleMenuItem("Bar is 1");
        expect(addButton("Bar is 1")).toHaveCount(0);
        expect(addButton("Grouped")).toHaveCount(1);
        await keyDown("Shift");
        await toggleMenuItem("Bar is 1");
        await keyUp("Shift");
        expect(getFacetTexts()).toEqual([]);
    });
});
