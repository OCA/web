import {
    click,
    contains,
    defineMailModels,
    openFormView,
    start,
    startServer,
} from "@mail/../tests/mail_test_helpers";
import {defineModels, fields, models} from "@web/../tests/web_test_helpers";
import {describe, expect, test} from "@odoo/hoot";

describe.current.tags("desktop");

class GalleryRecord extends models.Model {
    _name = "gallery.record";

    name = fields.Char();
    attachment_ids = fields.Many2many({relation: "ir.attachment"});
}

defineMailModels();
defineModels([GalleryRecord]);

const FORM_ARCH = `
    <form>
        <field name="name"/>
        <field name="attachment_ids" widget="o2m_attachment_image_gallery"/>
    </form>`;

describe("O2mAttachmentImageGallery", () => {
    test("shows the first image and opens all images in the file viewer", async () => {
        const pyEnv = await startServer();
        const attachmentIds = pyEnv["ir.attachment"].create([
            {mimetype: "image/png", name: "red.png"},
            {mimetype: "image/png", name: "blue.png"},
        ]);
        const recordId = pyEnv["gallery.record"].create({
            name: "With images",
            attachment_ids: attachmentIds,
        });
        await start();
        await openFormView("gallery.record", recordId, {arch: FORM_ARCH});

        await contains(".o_image_gallery_widget img", {count: 1});

        await click(".o_image_gallery_widget .o_gallery_main");
        await contains(".o-FileViewer");
        await contains(".o-FileViewer-header", {text: "red.png"});
        await click(".o-FileViewer div[aria-label='Next']");
        await contains(".o-FileViewer-header", {text: "blue.png"});
        await click(".o-FileViewer div[aria-label='Next']");
        await contains(".o-FileViewer-header", {text: "red.png"});
    });

    test("shows no image when the record has no attachments", async () => {
        const pyEnv = await startServer();
        const recordId = pyEnv["gallery.record"].create({name: "Without images"});
        await start();
        await openFormView("gallery.record", recordId, {arch: FORM_ARCH});

        await contains(".o_image_gallery_widget");
        expect(".o_image_gallery_widget img").toHaveCount(0);
    });
});
