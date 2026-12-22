import {closestElement} from "@html_editor/utils/dom_traversal";

export function createCustomCssFormatSpecs(custom_class_css) {
    const class_names = custom_class_css.map((customCss) => customCss.class_name);
    const removeCustomClass = (node) => {
        for (const class_name of class_names) {
            node.classList.remove(class_name);
            if (node.parentElement) {
                node.parentElement.classList.remove(class_name);
            }
        }
    };
    return custom_class_css.map((customCss) => {
        const className = customCss.class_name;
        return {
            id: className,
            tagName: "span",
            isFormatted: (node) => closestElement(node).classList.contains(className),
            isTag: (node) =>
                ["SPAN"].includes(node.tagName) && node.classList.contains(className),
            hasStyle: (node) => closestElement(node).classList.contains(className),
            addStyle: (node) => {
                removeCustomClass(node);
                node.classList.add(className);
            },
            addNeutralStyle: (node) => removeCustomClass(node),
            removeStyle: (node) => removeCustomClass(node),
        };
    });
}
