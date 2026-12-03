// T093 (F-010 NFR-ARC-10, NFR-SEC-D08; threats T-03, T-08, T-13): guard scans of the web app's source.
// P10 GAP (recorded in implementation-notes.md): these guards pass when written, because the code already keeps each
// rule, so they cannot be seen to fail first. They stay in the suite so that a later change cannot break a rule.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** Every file under `folder` whose name matches `pattern`, leaving out node_modules and test files. */
function filesUnder(folder: string, pattern: RegExp): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) return name === "node_modules" ? [] : filesUnder(path, pattern);
    const isTest = /\.(test|spec)\.[jt]sx?$/.test(name);
    return pattern.test(name) && !isTest ? [path] : [];
  });
}

const CODE = /\.(ts|tsx|js|jsx|mjs|cjs)$/;
const webCode = filesUnder("apps/web/src", CODE);
const webCodeAndStyles = filesUnder("apps/web/src", /\.(ts|tsx|js|jsx|css)$/);
const read = (path: string) => readFileSync(path, "utf8");

/** The settings and token files: the only places a brand value or a colour may be written down. */
const TOKEN_FILES = ["apps/web/src/shared/design-tokens.css"];

/** Every `localStorage.setItem(...)` or `sessionStorage.setItem(...)` call in the web app, with its file. */
function storageWrites(kind: "localStorage" | "sessionStorage"): { path: string; call: string }[] {
  const call = new RegExp(`${kind}\\s*\\.\\s*setItem\\s*\\(([^)]*)\\)`, "g");
  return webCode.flatMap((path) => Array.from(read(path).matchAll(call), (match) => ({ path, call: match[0] })));
}

describe("shell source scan (T093)", () => {
  it("no dangerouslySetInnerHTML and no innerHTML in the shell folders (T-03)", () => {
    const shell = [...filesUnder("apps/web/src/features/shell", CODE), ...filesUnder("apps/web/src/shared/shell", CODE)];
    expect(shell.length).toBeGreaterThan(0);
    const offenders = shell.filter((path) => /dangerouslySetInnerHTML|innerHTML/.test(read(path)));
    expect(offenders).toEqual([]);
  });

  it("has exactly one class component in apps/web/src: PageErrorBoundary", () => {
    const classComponent = /class\s+(\w+)\s+extends\s+(?:React\.)?(?:Component|PureComponent)\b/g;
    const found = webCode.flatMap((path) => Array.from(read(path).matchAll(classComponent), (match) => match[1]));
    expect(found).toEqual(["PageErrorBoundary"]);
  });

  it("writes no app name or contact address from any environment profile into the source (NFR-ARC-10)", () => {
    const profileFolder = "tests/fixtures/environment-profiles";
    const brandValues = readdirSync(profileFolder).flatMap((name) => {
      const shell = JSON.parse(read(join(profileFolder, name))).shell;
      if (!shell) return [];
      const contact: string = shell.supportContact?.value ?? "";
      const addresses = contact.match(/[\w.+-]+@[\w.-]+/g) ?? [];
      return [shell.appName?.value, contact, ...addresses].filter((value): value is string => Boolean(value));
    });
    expect(brandValues.length).toBeGreaterThan(0);
    for (const path of webCodeAndStyles) {
      const text = read(path);
      for (const value of brandValues) expect(text.includes(value), `${path} holds "${value}"`).toBe(false);
    }
  });

  it("writes no colour value outside the token files (NFR-ARC-10)", () => {
    const colour = /#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla)\s*\(/;
    const offenders = webCodeAndStyles.filter((path) => !TOKEN_FILES.includes(path) && colour.test(read(path)));
    expect(offenders).toEqual([]);
  });

  it("writes to localStorage only the privacy-notice mark (T-13)", () => {
    const writes = storageWrites("localStorage");
    expect(writes.length).toBeGreaterThan(0);
    for (const write of writes) expect(write.call, write.path).toMatch(/^localStorage\s*\.\s*setItem\s*\(\s*PRIVACY_NOTICE_SEEN_KEY\s*,/);
    // Nothing writes to localStorage by index or by another method.
    const otherWrites = webCode.filter((path) => /localStorage\s*\[|localStorage\s*\.\s*(?!setItem|getItem)\w+\s*=/.test(read(path)));
    expect(otherWrites).toEqual([]);
    expect(read("apps/web/src/shared/shell/browser-marks.ts")).toContain('PRIVACY_NOTICE_SEEN_KEY = "srih.privacyNoticeSeen"');
  });

  it("puts no token, secret or password in any storage write (T-13, NFR-SEC-D08)", () => {
    for (const write of [...storageWrites("localStorage"), ...storageWrites("sessionStorage")]) {
      expect(write.call, write.path).not.toMatch(/token|secret|password|credential/i);
    }
  });

  it("no file under services/, data/, connectors/ or packages/ imports from apps/web/src (T-08)", () => {
    const fromWebApp = /(?:from\s+|import\s*\(\s*|require\s*\(\s*)["'][^"']*apps\/web\/src/;
    const offenders = ["services", "data", "connectors", "packages"]
      .flatMap((folder) => filesUnder(folder, CODE))
      .filter((path) => fromWebApp.test(read(path)));
    expect(offenders).toEqual([]);
  });
});
