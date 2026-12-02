Use the `masked_value` widget on char, integer, float and monetary
fields of form, list and kanban views:

```xml
<field name="wage" widget="masked_value" />
```

Set the `show_toggle` option to also display an eye icon next to the
value:

```xml
<field name="wage" widget="masked_value" options="{'show_toggle': True}" />
```

The widget only displays the value: use it on readonly fields.

Other modules can use the component in their own templates:

```js
import {MaskedValue} from "@web_widget_masked_value/masked_value.esm";
```

```xml
<MaskedValue value="amount" />
```
