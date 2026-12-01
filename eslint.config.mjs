// Lint configuration for FR-003 and SC-002.
import typescriptEslint from "@typescript-eslint/eslint-plugin";
import typescriptParser from "@typescript-eslint/parser";

export default [
  {
    ignores: ["node_modules/**", "dist/**", "build/**", "coverage/**"],
  },
  {
    files: ["**/*.ts", "**/*.tsx"],
    languageOptions: {
      parser: typescriptParser,
      parserOptions: { project: ["./tsconfig.json", "./apps/web/tsconfig.json"], sourceType: "module" },
    },
    plugins: { "@typescript-eslint": typescriptEslint },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
    },
  },
];
