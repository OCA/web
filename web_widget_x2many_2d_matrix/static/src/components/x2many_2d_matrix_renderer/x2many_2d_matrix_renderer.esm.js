import {Component, t, useProps} from "@odoo/owl";
import {evaluateBooleanExpr, evaluateExpr} from "@web/core/py_js/py";
import {Domain} from "@web/core/domain";
import {Record} from "@web/model/relational_model/record";
import {getFieldContext} from "@web/model/relational_model/utils";
import {onWillRender} from "@web/owl2/utils";

export class X2Many2DMatrixRenderer extends Component {
    props = useProps({
        list: t.object(),
        list_view: t.object(),
        matrixFields: t.object(),
        readonly: t.boolean().optional(),
        domain: t.or([t.array(), t.function()]).optional(),
        showRowTotals: t.boolean().optional(),
        showColumnTotals: t.boolean().optional(),
        isXClickable: t.boolean().optional(),
        isYClickable: t.boolean().optional(),
    });

    setup() {
        onWillRender(() => {
            const records = this.list.records;
            this.columns = this._getColumns(records);
            this.rows = this._getRows(records);
            this.matrix = this._getMatrix(records);
        });
    }

    _getColumns(records = this.list.records) {
        const columns = [];
        records.forEach((record) => {
            const column = {
                value: record.data[this.matrixFields.x],
                text: record.data[this.matrixFields.x],
                rawValue: record.data[this.matrixFields.x],
            };
            if (record.fields[this.matrixFields.x].type === "many2one") {
                column.text = column.value.display_name;
                column.value = column.value.id;
            }
            if (columns.findIndex((c) => c.value === column.value) !== -1) return;
            columns.push(column);
        });
        return columns;
    }

    _getRows(records = this.list.records) {
        const rows = [];
        records.forEach((record) => {
            const row = {
                value: record.data[this.matrixFields.y],
                text: record.data[this.matrixFields.y],
                rawValue: record.data[this.matrixFields.y],
            };
            if (record.fields[this.matrixFields.y].type === "many2one") {
                row.text = row.value.display_name;
                row.value = row.value.id;
            }
            if (rows.findIndex((r) => r.value === row.value) !== -1) return;
            rows.push(row);
        });
        return rows;
    }

    _getPointOfRecord(record) {
        let xValue = record.data[this.matrixFields.x];
        if (record.fields[this.matrixFields.x].type === "many2one") {
            xValue = xValue.id;
        }
        let yValue = record.data[this.matrixFields.y];
        if (record.fields[this.matrixFields.y].type === "many2one") {
            yValue = yValue.id;
        }

        const x = this.columns.findIndex((c) => c.value === xValue);
        const y = this.rows.findIndex((r) => r.value === yValue);
        return {x, y};
    }

    _getMatrix(records = this.list.records) {
        const matrix = this.rows.map(() =>
            new Array(this.columns.length).fill(null).map(() => {
                return {value: 0, records: []};
            })
        );
        records.forEach((record) => {
            const value = record.data[this.matrixFields.value];
            const {x, y} = this._getPointOfRecord(record);
            matrix[y][x].value += value;
            matrix[y][x].records.push(record);
        });
        return matrix;
    }

    get list() {
        return this.props.list;
    }

    get matrixFields() {
        return this.props.matrixFields;
    }

    get valueFieldComponent() {
        return this.props.list_view.fieldNodes[this.matrixFields.value + "_0"].field
            .component;
    }

    get xFieldComponent() {
        return this.props.list_view.fieldNodes[this.matrixFields.x + "_0"].field
            .component;
    }

    get yFieldComponent() {
        return this.props.list_view.fieldNodes[this.matrixFields.y + "_0"].field
            .component;
    }

    _getFieldClass(fieldName) {
        const fieldInfo = this.props.list_view.fieldNodes[`${fieldName}_0`];
        const fieldClass = fieldInfo.attrs && fieldInfo.attrs.class;
        return {
            [`o_field_${this.list.fields[fieldName].type}`]: true,
            ...(fieldClass ? {[fieldClass]: true} : {}),
        };
    }

    _aggregateRow(row) {
        const y = this.rows.findIndex((r) => r.value === row);
        const total = this.matrix[y].map((r) => r.value).reduce((aggr, x) => aggr + x);
        return total;
    }

    _aggregateColumn(column) {
        const x = this.columns.findIndex((c) => c.value === column);
        const total = this.matrix
            .map((r) => r[x])
            .map((r) => r.value)
            .reduce((aggr, y) => aggr + y);
        return total;
    }

    _aggregateAll() {
        const total = this.matrix
            .map((r) => r.map((x) => x.value).reduce((aggr, x) => aggr + x))
            .reduce((aggr, y) => aggr + y);
        return total;
    }

    _canAggregate() {
        return ["integer", "float", "monetary"].includes(
            this.list.fields[this.matrixFields.value].type
        );
    }

    _getValueFieldProps(column, row) {
        const x = this.columns.findIndex((c) => c.value === column);
        const y = this.rows.findIndex((r) => r.value === row);
        const record = this.matrix[y][x].records[0];

        if (!record) {
            return null;
        }
        return this._getMatrixFieldProps(record, "value");
    }

    _getAxisFieldProps(value, axis) {
        const fieldName = this.matrixFields[axis];
        const record = new Record(this.list.model, this.list._config, {
            [fieldName]: value,
        });
        const props = this._getMatrixFieldProps(record, axis);
        if (this.list.fields[fieldName].type === "many2one") {
            props.canOpen =
                axis === "x" ? this.props.isXClickable : this.props.isYClickable;
        }
        props.readonly = true;
        return props;
    }

    _getAggregateProps(value) {
        const record = new Record(this.list.model, this.list._config, {
            [this.matrixFields.value]: value,
        });
        const props = this._getMatrixFieldProps(record, "value");
        props.readonly = true;
        return props;
    }

    _getMatrixFieldProps(record, fieldName) {
        const fieldInfo =
            this.props.list_view.fieldNodes[this.matrixFields[fieldName] + "_0"];
        const dynamicInfo = {
            get context() {
                return getFieldContext(record, fieldInfo.name, fieldInfo.context);
            },
            domain() {
                const evalContext = record.evalContext;
                if (fieldInfo.domain) {
                    return new Domain(
                        evaluateExpr(fieldInfo.domain, evalContext)
                    ).toList();
                }
            },
            required: evaluateBooleanExpr(
                fieldInfo.required,
                record.evalContextWithVirtualIds
            ),
            readonly:
                this.props.readonly ||
                evaluateBooleanExpr(
                    fieldInfo.readonly,
                    record.evalContextWithVirtualIds
                ),
        };
        const result = {
            readonly: dynamicInfo.readonly,
            record: record,
            name: this.matrixFields[fieldName],
            ...(fieldInfo.field.extractProps || (() => ({}))).apply(fieldInfo.field, [
                fieldInfo,
                dynamicInfo,
            ]),
        };
        return result;
    }
}

X2Many2DMatrixRenderer.template = "web_widget_x2many_2d_matrix.X2Many2DMatrixRenderer";
