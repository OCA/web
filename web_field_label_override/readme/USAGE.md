1. Turn on developer mode.
2. Go to Settings > Technical > User Interface > Custom Field Labels
   (or open the ``base.field.label.override`` model directly).
3. Create a record, choosing the Model and the Field to rename, and
   type the new Label.
4. Reload the page: the new label is shown everywhere that field's
   metadata is used through ``fields_get()`` (form/list views,
   reports, etc.) for that model.
5. To restore the original label, deactivate or delete the record.
