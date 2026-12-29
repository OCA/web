// License LGPL-3.0 or later (https://www.gnu.org/licenses/lgpl).
import {expect, test} from "@odoo/hoot";
import {registry} from "@web/core/registry";
import {webNotificationService} from "@web_notify/js/services/notification_services.esm";

test("web notify filters can suppress scoped notifications", () => {
    const filters = registry.category("web_notify_filters");
    const notifications = [];
    let receive = null;
    webNotificationService.start(
        {},
        {
            bus_service: {
                subscribe(type, callback) {
                    expect(type).toBe("web_notify");
                    receive = callback;
                },
                start() {
                    expect(typeof receive).toBe("function");
                },
            },
            notification: {
                add(message) {
                    notifications.push(message);
                    return () => undefined;
                },
            },
            action: {},
        }
    );
    receive({type: "info", message: "before"});
    filters.add("test_filter", (payload) => !payload.params?.hidden);
    try {
        receive({type: "info", message: "hidden", params: {hidden: true}});
        receive({type: "info", message: "visible"});
        expect(notifications).toEqual(["before", "visible"]);
    } finally {
        filters.remove("test_filter");
    }
});
