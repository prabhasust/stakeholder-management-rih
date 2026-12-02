// FR-002, NFR-SEC-A12 (threat T-11): the app keeps its sign-in cache in sessionStorage and never writes a token to localStorage.
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { buildWebApp, readBuiltFiles } from "../helpers/web-build";

let appText: string;
beforeAll(async () => {
  appText = readBuiltFiles(await buildWebApp())
    .filter((file) => file.path.endsWith(".js"))
    .map((file) => file.text)
    .join("\n");
}, 120_000);

describe("web token storage", () => {
  it("sets the cache location to sessionStorage in the built output", () => {
    expect(/cacheLocation\s*:\s*["']sessionStorage["']/.test(appText)).toBe(true);
  });

  it("sets no cache location other than sessionStorage", () => {
    expect(/cacheLocation\s*:\s*["'](localStorage|memoryStorage)["']/.test(appText)).toBe(false);
  });

  it("the app's own source never writes to localStorage", () => {
    const source = readFileSync("apps/web/src/shared/direct/msal-client.ts", "utf8");
    expect(source).not.toMatch(/localStorage\s*\.\s*setItem/);
  });
});
