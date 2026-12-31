# Copyright 2026 Escodoo
# License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl).

{
    "name": "Web Field Label Override",
    "summary": "Customize the label of any field from the UI, update-proof",
    "version": "18.0.1.0.0",
    "category": "Web",
    "website": "https://github.com/OCA/web",
    "author": "Escodoo, Odoo Community Association (OCA)",
    "maintainers": ["CristianoMafraJunior"],
    "license": "AGPL-3",
    "depends": [
        "base",
    ],
    "data": [
        "security/ir.model.access.csv",
        "views/base_field_label_override_views.xml",
    ],
    "installable": True,
}
