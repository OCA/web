import {animationFrame, runAllTimers} from "@odoo/hoot-mock";
import {click, hover} from "@odoo/hoot-dom";
import {
    defineModels,
    fields,
    mockService,
    models,
    mountView,
    onRpc,
    patchWithCleanup,
    serverState,
    toggleActionMenu,
    toggleMenuItem,
} from "@web/../tests/web_test_helpers";
import {describe, expect, test} from "@odoo/hoot";
import {session} from "@web/session";

describe.current.tags("desktop");

class Partner extends models.Model {
    _name = "partner";

    name = fields.Char();
    // The server adds field_tooltip to the fields that have a tooltip.
    email = fields.Char({
        help: "Field help",
        field_tooltip: {id: 1, tooltip_text: "Email tooltip"},
    });
    phone = fields.Char({
        field_tooltip: {id: 2, tooltip_text: "Phone tooltip"},
    });

    _records = [{id: 1, name: "Partner"}];
}

class IrModelFieldsTooltip extends models.Model {
    _name = "ir.model.fields.tooltip";

    tooltip_text = fields.Text();

    _records = [
        {id: 1, tooltip_text: "Email tooltip"},
        {id: 2, tooltip_text: "Phone tooltip"},
    ];
    _views = {
        form: `<form><field name="tooltip_text"/></form>`,
    };
}

defineModels([Partner, IrModelFieldsTooltip]);

const arch = `
    <form>
        <group>
            <field name="name"/>
            <field name="email"/>
            <field name="phone"/>
        </group>
    </form>
`;

async function mountPartnerForm(params = {}) {
    await mountView({resModel: "partner", type: "form", arch, resId: 1, ...params});
}

async function hoverLabel(fieldName) {
    await hover(`.o_form_label[for=${fieldName}_0] sup`);
    await runAllTimers();
    await animationFrame();
}

test("the label help shows the field tooltip", async () => {
    await mountPartnerForm();
    expect(".o_form_label[for=name_0] sup").toHaveCount(0);

    await hoverLabel("email");
    expect(".o-tooltip .o-tooltip--help").toHaveText("Field help\nEmail tooltip");

    await hoverLabel("phone");
    expect(".o-tooltip .o-tooltip--help").toHaveText("Phone tooltip");
});

test("the label help shows the field tooltip in debug mode", async () => {
    serverState.debug = "1";
    await mountPartnerForm();

    await hoverLabel("email");
    expect(".o-tooltip .o-tooltip--help").toHaveText("Field help\nEmail tooltip");

    await hoverLabel("phone");
    expect(".o-tooltip .o-tooltip--help").toHaveText("Phone tooltip");
});

test("the helper shows the icon on fields without help", async () => {
    patchWithCleanup(session, {tooltip_show_add_helper: true});
    await mountPartnerForm();
    expect(".o_form_label[for=name_0] sup").toHaveCount(1);
});

test("other users cannot edit the tooltip from the label", async () => {
    await mountPartnerForm();
    await click(".o_form_label[for=email_0] sup");
    await animationFrame();
    expect(".modal").toHaveCount(0);
});

test("a tooltip manager edits the tooltip from the label", async () => {
    patchWithCleanup(session, {can_manage_tooltips: true});
    await mountPartnerForm();
    await click(".o_form_label[for=email_0] sup");
    await animationFrame();
    expect(".modal .o_field_widget[name=tooltip_text] textarea").toHaveValue(
        "Email tooltip"
    );
});

test("a tooltip manager adds a tooltip from the helper", async () => {
    patchWithCleanup(session, {
        can_manage_tooltips: true,
        tooltip_show_add_helper: true,
    });
    onRpc("ir.model.fields.tooltip", "onchange", ({kwargs}) => {
        expect.step(
            `${kwargs.context.default_model}.${kwargs.context.default_field_name}`
        );
    });
    await mountPartnerForm();
    await click(".o_form_label[for=name_0] sup");
    await animationFrame();
    expect(".modal .o_field_widget[name=tooltip_text] textarea").toHaveValue("");
    expect.verifySteps(["partner.name"]);
});

test("a tooltip manager gets the Manage tooltips action", async () => {
    patchWithCleanup(session, {can_manage_tooltips: true});
    mockService("action", {
        doAction(action, options) {
            expect.step(`${action} ${JSON.stringify(options.additionalContext)}`);
        },
    });
    await mountPartnerForm({actionMenus: {}});
    await toggleActionMenu();
    await toggleMenuItem("Manage tooltips");
    expect.verifySteps([
        'web_field_tooltip.ir_model_fields_tooltip_act_window {"search_default_model":"partner","default_model":"partner"}',
    ]);
});

test("other users do not get the Manage tooltips action", async () => {
    await mountPartnerForm({actionMenus: {}});
    await toggleActionMenu();
    expect(".o-dropdown--menu span:contains(Manage tooltips)").toHaveCount(0);
});
