# License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl).
from odoo.tests import TransactionCase, new_test_user


class TestResUsers(TransactionCase):
    def test_user_changes_own_classic_theme(self):
        user = new_test_user(
            self.env, login="classic_theme_user", groups="base.group_user"
        )
        user.with_user(user).write({"persistent_classic_theme": True})
        self.assertTrue(user.with_user(user).persistent_classic_theme)
