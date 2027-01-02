# Copyright 2025 Quartile (https://www.quartile.co)
# License AGPL-3.0 or later (https://www.gnu.org/licenses/agpl).

from string import Template
from types import SimpleNamespace
from unittest.mock import patch

from lxml import etree

from odoo import Command
from odoo.exceptions import ValidationError
from odoo.tests.common import TransactionCase, tagged
from odoo.tools import mute_logger

from odoo.addons.base.models.ir_ui_view import Base


@tagged("post_install", "-at_install")
class TestFieldsViewGetPartnerBanner(TransactionCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.Partner = cls.env["res.partner"]
        cls.Rule = cls.env["web.form.banner.rule"]
        existing_rules = cls.Rule.search([])
        cls._disabled_rule_ids = existing_rules.ids
        if existing_rules:
            existing_rules.write({"active": False})
        partner_model_id = cls.env["ir.model"]._get("res.partner").id
        cls.rule_name = cls.Rule.create(
            {
                "name": "Partner name length notice",
                "model_id": partner_model_id,
                "message_value_code": """
name = (record.name or "").strip()
n = len(name)
if n > 20:
    result = {
        "visible": True,
        "severity": "danger",
        "html": "Name too long!",
    }
elif n > 10:
    result = {
        "visible": True,
        "severity": "warning",
        "html": "Name a bit long.",
    }
else:
    result = {"visible": False}
            """,
            }
        )
        cls.rule_email = cls.Rule.create(
            {
                "name": "Partner email missing notice (dynamic)",
                "model_id": partner_model_id,
                "message": "Email missing!",
                "message_value_code": "{'visible': not bool(draft.email)}",
                "active": False,  # disable to avoid interference in most tests
            }
        )
        cls.rule_tag = cls.Rule.create(
            {
                "name": "Partner tag missing notice (dynamic)",
                "model_id": partner_model_id,
                "message": "Missing tag!",
                "message_value_code": "{'visible': not bool(draft.category_id)}",
                "active": False,  # disable to avoid interference in most tests
            }
        )
        cls.partner_form_view = cls.env.ref("base.view_partner_form")
        cls.p_len3 = cls.Partner.create({"name": "Bob"})  # 3
        cls.p_len12 = cls.Partner.create({"name": "Yoshi Tashiro"})  # 12
        cls.p_len22 = cls.Partner.create({"name": "Professor Charles Xavier"})  # 22

    @classmethod
    def tearDownClass(cls):
        # restore previously active rules
        if getattr(cls, "_disabled_rule_ids", None):
            cls.Rule.browse(cls._disabled_rule_ids).exists().write({"active": True})
        super().tearDownClass()

    def _get_arch_tree(self, model, view):
        res = model.get_view(view_id=view.id, view_type="form")
        return etree.fromstring(res["arch"])

    def _find_banner_node(self, tree, rule):
        """Find the injected placeholder node for the rule."""
        xpath = f"//div[@data-rule-id='{rule.id}' and contains(@class,'o_form_banner')]"
        nodes = tree.xpath(xpath)
        self.assertTrue(nodes, "Expected banner node injected in the form arch.")
        return nodes[0]

    def _get_sibling_indexes(self):
        tree = self._get_arch_tree(self.Partner, self.partner_form_view)
        banner_node = self._find_banner_node(tree, self.rule_name)
        targets = tree.xpath(self.rule_name.target_xpath)
        self.assertTrue(targets)
        target = targets[0]
        parent = target.getparent()
        self.assertIsNotNone(parent)
        # Banner and sheet should share the same parent
        self.assertIs(parent, banner_node.getparent())
        siblings = list(parent)
        return siblings.index(target), siblings.index(banner_node)

    def test_injected_once_with_expected_attrs(self):
        tree = self._get_arch_tree(self.Partner, self.partner_form_view)
        banner_node = self._find_banner_node(tree, self.rule_name)
        # Basic attributes from the server injection
        self.assertEqual(banner_node.get("data-model"), "res.partner")
        self.assertEqual(banner_node.get("role"), "status")
        # Class list includes the expected CSS classes
        classes = (banner_node.get("class") or "").split()
        for required in ("o_form_banner", "alert", "o_invisible_modifier"):
            self.assertIn(required, classes)
        # Ensure it's not duplicated
        all_banners = tree.xpath("//div[contains(@class,'o_form_banner')]")
        self.assertEqual(len(all_banners), 1)

    def test_position_relative_to_sheet(self):
        self.rule_name.position = "before"
        i_target, i_banner_node = self._get_sibling_indexes()
        self.assertEqual(
            i_banner_node,
            i_target - 1,
            "Banner should be inserted immediately before <sheet>",
        )
        self.rule_name.position = "after"
        i_target, i_banner_node = self._get_sibling_indexes()
        self.assertEqual(
            i_banner_node,
            i_target + 1,
            "Banner should be inserted immediately after <sheet>",
        )

    def test_not_injected_on_unrelated_model(self):
        Company = self.env["res.company"]
        view = self.env.ref("base.view_company_form")
        res = Company.get_view(view_id=view.id, view_type="form")
        tree = etree.fromstring(res["arch"])
        self.assertFalse(tree.xpath("//div[contains(@class,'o_form_banner')]"))

    def test_contains_expected_messages_and_severities(self):
        code = (self.rule_name.message_value_code or "").strip()
        self.assertIn("Name too long!", code)
        self.assertIn("Name a bit long.", code)
        self.assertRegex(code, r"['\"]danger['\"]", "Missing 'danger' literal")
        self.assertRegex(code, r"['\"]warning['\"]", "Missing 'warning' literal")

    def test_banner_visibility_and_content(self):
        # Short name: no banner
        out = self.Rule.compute_message(
            self.rule_name.id, "res.partner", self.p_len3.id
        )
        self.assertFalse(out.get("visible"))
        # Medium name: warning banner
        out = self.Rule.compute_message(
            self.rule_name.id, "res.partner", self.p_len12.id
        )
        self.assertTrue(out.get("visible"))
        self.assertEqual(out.get("severity"), "warning")
        self.assertIn("bit long", out.get("html", ""))
        # Long name: danger banner
        out = self.Rule.compute_message(
            self.rule_name.id, "res.partner", self.p_len22.id
        )
        self.assertTrue(out.get("visible"))
        self.assertEqual(out.get("severity"), "danger")
        self.assertIn("too long", out.get("html", ""))

    def test_inactive_rule_returns_hidden(self):
        # Flip active off just for this check
        self.rule_name.active = False
        try:
            out = self.Rule.compute_message(
                self.rule_name.id, "res.partner", self.p_len22.id
            )
            self.assertFalse(out.get("visible"))
        finally:
            self.rule_name.active = True

    def test_compute_message_dynamic_simple_field(self):
        self.rule_email.active = True
        out = self.Rule.compute_message(
            self.rule_email.id, "res.partner", self.p_len3.id, form_vals={"email": ""}
        )
        self.assertTrue(out.get("visible"))
        self.assertIn("Email missing!", out.get("html"))
        out = self.Rule.compute_message(
            self.rule_email.id,
            "res.partner",
            self.p_len3.id,
            form_vals={"email": "test@example.com"},
        )
        self.assertFalse(out.get("visible"))

    def test_compute_message_dynamic_m2m(self):
        self.rule_tag.active = True
        tag = self.env["res.partner.category"].create({"name": "test tag"})
        out = self.Rule.compute_message(
            self.rule_tag.id,
            "res.partner",
            self.p_len3.id,
            form_vals={"category_id": []},
        )
        self.assertTrue(out.get("visible"))
        self.assertIn("Missing tag!", out.get("html"))
        out = self.Rule.compute_message(
            self.rule_tag.id,
            "res.partner",
            self.p_len3.id,
            form_vals={"category_id": [tag.id]},
        )
        self.assertFalse(out.get("visible"))

    def test_non_html_message_is_escaped(self):
        self.rule_name.message_value_code = False
        self.rule_name.message = "<b>Hello</b>\nWorld"
        out = self.Rule.compute_message(
            self.rule_name.id, "res.partner", self.p_len3.id
        )
        self.assertEqual(out.get("html"), "&lt;b&gt;Hello&lt;/b&gt;<br/>World")

    def _compute(self, res_id=False, form_vals=None, **rule_vals):
        self.rule_name.write({"message_value_code": False, **rule_vals})
        return self.Rule.compute_message(
            self.rule_name.id, "res.partner", res_id, form_vals=form_vals
        )

    def test_message_placeholders(self):
        message = "Hello ${who}, <b>${missing}</b>"
        # "values" and plain extra keys both fill the placeholders
        for code in ("{'values': {'who': record.name}}", "{'who': record.name}"):
            with self.subTest(code=code):
                out = self._compute(
                    self.p_len3.id,
                    message=message,
                    message_is_html=True,
                    message_value_code=code,
                )
                self.assertEqual(out["html"], "Hello Bob, <b>${missing}</b>")
        self.assertEqual(out["severity"], self.rule_name.severity)

    def test_code_that_returns_no_dict_shows_the_message(self):
        out = self._compute(
            self.p_len3.id, message="Default", message_value_code="'text'"
        )
        self.assertTrue(out["visible"])
        self.assertEqual(out["html"], "Default")

    def test_new_record(self):
        out = self._compute(
            form_vals={"name": "Draft name"},
            message_value_code="""{
                "html": "%s|%s|%s" % (draft.name, bool(record), record_id)
            }""",
        )
        self.assertEqual(out["html"], "Draft name|False|False")

    def test_unknown_rule_is_hidden(self):
        rule = self.rule_tag.copy()
        rule_id = rule.id
        rule.unlink()
        out = self.Rule.compute_message(rule_id, "res.partner", self.p_len3.id)
        self.assertEqual(out, {"visible": False})

    def test_eval_context_helpers(self):
        out = self._compute(
            self.p_len3.id,
            message_value_code="""{
                "html": "%s %s" % (context_today(), url_for(record))
            }""",
        )
        today, url = out["html"].split(" ")
        self.assertRegex(today, r"^\d{4}-\d{2}-\d{2}$")
        self.assertIn(f"id={self.p_len3.id}&model=res.partner", url)
        self.assertEqual(self.Rule._build_form_url(self.Partner), "")

    def test_sanitize_many2one_values(self):
        for value, expected in (
            (7, 7),
            ([7, "Parent"], 7),
            ({"id": 7, "display_name": "Parent"}, 7),
            ({"res_id": 7}, 7),
            ({"id": "virtual_1"}, False),
            (False, False),
            ([], False),
        ):
            with self.subTest(value=value):
                out = self.Rule._sanitize_values("res.partner", {"parent_id": value})
                self.assertEqual(out, {"parent_id": expected})

    def test_sanitize_many2many_values(self):
        for value, expected in (
            (
                [1, "2", {"res_id": 3}, {"id": 4}, {"id": "virtual_1"}, None],
                [1, 2, 3, 4],
            ),
            ({"resIds": [1, 2]}, [1, 2]),
            ({"data": [{"id": 5}]}, [5]),
            ([], []),
        ):
            with self.subTest(value=value):
                out = self.Rule._sanitize_values("res.partner", {"category_id": value})
                self.assertEqual(out, {"category_id": [Command.set(expected)]})

    def test_sanitize_skips_what_it_cannot_use(self):
        out = self.Rule._sanitize_values(
            "res.partner",
            {
                "name": "Kept",
                "category_id": {"unknown": 1},
                "child_ids": [1],
                "not_a_field": 1,
            },
        )
        self.assertEqual(out, {"name": "Kept"})
        out = self.Rule._sanitize_values("res.partner", {"category_id": False})
        self.assertEqual(out, {})
        self.assertEqual(self.Rule._sanitize_values("res.partner", None), {})

    def test_invalid_xpath_is_refused(self):
        with self.assertRaises(ValidationError):
            self.rule_name.target_xpath = "//sheet["
        self.rule_name.target_xpath = False
        tree = self._get_arch_tree(self.Partner, self.partner_form_view)
        self._find_banner_node(tree, self.rule_name)

    def test_not_injected_without_target(self):
        self.rule_name.target_xpath = "//field[@name='not_in_this_view']"
        tree = self._get_arch_tree(self.Partner, self.partner_form_view)
        self.assertFalse(tree.xpath("//div[contains(@class,'o_form_banner')]"))

    def test_injected_inside_a_group(self):
        self.rule_name.write(
            {
                "target_xpath": "//group//field[@name='category_id']",
                "trigger_field_ids": [
                    Command.set(
                        self.env["ir.model.fields"]._get("res.partner", "name").ids
                    )
                ],
            }
        )
        tree = self._get_arch_tree(self.Partner, self.partner_form_view)
        banner_node = self._find_banner_node(tree, self.rule_name)
        self.assertEqual(banner_node.get("colspan"), "2")
        self.assertEqual(banner_node.get("data-trigger-fields"), "name")

    def test_only_form_views_get_a_banner(self):
        res = self.Partner.get_view(view_type="list")
        self.assertNotIn("o_form_banner", res["arch"])

    def test_rule_limited_to_a_view(self):
        other_view = self.env["ir.ui.view"].create(
            {
                "name": "Other partner form",
                "model": "res.partner",
                "arch": "<form><sheet><field name='name'/></sheet></form>",
            }
        )
        self.rule_name.view_ids = other_view
        tree = self._get_arch_tree(self.Partner, other_view)
        self._find_banner_node(tree, self.rule_name)
        tree = self._get_arch_tree(self.Partner, self.partner_form_view)
        self.assertFalse(tree.xpath("//div[contains(@class,'o_form_banner')]"))

    def test_unexpected_views_are_left_alone(self):
        for res in (
            {"arch": "<form><sheet/></form>"},  # no view id
            {"arch": "<form>", "id": self.partner_form_view.id},  # broken XML
        ):
            with (
                self.subTest(res=res),
                patch.object(
                    Base, "get_view", lambda *args, _res=res, **kwargs: dict(_res)
                ),
            ):
                self.assertEqual(self.Partner.get_view(), res)

    @mute_logger("odoo.addons.web_form_banner.models.web_form_banner_rule")
    def test_errors_do_not_hide_the_banner(self):
        # Not a record: there is no model to link to
        self.assertEqual(self.Rule._build_form_url(SimpleNamespace(id=1)), "")
        with patch.object(Template, "safe_substitute", side_effect=ValueError):
            out = self._compute(self.p_len3.id, message="Hello ${who}")
        self.assertEqual(out["html"], "Hello ${who}")
