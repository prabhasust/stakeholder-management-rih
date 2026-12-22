// T020 (T-PACK-04; FR-028, FR-031; SYN-SEED-01 to SYN-SEED-04, SYN-CHK-08, SYN-CHK-15, SYN-CHK-16): at T every issue, position
// and version has an allowed type and status, exactly one position awaits approval, the placeholder positions moved as
// data-model.md section 8 says, and no product code imports the answer key or a mock.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { allRows, idOfRow, text, users } from "../support/f022-pack";
import { PACK_VERSION } from "../helpers/pack-version";
import { configuredPackVersion } from "../support/records-fixtures";

const TYPES = ["position-statement", "key-message", "template", "question-handling-note"];

describe("T-PACK-04 allowed types and statuses at T", () => {
  it("fr_028 every issue has an allowed type and status", () => {
    for (const row of allRows("srih_issues")) {
      expect(["issue", "opportunity", "sensitivity", "emerging-topic"], row.itemId).toContain(text(row, "srih_issuetype"));
      expect(["open", "closed"], row.itemId).toContain(text(row, "srih_status"));
    }
  });

  it("fr_028 every position and version has an allowed type and status", () => {
    for (const row of allRows("srih_positions")) {
      expect(TYPES, row.itemId).toContain(text(row, "srih_positiontype"));
      expect(["never-approved", "approved", "retired"], row.itemId).toContain(text(row, "srih_status"));
    }
    for (const row of allRows("srih_positionversions")) expect(["draft", "in-review", "approved", "discarded"], row.itemId).toContain(text(row, "srih_status"));
  });

  it("syn_9_4 exactly one position awaits approval, and no position holds two open versions", () => {
    const versions = allRows("srih_positionversions");
    const awaiting = new Set(versions.filter((row) => text(row, "srih_status") === "in-review").map((row) => idOfRow(row, "_srih_position_value")));
    expect(awaiting.size).toBe(1);
    const openByPosition = new Map<string, number>();
    // The placeholder versions (PACK-PVR-001 to 007) are exactly as the earlier features left them (pr feedback 4, ruling 1):
    // position 2 keeps its two Drafts. Only F-022's own positions are held to RS-24.
    const placeholderVersion = (row: { itemId: string }): boolean => /^PACK-PVR-00[1-7]$/.test(row.itemId);
    for (const row of versions.filter((candidate) => !placeholderVersion(candidate) && ["draft", "in-review"].includes(text(candidate, "srih_status")))) {
      const id = idOfRow(row, "_srih_position_value");
      openByPosition.set(id, (openByPosition.get(id) ?? 0) + 1);
    }
    for (const [position, count] of openByPosition) expect(count, position).toBe(1);
  });

  it("fr_028 the six placeholder positions are position statements, Approved, and nothing else about them or their versions changed", () => {
    const positions = allRows("srih_positions").filter((row) => /^PACK-POS-00[1-6]$/.test(row.itemId));
    expect(positions).toHaveLength(6);
    for (const position of positions) {
      expect(text(position, "srih_positiontype")).toBe("position-statement");
      expect(text(position, "srih_status")).toBe("approved");
      // Pr feedback 4, ruling 1: no audience and no approved version, so access is what the earlier answer keys say.
      expect(position.mockSeedForm.srih_audience).toBeUndefined();
      expect(position.mockSeedForm._srih_currentapprovedversion_value).toBeUndefined();
    }
    const versions = allRows("srih_positionversions").filter((row) => /^PACK-PVR-00[1-7]$/.test(row.itemId));
    expect(versions).toHaveLength(7);
    for (const version of versions) {
      expect(text(version, "srih_status")).toBe("draft");
      for (const column of ["srih_audience", "srih_authors", "srih_proposedtitle", "srih_proposedtype", "srih_submissionnumber"]) {
        expect(version.mockSeedForm[column], `${version.itemId} ${column}`).toBeUndefined();
      }
    }
  });

  // F-022 built pack 2.31.0; F-031 (DEC-F031-PACK-01) took the next minor, 2.32.0, F-042 took 2.33.0, F-039 renumbered to
  // 2.34.0 and F-030 to 2.35.0 at merge-step; F-030 took 2.35.0, so F-032 renumbered to 2.36.0 at merge-step (as earlier bumps did).
  // F-045 (T035), merged after F-032's 2.36.0, renumbered to 2.37.0 at merge-step (pack-version.ts).
  // F-029 (DEC-F029-01) then took the next free minor of that base, so the seed carries the helper's version.
  it("syn_chk_15 records the pack version in the seed", () => {
    expect(configuredPackVersion()).toBe(PACK_VERSION);
  });
});

describe("T-PACK-04 no product code reads the answer key or a mock", () => {
  const roots = ["services", "apps", "packages", "connectors"];
  const sourceFiles = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (name === "node_modules" || name === "dist") return [];
    return statSync(path).isDirectory() ? sourceFiles(path) : /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
  it("nsr_sec_d07 names neither the F-022 answer key nor its plan", () => {
    for (const file of roots.flatMap(sourceFiles)) {
      const source = readFileSync(file, "utf8");
      expect(source.includes("message-library-answer-key"), file).toBe(false);
      expect(source.includes("message-library-plan"), file).toBe(false);
    }
  });
});
