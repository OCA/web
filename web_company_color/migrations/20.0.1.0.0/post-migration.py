# License AGPL-3.0 or later (https://www.gnu.org/licenses/agpl).
from odoo import SUPERUSER_ID, api


def migrate(cr, version):
    """Compile the colors again with the current template.

    The compiled styles are stored in an attachment per company. It is only
    written when a color changes, so without this the styles of the old version
    stay in use after the upgrade. Archived companies are included, because
    reactivating them does not compile the colors either.
    """
    env = api.Environment(cr, SUPERUSER_ID, {})
    companies = env["res.company"].with_context(active_test=False).search([])
    companies.scss_create_or_update_attachment()
