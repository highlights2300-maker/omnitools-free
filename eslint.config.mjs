import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = defineConfig([
  ...nextVitals,
  {
    rules: {
      // Apostrophes (') in JSX text are valid HTML and render correctly; the rule's default also
      // flagged ~440 of them. We keep it for the characters that can really break JSX or HTML.
      "react/no-unescaped-entities": ["error", { forbid: [">", "}"] }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    ".next-adtest/**",
    "test-logs/**",
    "docs/**",
    "assets-src/**",
    "out/**",
    "public/vendor/**",
    "public/sw.js",
    "tests/**",
    "scripts/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
