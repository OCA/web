/* Copyright 2024 OpenStudio
 * License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl). */

import {SearchArchParser} from "@web/search/search_arch_parser";
import {_t} from "@web/core/l10n/translation";
import {localization} from "@web/core/l10n/localization";
import {patch} from "@web/core/utils/patch";

function dayExpression(fieldType, delta) {
    const day = `context_today() + relativedelta(${delta})`;
    if (fieldType === "date") {
        return `(${day}).strftime('%Y-%m-%d')`;
    }
    return `datetime.datetime.combine(${day}, datetime.time(0, 0, 0)).to_utc().strftime('%Y-%m-%d %H:%M:%S')`;
}

function rangeDomain(fieldName, fieldType, fromDelta, toDelta) {
    const fromDay = dayExpression(fieldType, fromDelta);
    const toDay = dayExpression(fieldType, toDelta);
    return `[('${fieldName}', '>=', ${fromDay}), ('${fieldName}', '<', ${toDay})]`;
}

export function getMoreDateOptions(fieldName, fieldType) {
    const weekday = (localization.weekStart || 1) - 1;
    const periods = [
        ["today", _t("Today"), "days=0", "days=1"],
        ["yesterday", _t("Yesterday"), "days=-1", "days=0"],
        [
            "this_week",
            _t("This week"),
            `weeks=-1, days=1, weekday=${weekday}`,
            `days=1, weekday=${weekday}`,
        ],
        [
            "last_week",
            _t("Last week"),
            `weeks=-2, days=1, weekday=${weekday}`,
            `weeks=-1, days=1, weekday=${weekday}`,
        ],
        ["last_7_days", _t("Last 7 days"), "days=-6", "days=1"],
        ["last_30_days", _t("Last 30 days"), "days=-29", "days=1"],
        ["last_365_days", _t("Last 365 days"), "days=-364", "days=1"],
    ];
    return periods.map(([name, description, fromDelta, toDelta]) => ({
        type: "dateOption",
        id: `custom_${name}`,
        description,
        domain: rangeDomain(fieldName, fieldType, fromDelta, toDelta),
    }));
}

patch(SearchArchParser.prototype, {
    visitFilter(node, visitChildren) {
        if (!node.hasAttribute("date")) {
            return super.visitFilter(...arguments);
        }
        return super.visitFilter(node, () => {
            visitChildren();
            const {customOptions} = this.optionsParams;
            if (!customOptions.length) {
                const fieldName = node.getAttribute("date");
                customOptions.push(
                    ...getMoreDateOptions(fieldName, this.fields[fieldName].type)
                );
            }
        });
    },
});
