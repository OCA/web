The new periods are offered in every date filter of the search views, after the months, quarters
and years:

- **Today**, **Yesterday**;
- **This week**, **Last week** — the weeks start on the first day of the week of the language of
  the user;
- **Last 7 days**, **Last 30 days**, **Last 365 days** — windows of whole days ending on the current
  day, today included: "Last 7 days" covers today and the six days before.

A period is selected on its own: it replaces the months, quarters and years selected in the same
filter, and selecting one of them replaces the period. A period cannot be compared ("Previous
Period", "Previous Year"): the comparison is only offered for months, quarters and years.

A date filter which declares its own options in its view
(`<filter date="..."><filter name="..." string="..." domain="..."/></filter>`) keeps only them: the
periods of this module are not added to it.

A period can be selected by default like any option of a date filter, with its name prefixed by
`custom_` (`custom_today`, `custom_yesterday`, `custom_this_week`, `custom_last_week`,
`custom_last_7_days`, `custom_last_30_days`, `custom_last_365_days`): in the context of an action
(`{'search_default_<filter name>': 'custom_last_7_days'}`) or in the `default_period` attribute of the
filter.

The periods are added for every user when the module is installed: there is nothing to configure.
