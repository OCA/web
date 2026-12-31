Allows customizing the label (``string``) of any field, on any model,
directly from the user interface, without having to write a custom
view for each field.

The label override is applied at runtime by wrapping
``fields_get()``. This means it is never lost when the module that
owns the field is updated (``-u``): unlike editing
``ir.model.fields.field_description`` directly, the field
synchronization that happens on module update never touches the
records created by this module.
