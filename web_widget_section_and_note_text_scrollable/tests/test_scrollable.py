# License LGPL-3.0 or later (https://www.gnu.org/licenses/lgpl).
from odoo.tests import HttpCase, tagged

# Opens a draft invoice with one line that has a very long description and one with
# a short description. The long one must be capped at 10em and scroll, the short one
# must not scroll. After a click on the long line, the textarea must be capped too.
CHECK = r"""
(function () {
    const t0 = Date.now();
    const fail = (msg) => console.error(msg);
    function limit(el) {
        return 10 * parseFloat(getComputedStyle(el).fontSize);
    }
    (function poll() {
        const widgets = document.querySelectorAll(
            ".o_section_and_note_list_view .o_data_row .o_field_account_label_text"
        );
        if (widgets.length < 2) {
            if (Date.now() - t0 > 60000) {
                return fail("description cells not found: " + widgets.length);
            }
            return setTimeout(poll, 500);
        }
        const long = [...widgets].find((w) => w.innerText.includes("long description"));
        const short = [...widgets].find((w) =>
            w.innerText.includes("short description")
        );
        if (!long || !short) {
            return fail("rows not found");
        }
        if (getComputedStyle(long).overflowY !== "auto") {
            return fail(
                "long description is not scrollable: overflow-y=" +
                    getComputedStyle(long).overflowY
            );
        }
        if (
            long.clientHeight > limit(long) + 1 ||
            long.scrollHeight <= long.clientHeight
        ) {
            return fail(
                "long description not capped: client=" + long.clientHeight +
                    " scroll=" + long.scrollHeight + " limit=" + limit(long)
            );
        }
        if (short.scrollHeight > short.clientHeight + 1) {
            return fail("short description must not scroll");
        }
        long.click();
        (function waitTextarea() {
            const area = document.querySelector(
                ".o_section_and_note_list_view .o_data_row textarea"
            );
            if (!area) {
                if (Date.now() - t0 > 60000) {
                    return fail("textarea did not open");
                }
                return setTimeout(waitTextarea, 300);
            }
            setTimeout(() => {
                if (
                    area.clientHeight > limit(area) + 1 ||
                    area.scrollHeight <= area.clientHeight
                ) {
                    return fail(
                        "textarea not capped: client=" + area.clientHeight +
                            " scroll=" + area.scrollHeight + " limit=" + limit(area)
                    );
                }
                console.log("test successful");
            }, 500);
        })();
    })();
})();
"""


@tagged("post_install", "-at_install")
class TestSectionAndNoteTextScrollable(HttpCase):
    browser_size = "1920,1080"

    def test_long_description_scrolls(self):
        account = self.env["account.account"].create(
            {"code": "400999", "name": "Test income", "account_type": "income"}
        )
        journal = self.env["account.journal"].create(
            {"name": "Test sales", "type": "sale", "code": "TSAL"}
        )
        long_text = "long description\n" + "more text on a new line\n" * 40
        move = self.env["account.move"].create(
            {
                "move_type": "out_invoice",
                "journal_id": journal.id,
                "partner_id": self.env.ref("base.partner_admin").id,
                "invoice_line_ids": [
                    (
                        0,
                        0,
                        {"name": long_text, "account_id": account.id, "price_unit": 1},
                    ),
                    (
                        0,
                        0,
                        {
                            "name": "short description",
                            "account_id": account.id,
                            "price_unit": 1,
                        },
                    ),
                ],
            }
        )
        url = "/odoo/action-account.action_move_out_invoice_type/%d" % move.id
        self.browser_js(url, CHECK, login="admin", timeout=120)
