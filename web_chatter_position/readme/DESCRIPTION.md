Configurable chatter position from the user preferences.

Supports both Community & Enterprise Edition.

The chatter can be displayed in three layouts, each spreading the form view
over the full width of the window:

- **Automatic**: the form and the chatter sit side by side with a draggable
  splitter. When a PDF attachment preview is shown, the chatter moves below the
  form on the left and the preview takes the right column. The layout falls back
  to a stacked, single-column view on narrow screens.
- **Bottom**: the form takes the full width on top, with the chatter and the PDF
  preview laid out side by side below it, separated by a draggable splitter. The
  preview can be hidden so the chatter uses the whole bottom row.
- **Sided**: like Automatic but strict, the layout never collapses to a single
  column regardless of the window width.

The splitter position is remembered per layout and per model.
