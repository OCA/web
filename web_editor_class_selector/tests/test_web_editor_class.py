from psycopg2 import IntegrityError

from odoo.exceptions import AccessError
from odoo.tests import HttpCase, TransactionCase, new_test_user, tagged
from odoo.tools import mute_logger


@tagged("post_install", "-at_install")
class TestWebEditorClass(TransactionCase):
    _test_user_groups = None

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.WebEditorClass = cls.env["web.editor.class"]
        cls.internal_user = new_test_user(cls.env, login="web_editor_class_internal")
        cls.portal_user = new_test_user(
            cls.env,
            login="web_editor_class_portal",
            groups="base.group_portal",
        )

    def test_create_and_fields(self):
        record = self.WebEditorClass.create(
            {
                "name": "Highlight",
                "class_name": "o_test_highlight",
                "sequence": 5,
            }
        )
        self.assertEqual(record.name, "Highlight")
        self.assertEqual(record.class_name, "o_test_highlight")
        self.assertEqual(record.sequence, 5)
        self.assertTrue(record.active)

    def test_write_and_unlink(self):
        record = self.WebEditorClass.create(
            {"name": "Label", "class_name": "o_test_label"}
        )
        record.write({"name": "Updated", "active": False})
        self.assertEqual(record.name, "Updated")
        self.assertFalse(record.active)
        record.unlink()
        self.assertFalse(record.exists())

    def test_class_name_unique(self):
        self.WebEditorClass.create({"name": "A", "class_name": "o_test_unique"})
        with self.assertRaises(IntegrityError), mute_logger("odoo.sql_db"):
            self.WebEditorClass.create({"name": "B", "class_name": "o_test_unique"})

    def test_portal_user_has_no_access(self):
        editor_class = self.WebEditorClass.with_user(self.portal_user)
        with self.assertRaises(AccessError):
            editor_class.search([])
        with self.assertRaises(AccessError):
            editor_class.create({"name": "Denied", "class_name": "o_denied"})

    def test_internal_user_has_crud(self):
        # The access rule is on group_no_one, which every internal user has.
        editor_class = self.WebEditorClass.with_user(self.internal_user)
        record = editor_class.create({"name": "Allowed", "class_name": "o_allowed"})
        record.write({"name": "Allowed 2"})
        found = editor_class.search([("id", "=", record.id)])
        self.assertEqual(found, record)
        record.unlink()
        self.assertFalse(record.exists())


@tagged("post_install", "-at_install")
class TestWebEditorClassHttp(HttpCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.env["web.editor.class"].create(
            {
                "name": "Tour style",
                "class_name": "tour_test_class",
            }
        )
        cls.partner = cls.env["res.partner"].create(
            {
                "name": "HTML field tour partner",
                "comment": "<p>Tour text</p>",
            }
        )
        cls.form_view = cls.env["ir.ui.view"].create(
            {
                "name": "res.partner.comment.tour",
                "model": "res.partner",
                "type": "form",
                "arch": """
                    <form>
                        <sheet>
                            <field name="comment" widget="html"/>
                        </sheet>
                    </form>
                """,
            }
        )
        cls.action = cls.env["ir.actions.act_window"].create(
            {
                "name": "Web Editor Class Tour",
                "res_model": "res.partner",
                "view_mode": "form",
                "view_id": cls.form_view.id,
                "target": "current",
            }
        )

    def test_css_selector_tour(self):
        self.start_tour(
            f"/odoo/action-{self.action.id}/{self.partner.id}",
            "web_editor_class_selector_tour",
            login="admin",
        )
