/* global vis */
import {click, getFixture} from "@web/../tests/helpers/utils";
import {makeView, setupViewRegistries} from "@web/../tests/views/helpers";
import {FAKE_ORDER_FIELDS} from "./helpers.esm";
import {getAxisFormat} from "@web_timeline/views/timeline/timeline_renderer.esm";
import {loadBundle} from "@web/core/assets";

const {Settings} = luxon;

let serverData = {};
let target = null;

/**
 * Run a callback with the given user (luxon) and vis (moment) locales.
 *
 * @param {String} userLocale
 * @param {String} visLocale
 * @param {Function} callback
 */
async function withLocales(userLocale, visLocale, callback) {
    await loadBundle("web_timeline.vis-timeline_lib");
    const previousUserLocale = Settings.defaultLocale;
    const previousVisLocale = vis.moment.locale();
    Settings.defaultLocale = userLocale;
    vis.moment.locale(visLocale);
    try {
        return await callback();
    } finally {
        Settings.defaultLocale = previousUserLocale;
        vis.moment.locale(previousVisLocale);
    }
}

QUnit.module("Views", (hooks) => {
    loadBundle("web_timeline.vis-timeline_lib");
    hooks.beforeEach(async () => {
        serverData = {
            models: {
                partner: {
                    fields: {
                        name: {string: "Name", type: "char"},
                    },
                    records: [
                        {id: 1, name: "Partner 1"},
                        {id: 2, name: "Partner 2"},
                        {id: 3, name: "Partner 3"},
                    ],
                },
                order: {
                    fields: FAKE_ORDER_FIELDS,
                    records: [
                        {
                            id: 1,
                            display_name: "Record 1",
                            date_start: "2024-01-01",
                            date_end: "2024-01-02",
                            partner_id: 1,
                        },
                        {
                            id: 2,
                            display_name: "Record 2",
                            date_start: "2024-01-03",
                            date_end: "2024-02-05",
                            partner_id: 1,
                        },
                        {
                            id: 3,
                            display_name: "Record 3",
                            date_start: "2024-01-10",
                            date_end: "2024-01-15",
                            partner_id: 2,
                        },
                        {
                            id: 4,
                            display_name: "Record 4",
                            date_start: "2024-01-15",
                            date_end: "2024-02-01",
                            partner_id: 3,
                        },
                    ],
                    methods: {
                        check_access_rights() {
                            return Promise.resolve(true);
                        },
                    },
                },
            },
        };
        setupViewRegistries();
        target = getFixture();
    });

    QUnit.module("TimelineView - View");

    QUnit.test("Test basic timeline view", async (assert) => {
        await makeView({
            type: "timeline",
            resModel: "order",
            serverData,
            arch: '<timeline date_start="date_start" date_stop="date_stop" default_group_by="partner_id"/>',
        });
        assert.containsOnce(target, ".oe_timeline_view");
    });

    QUnit.test("click today slot", async (assert) => {
        await makeView({
            type: "timeline",
            resModel: "order",
            serverData,
            arch: '<timeline date_start="date_start" date_stop="date_stop" default_group_by="partner_id"/>',
        });
        const $today = target.querySelector(".oe_timeline_button_today");
        const $day = target.querySelector(".oe_timeline_button_scale_day");
        const $week = target.querySelector(".oe_timeline_button_scale_week");
        const $month = target.querySelector(".oe_timeline_button_scale_month");
        const $year = target.querySelector(".oe_timeline_button_scale_year");
        await click($today);
        assert.hasClass(
            $today,
            "btn-primary",
            "today should have classnames btn-primary"
        );
        assert.doesNotHaveClass(
            $day,
            "btn-primary",
            "day should no have classnames btn-primary"
        );
        assert.doesNotHaveClass(
            $week,
            "btn-primary",
            "week should no have classnames btn-primary"
        );
        assert.doesNotHaveClass(
            $month,
            "btn-primary",
            "month should no have classnames btn-primary"
        );
        assert.doesNotHaveClass(
            $year,
            "btn-primary",
            "year should no have classnames btn-primary"
        );
    });

    QUnit.test("click month slot", async (assert) => {
        await makeView({
            type: "timeline",
            resModel: "order",
            serverData,
            arch: '<timeline date_start="date_start" date_stop="date_stop" default_group_by="partner_id"/>',
        });
        const $today = target.querySelector(".oe_timeline_button_today");
        const $day = target.querySelector(".oe_timeline_button_scale_day");
        const $week = target.querySelector(".oe_timeline_button_scale_week");
        const $month = target.querySelector(".oe_timeline_button_scale_month");
        const $year = target.querySelector(".oe_timeline_button_scale_year");
        await click($month);
        assert.hasClass(
            $month,
            "btn-primary",
            "month should have classnames btn-primary"
        );
        assert.doesNotHaveClass(
            $today,
            "btn-primary",
            "today should no have classnames btn-primary"
        );
        assert.doesNotHaveClass(
            $day,
            "btn-primary",
            "day should no have classnames btn-primary"
        );
        assert.doesNotHaveClass(
            $week,
            "btn-primary",
            "week should no have classnames btn-primary"
        );
        assert.doesNotHaveClass(
            $year,
            "btn-primary",
            "year should no have classnames btn-primary"
        );
    });

    QUnit.test("Check button delete", async (assert) => {
        await makeView({
            type: "timeline",
            resModel: "order",
            serverData,
            arch: '<timeline date_start="date_start" date_stop="date_stop" default_group_by="partner_id"/>',
        });
        const $elements = [...target.querySelectorAll(".vis-item-content")];
        const $item_contents = $elements.filter((el) =>
            el.textContent.includes("Record 2")
        );
        assert.strictEqual($item_contents.length, 1, "items should be 1");
        const $item_content = $item_contents[0];
        await click($item_content);
        assert.containsOnce($item_content.parentElement, ".vis-delete");
    });

    QUnit.test("Check button delete disabled", async (assert) => {
        await makeView({
            type: "timeline",
            resModel: "order",
            serverData,
            arch: '<timeline date_start="date_start" date_stop="date_stop" default_group_by="partner_id" delete="0"/>',
        });
        const $elements = [...target.querySelectorAll(".vis-item-content")];
        const $item_contents = $elements.filter((el) =>
            el.textContent.includes("Record 2")
        );
        assert.strictEqual($item_contents.length, 1, "items should be 1");
        const $item_content = $item_contents[0];
        await click($item_content);
        assert.containsNone($item_content.parentElement, ".vis-delete");
    });

    const testAxisLanguage = async (assert, userLocale, visLocale, expected) => {
        await withLocales(userLocale, visLocale, async () => {
            await makeView({
                type: "timeline",
                resModel: "order",
                serverData,
                arch: '<timeline date_start="date_start" date_stop="date_stop" default_group_by="partner_id" mode="month"/>',
            });
            const labels = [
                ...target.querySelectorAll(".vis-text.vis-major:not(.vis-measure)"),
            ].map((el) => el.textContent);
            assert.ok(labels.length, "major labels are drawn");
            assert.deepEqual(
                labels.filter((label) => !expected.test(label)),
                [],
                "all major labels are in the user language"
            );
            assert.strictEqual(
                vis.moment.locale(),
                visLocale,
                "the global vis locale is untouched"
            );
        });
    };

    QUnit.test("Date axis in English with a Russian browser", async (assert) => {
        await testAxisLanguage(
            assert,
            "en-US",
            "ru",
            /^(January|February|March|April|May|June|July|August|September|October|November|December) \d{4}$/
        );
    });

    QUnit.test("Date axis in Czech with an English browser", async (assert) => {
        await testAxisLanguage(
            assert,
            "cs-CZ",
            "en",
            /^(leden|únor|březen|duben|květen|červen|červenec|srpen|září|říjen|listopad|prosinec) \d{4}$/
        );
    });

    QUnit.test("Date axis Czech labels", async (assert) => {
        await withLocales("cs-CZ", "en", () => {
            const {minorLabels, majorLabels} = getAxisFormat("cs-CZ");
            // Monday
            const date = vis.moment(new Date(2024, 0, 1, 13, 5));
            assert.strictEqual(minorLabels(date, "weekday"), "po 1");
            assert.strictEqual(minorLabels(date, "month"), "led");
            assert.strictEqual(minorLabels(date, "hour"), "13:05");
            assert.strictEqual(majorLabels(date, "hour"), "po 1 ledna");
            assert.strictEqual(majorLabels(date, "second"), "1 ledna 13:05");
            assert.strictEqual(majorLabels(date, "day"), "leden 2024");
            assert.strictEqual(majorLabels(date, "month"), "2024");
            assert.strictEqual(majorLabels(date, "year"), "");
            const shifted = vis.moment.parseZone("2024-01-01T23:30:00-11:00");
            assert.strictEqual(minorLabels(shifted, "weekday"), "po 1");
            assert.strictEqual(minorLabels(shifted, "hour"), "23:30");
            const previousCentury = vis.moment.parseZone("0099-01-01T12:00:00+00:00");
            assert.strictEqual(minorLabels(previousCentury, "weekday"), "čt 1");
        });
    });

    QUnit.test("Date axis preserves Japanese month suffix", async (assert) => {
        await withLocales("ja-JP", "en", () => {
            const date = vis.moment(new Date(2024, 0, 1, 13, 5));
            const format = getAxisFormat(Settings.defaultLocale);
            assert.strictEqual(format.minorLabels(date, "month"), "1月");
            assert.strictEqual(format.majorLabels(date, "second"), "1 1月 13:05");
        });
    });

    QUnit.test("Date axis handles a nonstandard Odoo language code", async (assert) => {
        await withLocales("invalid_locale", "en", () => {
            const date = vis.moment(new Date(2024, 0, 1, 13, 5));
            assert.strictEqual(
                getAxisFormat(Settings.defaultLocale).majorLabels(date, "day"),
                getAxisFormat(undefined).majorLabels(date, "day"),
                "the browser language is used"
            );
        });
    });

    QUnit.test("Date axis keeps the vis label formats", async (assert) => {
        await withLocales("en-US", "en", () => {
            const {minorLabels, majorLabels} = getAxisFormat("en-US");
            const scales = Object.keys(vis.timeline.TimeStep.FORMAT.minorLabels);
            const dates = [
                // First day of a month and of a week (Sunday)
                new Date(2024, 8, 1),
                // First day of a month, but not of a week
                new Date(2024, 9, 1),
                new Date(2024, 4, 15, 13, 5, 7, 89),
            ];
            for (const date of dates) {
                const step = new vis.timeline.TimeStep(date, date);
                for (const scale of scales) {
                    step.setScale({scale, step: 1});
                    assert.deepEqual(
                        [
                            minorLabels(vis.moment(date), scale),
                            majorLabels(vis.moment(date), scale),
                        ],
                        [step.getLabelMinor(date), step.getLabelMajor(date)],
                        `${scale} labels of ${date.toISOString()}`
                    );
                }
            }
            const firstOfMonth = vis.moment(dates[1]);
            assert.strictEqual(minorLabels(firstOfMonth, "week"), "");
            assert.strictEqual(minorLabels(vis.moment(dates[0]), "week"), "36");
        });
    });
});
