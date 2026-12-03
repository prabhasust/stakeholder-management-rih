// F-010 FR-019, FR-024, ADR-F010-03, ADR-F010-04: the commands the feature adds, and no new package.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

type PackageJson = {
  scripts: Record<string, string>;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
};
const packageJson = JSON.parse(readFileSync("package.json", "utf8")) as PackageJson;

/** The values the dependency lists held when F-010 began: this feature installs no package. */
const BASE_DEPENDENCIES = {
  "@azure/msal-browser": "5.30.0",
  "@azure/msal-react": "5.8.3",
  ajv: "8.17.1",
  "ajv-formats": "3.0.1",
  jose: "6.2.19",
  react: "19.3.1",
  "react-dom": "19.3.1",
  yaml: "2.8.0",
};
const BASE_DEV_DEPENDENCIES = {
  "@axe-core/playwright": "4.14.1",
  "@playwright/test": "1.65.1",
  "@testing-library/dom": "10.4.2",
  "@testing-library/react": "16.3.3",
  "@types/node": "24.10.1",
  "@types/react": "19.3.3",
  "@types/react-dom": "19.3.0",
  "@typescript-eslint/eslint-plugin": "8.48.0",
  "@typescript-eslint/parser": "8.48.0",
  "@vitejs/plugin-react": "5.2.0",
  "dependency-cruiser": "18.9.0",
  eslint: "9.39.1",
  jsdom: "31.0.1",
  "openapi-typescript": "7.13.0",
  prettier: "3.7.4",
  tsx: "4.20.6",
  typescript: "5.9.3",
  vite: "7.3.8",
  vitest: "4.0.15",
};

describe("F-010 npm scripts", () => {
  it("adds the contrast report command", () => {
    expect(packageJson.scripts["tokens:contrast"]).toBe("tsx packages/design-tokens/write-contrast-report.ts");
  });

  it("adds the shell performance command", () => {
    expect(packageJson.scripts["test:perf:shell"]).toBe("playwright test --config tests/performance/playwright.shell.config.ts");
  });

  it("generates the web API types from the F-010 contract", () => {
    const command = packageJson.scripts["generate:api-types"] ?? "";
    expect(command).toContain("specs/010-web-app-shell/contracts/bff-me.openapi.yaml");
    expect(command).toContain("-o apps/web/src/shared/api/bff-types.ts");
    expect(command).not.toContain("004-sign-in-with-entra");
  });

  it("keeps the existing commands", () => {
    for (const name of ["build", "test", "lint", "type-check", "generate", "validate", "start:local", "dev:web", "test:e2e"]) {
      expect(packageJson.scripts[name], name).toBeDefined();
    }
    expect(packageJson.scripts["test:e2e"]).toBe("playwright test --config tests/e2e/playwright.config.ts");
    expect(packageJson.scripts["dev:web"]).toBe("vite --config apps/web/vite.config.ts");
  });
});

describe("F-010 installs no package", () => {
  it("leaves dependencies as they were at the base", () => {
    expect(packageJson.dependencies).toEqual(BASE_DEPENDENCIES);
  });

  it("leaves devDependencies as they were at the base", () => {
    expect(packageJson.devDependencies).toEqual(BASE_DEV_DEPENDENCIES);
  });
});
