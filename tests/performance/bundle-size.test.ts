// T055 (F-010 NFR-PERF-02, FE-33, DG-08): the first-load JavaScript stays inside the budget recorded by T001.
// A P10 gap: the budget is the base size plus 20%, so this passes before any shell code. It stays so a later change
// that grows the first load is caught.
import { readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { firstLoadGzipBytes, firstLoadScripts } from "../helpers/bundle-size";
import { buildWebApp } from "../helpers/web-build";

/** 180,000 bytes gzip (product owner, 9 Dec 2026; ADR-F018-07). F-010 first set it at 144,610 x 1.2 = 173,532 (its implementation-notes.md "Bundle budget"). */
const BUDGET_BYTES_GZIP = 180_000;

describe("first-load JavaScript budget", () => {
  it("is not above the budget in implementation-notes.md", async () => {
    const folder = await buildWebApp();
    try {
      expect(firstLoadGzipBytes(folder)).toBeLessThanOrEqual(BUDGET_BYTES_GZIP);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  }, 120_000);

  // Owner, 16 Dec 2026 ("trim the first load"): the page needs only the token values at start. The contrast pairs and the
  // contrast report are for the style guide and the checks, so no first-load script carries them.
  it("keeps the contrast pairs out of the first load", async () => {
    const folder = await buildWebApp();
    try {
      for (const path of firstLoadScripts(folder)) {
        // The arguments of one entry of TOKEN_PAIRS, as the minified build writes them.
        expect(readFileSync(join(folder, path), "utf8"), `${path} holds none of the contrast pairs`).not.toMatch(/"UI-07",\s*"UI-12"/);
      }
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  }, 120_000);

  // Owner, 16 Dec 2026 ("trim the first load"): the hover preview of a name loads with the first page that shows one; until then the
  // name is a plain link. Its touch check is a string only PreviewLink.tsx holds.
  it("keeps the hover preview of a name out of the first load", async () => {
    const folder = await buildWebApp();
    try {
      for (const path of firstLoadScripts(folder)) {
        expect(readFileSync(join(folder, path), "utf8"), `${path} holds none of PreviewLink`).not.toContain("(hover: none) and (pointer: coarse)");
      }
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  }, 120_000);

  // F-050 T033 (FR-045, NFR-PERF-02): the style guide is its own chunk, which the first load never asks for, and the synthetic
  // sample it shows is inside that chunk and nowhere in the first load.
  it("keeps the style guide in a separate chunk that the first load does not request", async () => {
    const folder = await buildWebApp();
    try {
      const assets = readdirSync(join(folder, "assets")).filter((name) => name.endsWith(".js"));
      const chunks = assets.filter((name) => /^StyleGuidePage-/.test(name));
      expect(chunks, "one chunk named after the style-guide page").toHaveLength(1);
      const firstLoad = firstLoadScripts(folder).map((path) => path.replace(/^assets\//, ""));
      expect(firstLoad).not.toContain(chunks[0]);
      for (const path of firstLoadScripts(folder)) {
        expect(readFileSync(join(folder, path), "utf8"), `${path} holds none of the style guide's sample`).not.toContain("Featherstonehaugh-Pemberton-Wainwright");
      }
      expect(readFileSync(join(folder, "assets", chunks[0]), "utf8")).toContain("Featherstonehaugh-Pemberton-Wainwright");
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  }, 120_000);
});
