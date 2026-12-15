The cron "Generate report assets" is planned for an immediate execution each
time Odoo starts, on the database given by the ``DB_NAME`` environment variable.

Nothing is done when the ``RUNNING_ENV`` environment variable is set to ``dev``.
