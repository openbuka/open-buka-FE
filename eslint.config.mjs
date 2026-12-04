import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["{app,components}/**/*.{tsx,jsx}"],
    ignores: ["components/ui/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXOpeningElement[name.name=/^(select|textarea)$/]",
          message:
            "Use the shared NativeSelect or Textarea from components/ui.",
        },
        {
          selector:
            'JSXOpeningElement[name.name="input"]:not(:has(JSXAttribute[name.name="type"][value.value="hidden"])):not(:has(JSXAttribute[name.name="hidden"]))',
          message: "Use the shared input component for visible form controls.",
        },
        {
          selector:
            'JSXOpeningElement[name.name="Input"]:has(JSXAttribute[name.name="type"][value.value="search"])',
          message: "Use SearchInput for a search field.",
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
