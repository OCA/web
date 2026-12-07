/* Copyright 2024 OpenStudio
 * License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl). */

import {
    defineModels,
    defineParams,
    fields,
    getFacetTexts,
    isOptionSelected,
    models,
    mountWithSearch,
    toggleMenuItem,
    toggleMenuItemOption,
    toggleSearchBarMenu,
} from "@web/../tests/web_test_helpers";
import {describe, expect, test} from "@odoo/hoot";
import {SearchBar} from "@web/search/search_bar/search_bar";
import {mockDate} from "@odoo/hoot-mock";
import {queryAllTexts} from "@odoo/hoot-dom";

describe.current.tags("desktop");

class Foo extends models.Model {
    date_field = fields.Date({string: "Date"});
    datetime_field = fields.Datetime({string: "Datetime"});
}

defineModels([Foo]);

async function mountDateFilter(fieldName = "date_field", params = {}) {
    const searchBar = await mountWithSearch(SearchBar, {
        resModel: "foo",
        searchViewId: false,
        searchMenuTypes: ["filter"],
        searchViewArch: `
            <search>
                <filter string="Date" name="date_filter" date="${fieldName}"/>
            </search>
        `,
        ...params,
    });
    await toggleSearchBarMenu();
    await toggleMenuItem("Date");
    return searchBar.env.searchModel;
}

describe("WebWidgetDateMoreFilters", () => {
    test("the new periods are offered after the months, quarters and years", async () => {
        mockDate("2024-12-04T10:00:00");
        await mountDateFilter();
        expect(queryAllTexts`.o-dropdown--menu .o_item_option`).toEqual([
            "December",
            "November",
            "October",
            "Q4",
            "Q3",
            "Q2",
            "Q1",
            "2024",
            "2023",
            "2022",
            "Today",
            "Yesterday",
            "This week",
            "Last week",
            "Last 7 days",
            "Last 30 days",
            "Last 365 days",
        ]);
    });

    test("each period filters its own days on a date field", async () => {
        mockDate("2024-12-04T10:00:00");
        defineParams({lang_parameters: {week_start: 1}});
        const searchModel = await mountDateFilter();
        const expectedRanges = {
            Today: ["2024-12-04", "2024-12-05"],
            Yesterday: ["2024-12-03", "2024-12-04"],
            "This week": ["2024-12-02", "2024-12-09"],
            "Last week": ["2024-11-25", "2024-12-02"],
            "Last 7 days": ["2024-11-28", "2024-12-05"],
            "Last 30 days": ["2024-11-05", "2024-12-05"],
            "Last 365 days": ["2023-12-06", "2024-12-05"],
        };
        for (const [period, [fromDay, toDay]] of Object.entries(expectedRanges)) {
            await toggleMenuItemOption("Date", period);
            expect(searchModel.domain).toEqual([
                "&",
                ["date_field", ">=", fromDay],
                ["date_field", "<", toDay],
            ]);
            expect(getFacetTexts()).toEqual([`Date: ${period}`]);
            expect(isOptionSelected("Date", period)).toBe(true);
        }
        await toggleMenuItemOption("Date", "Last 365 days");
        expect(searchModel.domain).toEqual([]);
        expect(getFacetTexts()).toEqual([]);
    });

    test("a period replaces the months and years selected", async () => {
        mockDate("2024-12-04T10:00:00");
        const searchModel = await mountDateFilter();
        await toggleMenuItemOption("Date", "December");
        expect(getFacetTexts()).toEqual(["Date: December 2024"]);
        await toggleMenuItemOption("Date", "Last 7 days");
        expect(getFacetTexts()).toEqual(["Date: Last 7 days"]);
        expect(isOptionSelected("Date", "December")).toBe(false);
        expect(isOptionSelected("Date", "2024")).toBe(false);
        await toggleMenuItemOption("Date", "November");
        expect(getFacetTexts()).toEqual(["Date: November 2024"]);
        expect(searchModel.domain).toEqual([
            "&",
            ["date_field", ">=", "2024-11-01"],
            ["date_field", "<=", "2024-11-30"],
        ]);
    });

    test("yesterday on the first day of a month", async () => {
        mockDate("2025-03-01T10:00:00");
        const searchModel = await mountDateFilter();
        await toggleMenuItemOption("Date", "Yesterday");
        expect(searchModel.domain).toEqual([
            "&",
            ["date_field", ">=", "2025-02-28"],
            ["date_field", "<", "2025-03-01"],
        ]);
    });

    test("the weeks start on the first day of the week of the language", async () => {
        mockDate("2024-12-04T10:00:00");
        defineParams({lang_parameters: {week_start: 7}});
        const searchModel = await mountDateFilter();
        await toggleMenuItemOption("Date", "This week");
        expect(searchModel.domain).toEqual([
            "&",
            ["date_field", ">=", "2024-12-01"],
            ["date_field", "<", "2024-12-08"],
        ]);
        await toggleMenuItemOption("Date", "Last week");
        expect(searchModel.domain).toEqual([
            "&",
            ["date_field", ">=", "2024-11-24"],
            ["date_field", "<", "2024-12-01"],
        ]);
    });

    test("a datetime field is filtered on the days of the user", async () => {
        mockDate("2024-12-04T10:00:00", +1);
        const searchModel = await mountDateFilter("datetime_field");
        await toggleMenuItemOption("Date", "Today");
        expect(searchModel.domain).toEqual([
            "&",
            ["datetime_field", ">=", "2024-12-03 23:00:00"],
            ["datetime_field", "<", "2024-12-04 23:00:00"],
        ]);
    });

    test("a period can be selected by default", async () => {
        mockDate("2024-12-04T10:00:00");
        const searchModel = await mountDateFilter("date_field", {
            context: {search_default_date_filter: "custom_last_7_days"},
        });
        expect(getFacetTexts()).toEqual(["Date: Last 7 days"]);
        expect(searchModel.domain).toEqual([
            "&",
            ["date_field", ">=", "2024-11-28"],
            ["date_field", "<", "2024-12-05"],
        ]);
    });

    test("a filter declaring its own options keeps them alone", async () => {
        mockDate("2024-12-04T10:00:00");
        await mountWithSearch(SearchBar, {
            resModel: "foo",
            searchViewId: false,
            searchMenuTypes: ["filter"],
            searchViewArch: `
                <search>
                    <filter string="Date" name="date_filter" date="date_field">
                        <filter name="future" string="Future" domain="[('date_field', '>', context_today().strftime('%Y-%m-%d'))]"/>
                    </filter>
                </search>
            `,
        });
        await toggleSearchBarMenu();
        await toggleMenuItem("Date");
        expect(queryAllTexts`.o-dropdown--menu .o_item_option`.slice(-2)).toEqual([
            "2022",
            "Future",
        ]);
    });
});
