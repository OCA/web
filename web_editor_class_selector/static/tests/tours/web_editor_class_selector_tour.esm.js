import {registry} from "@web/core/registry";

registry.category("web_tour.tours").add("web_editor_class_selector_tour", {
    steps: () => [
        {
            content: "Wait for the partner form",
            trigger: ".o_form_view .o_field_html .note-editable",
        },
        {
            content: "Focus the HTML field and select its text",
            trigger: ".o_form_view .o_field_html .note-editable",
            run() {
                const editable = document.querySelector(
                    ".o_form_view .o_field_html .note-editable"
                );
                if (!editable) {
                    throw new Error("HTML editor not found");
                }
                editable.focus();
                const selection = editable.ownerDocument.getSelection();
                const range = editable.ownerDocument.createRange();
                range.selectNodeContents(editable);
                selection.removeAllRanges();
                selection.addRange(range);
            },
        },
        {
            content: "Open the custom CSS dropdown",
            trigger: "button[name='css_selector']",
            run: "click",
        },
        {
            content: "Apply the tour CSS class",
            trigger: ".dropdown-item:contains('Tour style')",
            run: "click",
        },
        {
            content: "The dropdown shows the applied class",
            trigger: "button[name='css_selector']:contains('Tour style')",
        },
        {
            content: "The selected text has the custom class",
            trigger: ".o_field_html .note-editable .tour_test_class",
            run() {
                const styled = document.querySelector(
                    ".o_field_html .note-editable .tour_test_class"
                );
                if (!styled || !styled.textContent.includes("Tour text")) {
                    throw new Error(
                        "Custom CSS class was not applied to the selection"
                    );
                }
            },
        },
    ],
});
