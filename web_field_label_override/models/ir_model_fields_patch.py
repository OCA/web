# Copyright 2026 Escodoo
# License AGPL-3.0 or later (http://www.gnu.org/licenses/agpl).

"""Monkeypatch BaseModel.fields_get() to apply custom field labels.

This is intentionally done at the ORM level instead of writing to
``ir.model.fields.field_description`` because that column is
rewritten by Odoo every time the module owning the field is updated
(``-u``), which would silently discard the customization. Patching
``fields_get`` makes the override independent of any module's
lifecycle: it is applied on every call, for every database where this
module is installed.
"""

import logging

from odoo import models

_logger = logging.getLogger(__name__)

_PATCHED_FLAG = "_web_field_label_override_patched"


def _get_overrides(env):
    """Return the active label overrides, or {} if unavailable.

    Falls back to an empty dict instead of raising so that this never
    breaks ``fields_get()`` on a database where, for any reason, the
    ``base.field.label.override`` model is not reachable (e.g. module
    not yet fully loaded, or a different database sharing the same
    running process).
    """
    override_model = env.get("base.field.label.override")
    if override_model is None:
        return {}
    try:
        return override_model.sudo()._get_label_overrides()
    except Exception:  # noqa: BLE001
        _logger.exception("Could not load custom field label overrides")
        return {}


def _patched_fields_get(self, allfields=None, attributes=None):
    result = models.BaseModel._web_field_label_override_original_fields_get(
        self, allfields=allfields, attributes=attributes
    )
    if not result:
        return result

    overrides = _get_overrides(self.env)
    if not overrides:
        return result

    model_name = self._name
    for field_name, description in result.items():
        if not isinstance(description, dict) or "string" not in description:
            continue
        label = overrides.get((model_name, field_name))
        if label:
            description["string"] = label
    return result


if not getattr(models.BaseModel, _PATCHED_FLAG, False):
    models.BaseModel._web_field_label_override_original_fields_get = (
        models.BaseModel.fields_get
    )
    models.BaseModel.fields_get = _patched_fields_get
    setattr(models.BaseModel, _PATCHED_FLAG, True)
