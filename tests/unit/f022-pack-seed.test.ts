// T020 (T-PACK-04; FR-028, FR-031; SYN-SEED-01 to SYN-SEED-04, SYN-CHK-08, SYN-CHK-15, SYN-CHK-16): at T every issue, position
// and version has an allowed type and status, exactly one position awaits approval, the placeholder positions moved as
// data-model.md section 8 says, and no product code imports the answer key or a mock.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { allRows, idOfRow, text, users } from "../support/f022-pack";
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
    for (const row of versions.filter((candidate) => ["draft", "in-review"].includes(text(candidate, "srih_status")))) {
      const id = idOfRow(row, "_srih_position_value");
      openByPosition.set(id, (openByPosition.get(id) ?? 0) + 1);
    }
    for (const [position, count] of openByPosition) expect(count, position).toBe(1);
  });

  it("fr_028 the six placeholder positions moved to position-statement, never-approved, owner as audience, version 1 authored by the owner", () => {
    const positions = allRows("srih_positions").filter((row) => /^PACK-POS-00[1-6]$/.test(row.itemId));
    expect(positions).toHaveLength(6);
    for (const position of positions) {
      const id = idOfRow(position, "srih_positionid");
      const owner = idOfRow(position, "_srih_responsibleperson_value");
      const isTwo = position.itemId === "PACK-POS-002";
      expect(text(position, "srih_positiontype")).toBe("position-statement");
      expect(text(position, "srih_status")).toBe(isTwo ? "approved" : "never-approved");
      const first = allRows("srih_positionversions").find((row) => idOfRow(row, "_srih_position_value") === id && Number(row.mockSeedForm.srih_versionnumber) === 1)!;
      expect(first.mockSeedForm.srih_authors).toEqual([owner]);
      if (!isTwo) expect(position.mockSeedForm.srih_audience).toEqual([owner]);
    }
  });

  it("fr_028 position 2's first version is approved and locked, and version 7 stays a draft authored by the seeded approver", () => {
    const two = allRows("srih_positions").find((row) => row.itemId === "PACK-POS-002")!;
    const versions = allRows("srih_positionversions").filter((row) => idOfRow(row, "_srih_position_value") === idOfRow(two, "srih_positionid"));
    const first = versions.find((row) => Number(row.mockSeedForm.srih_versionnumber) === 1)!;
    expect(text(first, "srih_status")).toBe("approved");
    expect(first.mockSeedForm.srih_locked).toBe(true);
    expect(idOfRow(two, "_srih_currentapprovedversion_value")).toBe(idOfRow(first, "srih_positionversionid"));
    const draft = versions.find((row) => Number(row.mockSeedForm.srih_versionnumber) === 2)!;
    expect(text(draft, "srih_status")).toBe("draft");
    const [author] = draft.mockSeedForm.srih_authors as string[];
    expect(users().find((user) => user.hubUserId === author)?.roles).toContain("approver");
  });

  it("syn_chk_15 records the pack version in the seed (2.31.0)", () => {
    expect(configuredPackVersion()).toBe("2.31.0");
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
