import {SearchModel} from "@web/search/search_model";
import {patch} from "@web/core/utils/patch";

patch(SearchModel.prototype, {
    addAutoCompletionValues(searchItemId, autocompleteValue) {
        const nextValue = {...autocompleteValue};
        if (
            typeof nextValue.value === "string" &&
            nextValue.value.length >= 2 &&
            nextValue.value.startsWith('"') &&
            nextValue.value.endsWith('"')
        ) {
            nextValue.value = nextValue.value.slice(1, -1);
            if (
                typeof nextValue.label === "string" &&
                nextValue.label.startsWith('"')
            ) {
                nextValue.label = nextValue.label.slice(1, -1);
            }
            nextValue.operator = "=";
            nextValue.enforceEqual = true;
        }

        if (this._searchWithAndShift || nextValue.isShiftKey) {
            nextValue.isShiftKey = true;
            nextValue.customGroupId = this.nextGroupId++;
        }

        return super.addAutoCompletionValues(searchItemId, nextValue);
    },

    _getGroups() {
        const hasShiftElements = this.query.some(
            (q) => q.autocompleteValue?.customGroupId !== undefined
        );
        if (!hasShiftElements) {
            return super._getGroups(...arguments);
        }

        const savedQuery = this.query;
        try {
            this.query = savedQuery.filter(
                (q) => q.autocompleteValue?.customGroupId === undefined
            );
            const groups = super._getGroups(...arguments);

            for (const shiftElem of savedQuery.filter(
                (q) => q.autocompleteValue?.customGroupId !== undefined
            )) {
                this.query = [shiftElem];
                const [singleGroup] = super._getGroups(...arguments);
                if (singleGroup) {
                    groups.push({
                        ...singleGroup,
                        id: shiftElem.autocompleteValue.customGroupId,
                    });
                }
            }
            return groups;
        } finally {
            this.query = savedQuery;
        }
    },

    deactivateGroup(groupId) {
        this.query = this.query.filter(
            (queryElem) => queryElem.autocompleteValue?.customGroupId !== groupId
        );
        return super.deactivateGroup(...arguments);
    },
});
