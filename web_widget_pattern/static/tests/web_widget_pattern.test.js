import {
    clickSave,
    contains,
    defineModels,
    fields,
    models,
    mountView,
    onRpc,
} from "@web/../tests/web_test_helpers";
import {describe, expect, test} from "@odoo/hoot";

describe.current.tags("desktop");

class Main extends models.Model {
    char_field_without_pattern = fields.Char({
        string: "Char field 1",
    });
    char_field_with_pattern = fields.Char({
        string: "Char field 2",
        pattern: "[0-9]",
    });

    _records = [{id: 1}, {id: 2, char_field_with_pattern: "5"}];
}

const PATTERN_FORM_ARCH = `
    <form>
        <field name="char_field_with_pattern" />
    </form>`;

function stepSavedValues(fieldName) {
    onRpc("web_save", ({args}) => {
        expect.step(`saved: ${args[1][fieldName]}`);
    });
}

defineModels([Main]);

describe("WebWidgetPattern", () => {
    test("fields without pattern don't render any, those with do", async () => {
        await mountView({
            type: "form",
            resModel: "main",
            resId: 1,
            arch: `
        <form>
            <field name="char_field_without_pattern" />
            <field name="char_field_with_pattern" />
        </form>`,
        });
        expect("div[name='char_field_without_pattern'] input").not.toHaveAttribute(
            "pattern"
        );
        expect("div[name='char_field_with_pattern'] input").toHaveAttribute(
            "pattern",
            "[0-9]"
        );
    });
    test("server side pattern can be overridden in view", async () => {
        await mountView({
            type: "form",
            resModel: "main",
            resId: 1,
            arch: `
        <form>
            <field name="char_field_without_pattern" pattern="[a-z]" />
            <field name="char_field_with_pattern" pattern="[A-Z]" />
        </form>`,
        });
        expect("div[name='char_field_without_pattern'] input").toHaveAttribute(
            "pattern",
            "[a-z]"
        );
        expect("div[name='char_field_with_pattern'] input").toHaveAttribute(
            "pattern",
            "[A-Z]"
        );
    });
    test("a value that does not match the pattern is rejected", async () => {
        stepSavedValues("char_field_with_pattern");
        await mountView({
            type: "form",
            resModel: "main",
            resId: 1,
            arch: PATTERN_FORM_ARCH,
        });

        await contains("div[name='char_field_with_pattern'] input").edit("a");
        expect("div[name='char_field_with_pattern']").toHaveClass("o_field_invalid");
        expect(".o_form_button_save").not.toBeEnabled();
        expect.verifySteps([]);
    });
    test("the whole value must match the pattern, not just a part of it", async () => {
        stepSavedValues("char_field_with_pattern");
        await mountView({
            type: "form",
            resModel: "main",
            resId: 1,
            arch: PATTERN_FORM_ARCH,
        });

        await contains("div[name='char_field_with_pattern'] input").edit("a1");
        expect("div[name='char_field_with_pattern']").toHaveClass("o_field_invalid");
        expect(".o_form_button_save").not.toBeEnabled();

        await contains("div[name='char_field_with_pattern'] input").edit("12");
        expect("div[name='char_field_with_pattern']").toHaveClass("o_field_invalid");
        expect(".o_form_button_save").not.toBeEnabled();
        expect.verifySteps([]);
    });
    test("a value that matches the pattern is saved", async () => {
        stepSavedValues("char_field_with_pattern");
        await mountView({
            type: "form",
            resModel: "main",
            resId: 1,
            arch: PATTERN_FORM_ARCH,
        });

        await contains("div[name='char_field_with_pattern'] input").edit("7");
        await clickSave();
        expect("div[name='char_field_with_pattern']").not.toHaveClass(
            "o_field_invalid"
        );
        expect.verifySteps(["saved: 7"]);
    });
    test("an empty value is allowed", async () => {
        stepSavedValues("char_field_with_pattern");
        await mountView({
            type: "form",
            resModel: "main",
            resId: 2,
            arch: PATTERN_FORM_ARCH,
        });

        await contains("div[name='char_field_with_pattern'] input").edit("");
        await clickSave();
        expect("div[name='char_field_with_pattern']").not.toHaveClass(
            "o_field_invalid"
        );
        expect.verifySteps(["saved: false"]);
    });
    test("a pattern set in the view is used to validate the value", async () => {
        stepSavedValues("char_field_without_pattern");
        await mountView({
            type: "form",
            resModel: "main",
            resId: 1,
            arch: `
        <form>
            <field name="char_field_without_pattern" pattern="[a-z]+" />
        </form>`,
        });

        await contains("div[name='char_field_without_pattern'] input").edit("ABC");
        expect("div[name='char_field_without_pattern']").toHaveClass("o_field_invalid");
        expect(".o_form_button_save").not.toBeEnabled();

        await contains("div[name='char_field_without_pattern'] input").edit("abc");
        await clickSave();
        expect.verifySteps(["saved: abc"]);
    });
});
