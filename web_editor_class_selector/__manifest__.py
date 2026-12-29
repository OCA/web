{
    "name": "Web editor class selector",
    "version": "20.0.1.0.0",
    "summary": "",
    "author": "Tecnativa, Odoo Community Association (OCA)",
    "website": "https://github.com/OCA/web",
    "depends": [
        "html_editor",
    ],
    "data": [
        "views/web_editor_class_views.xml",
        "views/menus.xml",
        "security/ir.access.csv",
    ],
    "demo": [
        "demo/web_editor_class_demo.xml",
    ],
    "assets": {
        "web.assets_backend": [
            "web_editor_class_selector/static/src/js/css_selector/**/*",
            "web_editor_class_selector/static/src/scss/demo_styles.scss",
            "web_editor_class_selector/static/src/js/fields/**/*",
            "web_editor_class_selector/static/src/js/utils/**/*",
        ],
        "web.assets_tests": [
            "web_editor_class_selector/static/tests/tours/*.esm.js",
        ],
    },
    "maintainers": ["carlos-lopez-tecnativa"],
    "installable": True,
    "auto_install": False,
    "license": "AGPL-3",
}
