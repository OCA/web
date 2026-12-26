import {
    contains,
    defineModels,
    fields,
    models,
    mountView,
} from "@web/../tests/web_test_helpers";
import {expect, test} from "@odoo/hoot";
import {browser} from "@web/core/browser/browser";

class Partner extends models.Model {
    name = fields.Char();
    _records = [{id: 1, name: "Test Partner"}];
}

defineModels([Partner]);

/**
 * The module depends on `web` only, so the chatter of `mail` is not there:
 * a div with its classes stands in for it. `o-aside` is the class `mail` puts
 * on a chatter beside the form (screens of XXL size and above).
 */
const formArch = (chatterClass) => `
    <form>
        <sheet>
            <field name="name"/>
        </sheet>
        ${chatterClass ? `<div class="${chatterClass}">Chatter</div>` : ""}
    </form>
`;
const asideChatter = "o-mail-Form-chatter o-aside";

test("No button in a form view without chatter", async () => {
    await mountView({resModel: "partner", type: "form", arch: formArch(), resId: 1});
    expect(".o_web_toggle_chatter_btn").not.toBeVisible();
});

test("No button when the chatter is below the form", async () => {
    await mountView({
        resModel: "partner",
        type: "form",
        arch: formArch("o-mail-Form-chatter"),
        resId: 1,
    });
    expect(".o-mail-Form-chatter").toBeVisible();
    expect(".o_web_toggle_chatter_btn").not.toBeVisible();
});

test("Button in the control panel when the chatter is beside the form", async () => {
    await mountView({
        resModel: "partner",
        type: "form",
        arch: formArch(asideChatter),
        resId: 1,
    });
    expect(".o_control_panel_navigation .o_web_toggle_chatter_btn").toBeVisible();
    expect(".o_web_toggle_chatter_btn").not.toHaveClass("active");
    expect(".o_web_toggle_chatter_btn").toHaveAttribute("aria-pressed", "false");
    expect(".o_web_toggle_chatter_btn").toHaveAttribute("title", "Hide chatter");
    expect(".o_web_toggle_chatter_btn .oi").toHaveAttribute("data-icon", "close");
});

test("The button hides and shows the chatter", async () => {
    await mountView({
        resModel: "partner",
        type: "form",
        arch: formArch(asideChatter),
        resId: 1,
    });
    expect(".o-mail-Form-chatter").toBeVisible();

    await contains(".o_web_toggle_chatter_btn").click();
    expect(".o-mail-Form-chatter").not.toBeVisible();
    expect(".o_web_toggle_chatter_btn").toHaveClass("active");
    expect(".o_web_toggle_chatter_btn").toHaveAttribute("aria-pressed", "true");
    expect(".o_web_toggle_chatter_btn").toHaveAttribute("title", "Show chatter");
    expect(".o_web_toggle_chatter_btn .oi").toHaveAttribute("data-icon", "forum");
    expect(browser.localStorage.getItem("web_toggle_chatter.hidden")).toBe("true");

    await contains(".o_web_toggle_chatter_btn").click();
    expect(".o-mail-Form-chatter").toBeVisible();
    expect(".o_web_toggle_chatter_btn").not.toHaveClass("active");
    expect(browser.localStorage.getItem("web_toggle_chatter.hidden")).toBe("false");
});

test("The chatter stays hidden when a form view is opened again", async () => {
    browser.localStorage.setItem("web_toggle_chatter.hidden", "true");
    await mountView({
        resModel: "partner",
        type: "form",
        arch: formArch(asideChatter),
        resId: 1,
    });
    expect(".o-mail-Form-chatter").not.toBeVisible();
    expect(".o_web_toggle_chatter_btn").toBeVisible();
    expect(".o_web_toggle_chatter_btn").toHaveClass("active");
});
