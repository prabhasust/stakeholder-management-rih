// T006 part A (F-050 TS-04; FR-002, FR-043, SC-002): the token-use check. It finds a colour literal, a length or
// duration literal and a `var()` that is not a token, in CSS and TSX outside the token package and the theme folder.
// Each kind is planted in a temporary file, so the check is seen to find it; the repository's allowed folders are clean.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { findTokenUseProblems } from "./check-token-use";

function planted(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "f050-token-use-"));
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(join(root, name.split("/").slice(0, -1).join("/")), { recursive: true });
    writeFileSync(join(root, name), text);
  }
  return root;
}

describe("findTokenUseProblems", () => {
  it("finds a planted colour literal, with file and line", () => {
    const root = planted({ "web/Bad.css": ".a {\n  color: #123456;\n}\n" });
    expect(findTokenUseProblems([join(root, "web")])).toEqual([expect.objectContaining({ line: 2, kind: "colour" })]);
  });

  it("finds a planted length literal and a planted duration literal", () => {
    const root = planted({ "web/Bad.css": ".a { margin: 12px; transition: all 200ms; }\n" });
    expect(findTokenUseProblems([join(root, "web")]).map((problem) => problem.kind).sort()).toEqual(["duration", "length"]);
  });

  it("finds a planted var() that is not a token", () => {
    const root = planted({ "web/Bad.css": ".a { color: var(--my-own); }\n" });
    expect(findTokenUseProblems([join(root, "web")])).toEqual([expect.objectContaining({ kind: "variable" })]);
  });

  it("finds a colour literal in a TSX style prop", () => {
    const root = planted({ "web/Bad.tsx": 'export const Bad = () => <p style={{ color: "#abcdef" }}>x</p>;\n' });
    expect(findTokenUseProblems([join(root, "web")]).map((problem) => problem.kind)).toContain("colour");
  });

  it("accepts a semantic token, a component token and a value of 0 or 100%", () => {
    const root = planted({ "web/Good.css": ".a { color: var(--color-text); padding: var(--space-2); border: 0; width: 100%; background: var(--component-card-background); }\n" });
    expect(findTokenUseProblems([join(root, "web")])).toEqual([]);
  });

  it("accepts the 1px hairline border and a full-viewport height, but not 2px or 90vw (research R-11)", () => {
    const root = planted({ "web/Hairline.css": ".a { border: 1px solid var(--color-border); min-height: 100vh; }\n" });
    expect(findTokenUseProblems([join(root, "web")])).toEqual([]);
    const bad = planted({ "web/Thick.css": ".a { border: 2px solid var(--color-border); }\n.b { max-width: 90vw; }\n" });
    expect(findTokenUseProblems([join(bad, "web")]).map((problem) => problem.line)).toEqual([1, 2]);
  });

  // F-052 T023 (TS-13; FR-014): weight and font family are theme values too.
  it("finds a planted font weight number, a bold keyword and a font family name, with file and line", () => {
    const root = planted({ "web/Bad.css": ".a { font-weight: 600; }\n.b {\n  font-weight: bold;\n}\n.c { font-family: Georgia; }\n" });
    const found = findTokenUseProblems([join(root, "web")]);
    expect(found.map(({ line, kind }) => ({ line, kind }))).toEqual([{ line: 1, kind: "font" }, { line: 3, kind: "font" }, { line: 5, kind: "font" }]);
    expect(found[0].file).toContain("Bad.css");
  });

  it("finds a literal in the font shorthand and in a TSX style prop", () => {
    const root = planted({
      "web/Short.css": ".a { font: bold var(--font-size-body) var(--font-family); }\n",
      "web/Bad.tsx": 'export const Bad = () => <p style={{ fontWeight: 700, fontFamily: "Georgia" }}>x</p>;\n',
    });
    expect(findTokenUseProblems([join(root, "web")]).filter((problem) => problem.kind === "font")).toHaveLength(2);
  });

  it("accepts a weight or family token and the word inherit", () => {
    const root = planted({ "web/Good.css": ".a { font-weight: var(--font-weight-medium); font-family: var(--font-family); }\n.b { font: inherit; font-weight: inherit; }\n" });
    expect(findTokenUseProblems([join(root, "web")])).toEqual([]);
  });

  it("skips the theme folder and the token package, which are allowed to hold values", () => {
    const root = planted({ "apps/web/src/shared/theme/base.css": "body { margin: 8px; color: #123456; }\n", "packages/design-tokens/x.css": "a { color: #123456; }\n" });
    expect(findTokenUseProblems([root])).toEqual([]);
  });
});
