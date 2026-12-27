/* Copyright 2026 Niccolò Ciavarella
 * License LGPL-3.0 or later (http://www.gnu.org/licenses/lgpl). */

import {ListRenderer} from "@web/views/list/list_renderer";
import {patch} from "@web/core/utils/patch";

patch(ListRenderer.prototype, {
    // The sticky footer needs a cell for each column to have a full background
    getAggregateColumns(group) {
        if (group) {
            return super.getAggregateColumns(group);
        }
        const firstIndex = this.getFirstAggregateIndex();
        const columns = firstIndex > -1 ? this.columns.slice(firstIndex) : [];
        const hasActionsCell =
            this.displayOptionalFields || this.activeActions.onDelete;
        if (this.hasActionsColumn && !hasActionsCell) {
            columns.push({id: "footer_actions", type: "footer_actions"});
        }
        return columns;
    },
});
