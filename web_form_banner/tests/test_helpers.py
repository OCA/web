# Copyright 2026 Dhiren Narola
# License AGPL-3.0 or later (https://www.gnu.org/licenses/agpl).

from types import SimpleNamespace

from odoo.exceptions import ValidationError
from odoo.tests.common import TransactionCase, tagged

from odoo.addons.web_form_banner.models.web_form_banner_rule import (
    _extract_m2o_id,
    _m2m_items,
    _sanitize_field,
    _to_int_id,
)


@tagged("post_install", "-at_install")
class TestWebFormBannerHelpers(TransactionCase):
    """Small checks for the helpers that clean form values and build banners."""

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.Rule = cls.env["web.form.banner.rule"]
        cls.rule = cls.Rule.create(
            {
                "name": "Helper test rule",
                "model_id": cls.env["ir.model"]._get("res.partner").id,
                "message": "Hello ${name}\n<b>",
            }
        )

    def test_extract_m2o_id(self):
        self.assertEqual(_extract_m2o_id(5), 5)
        self.assertEqual(_extract_m2o_id([7, "Name"]), 7)
        self.assertEqual(_extract_m2o_id({"res_id": 3}), 3)
        self.assertEqual(_extract_m2o_id({"id": 4}), 4)
        self.assertFalse(_extract_m2o_id({"id": "x"}))
        self.assertFalse(_extract_m2o_id(None))

    def test_m2m_items(self):
        self.assertEqual(_m2m_items([1, 2]), [1, 2])
        self.assertEqual(_m2m_items({"resIds": [1]}), [1])
        self.assertEqual(_m2m_items({"data": [{"id": 2}]}), [{"id": 2}])
        self.assertIsNone(_m2m_items({}))
        self.assertIsNone(_m2m_items("text"))

    def test_to_int_id(self):
        self.assertEqual(_to_int_id(1), 1)
        self.assertEqual(_to_int_id("12"), 12)
        self.assertEqual(_to_int_id({"res_id": 3}), 3)
        self.assertEqual(_to_int_id({"id": 4}), 4)
        self.assertIsNone(_to_int_id({}))
        self.assertIsNone(_to_int_id("abc"))

    def test_sanitize_field(self):
        m2o = SimpleNamespace(type="many2one")
        m2m = SimpleNamespace(type="many2many")
        self.assertIsNone(_sanitize_field(None, 1))
        self.assertEqual(_sanitize_field(m2o, [9, "x"]), 9)
        self.assertEqual(_sanitize_field(m2m, ["1", {"id": 2}, "x"]), [(6, 0, [1, 2])])
        self.assertIsNone(_sanitize_field(m2m, "bad"))
        self.assertEqual(_sanitize_field(SimpleNamespace(type="char"), "a"), "a")
        self.assertIsNone(_sanitize_field(SimpleNamespace(type="one2many"), []))

    def test_invalid_xpath(self):
        with self.assertRaises(ValidationError):
            self.rule.target_xpath = "//sheet["

    def test_build_form_url(self):
        self.assertEqual(self.Rule._build_form_url(self.Rule), "")
        url = self.Rule._build_form_url(self.rule)
        self.assertIn(f"id={self.rule.id}&model=web.form.banner.rule", url)

    def test_run_rule_code(self):
        self.assertEqual(self.Rule._run_rule_code(self.rule, {}), {})
        self.rule.message_value_code = "result = {'visible': False}"
        self.assertEqual(
            self.Rule._run_rule_code(self.rule, {}),
            {"visible": False},
        )
        self.rule.message_value_code = "[1, 2]"
        self.assertEqual(self.Rule._run_rule_code(self.rule, {}), {})

    def test_render_html(self):
        self.assertEqual(self.Rule._render_html(self.rule, {}, "<p>x</p>"), "<p>x</p>")
        html = self.Rule._render_html(self.rule, {"name": "Ann"}, None)
        self.assertEqual(html, "Hello Ann<br/>&lt;b&gt;")
        self.rule.message_is_html = True
        self.assertEqual(
            self.Rule._render_html(self.rule, {"name": "Ann"}, None),
            "Hello Ann\n<b>",
        )

    def test_compute_message_new_record(self):
        """A record that is not saved yet still gets a banner."""
        self.rule.message = "New ${name}"
        self.rule.message_value_code = "{'name': draft.name}"
        res = self.Rule.compute_message(
            self.rule.id, "res.partner", False, {"name": "Draft"}
        )
        self.assertEqual(res["html"], "New Draft")

    def test_get_view_skips(self):
        """Non-form views and missing targets are left unchanged."""
        Partner = self.env["res.partner"]
        arch = Partner.get_view(view_type="list")["arch"]
        self.assertNotIn("o_form_banner", arch)
        self.rule.target_xpath = "//field[@name='no_such_field']"
        arch = Partner.get_view(view_type="form")["arch"]
        self.assertNotIn(f'data-rule-id="{self.rule.id}"', arch)

    def test_get_view_inside_group(self):
        """A banner placed inside a group spans both columns."""
        self.rule.target_xpath = "//group//field[@name='vat']"
        arch = self.env["res.partner"].get_view(view_type="form")["arch"]
        self.assertIn(f'data-rule-id="{self.rule.id}"', arch)
        self.assertIn('colspan="2"', arch)
