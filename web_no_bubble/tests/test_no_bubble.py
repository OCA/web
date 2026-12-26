# License LGPL-3.0 or later (https://www.gnu.org/licenses/lgpl).
from odoo.tests import HttpCase, tagged

# Adds a tour bubble to the backend page and checks it is hidden by this module.
# A second element without the bubble class must stay visible, so the check
# cannot pass just because everything is hidden.
CHECK = r"""
(function () {
    const t0 = Date.now();
    (function poll() {
        if (!document.querySelector(".o_navbar")) {
            if (Date.now() - t0 > 60000) {
                console.error("web client did not load");
            } else {
                setTimeout(poll, 500);
            }
            return;
        }
        const bubble = document.createElement("div");
        bubble.className = "o_tour_pointer";
        bubble.textContent = "bubble";
        const other = document.createElement("div");
        other.className = "o_other_box";
        other.textContent = "other";
        document.body.append(bubble, other);
        const bubbleDisplay = getComputedStyle(bubble).display;
        const otherDisplay = getComputedStyle(other).display;
        if (bubbleDisplay === "none" && otherDisplay !== "none") {
            console.log("test successful");
        } else {
            console.error(
                "bubble display=" + bubbleDisplay + " other display=" + otherDisplay
            );
        }
    })();
})();
"""


@tagged("post_install", "-at_install")
class TestNoBubble(HttpCase):
    def test_tour_bubble_is_hidden(self):
        self.browser_js("/odoo", CHECK, login="admin", timeout=120)
