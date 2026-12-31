In standard Odoo, selecting a favorite replaces the whole current search, so
favorites can't be combined with each other or with the filters already applied.
This module adds a second way to use a favorite in every search view: add it to the
current search. Only the favorite's filter is added, as its own facet combined with
AND; its grouping, sorting and context are left out. Unlike filters, these can't be
combined: they would replace the grouping, sorting or context the user already has.
