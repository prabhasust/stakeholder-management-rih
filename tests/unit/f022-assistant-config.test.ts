// F-022 T056 (T-CONF-04; FR-018, FR-035, NFR-004; CR-F022-12): the assistant's reviewed configuration says what the hub's source check enforces: the
// assistant may draw on an approved position and on the current approved version of an approved position only, and lists neither the position
// returns (their comments are for the owner and authors) nor the issue-interaction relation. The file is at 1.1.0 and the changelog's newest
// row carries that version and the file's own SHA-256 (T-CONF-03 still passes). Read from the files, never from the code under test.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

const FILE = "assistant/hub-assistant.configuration.yaml";
const CHANGELOG = "assistant/CHANGELOG.md";
const configuration = () => parse(readFileSync(FILE, "utf8")) as { version: string; knowledge: { dataverse: Array<{ table: string; excludedColumns: string[]; recordFilter: string }> } };
const tableOf = (name: string) => configuration().knowledge.dataverse.find((entry) => entry.table === name);

describe("T-CONF-04 the assistant configuration at 1.1.0 (CR-F022-12)", () => {
  it("fr_018 the file is version 1.1.0", () => {
    expect(configuration().version).toBe("1.1.0");
  });

  it("fr_018 srih_positions is filtered to approved positions only", () => {
    const entry = tableOf("srih_positions");
    expect(entry, "srih_positions is listed").toBeDefined();
    expect(entry!.recordFilter).toMatch(/approved/i);
    expect(entry!.recordFilter).toMatch(/only/i);
    expect(entry!.recordFilter).toMatch(/no (draft|never-approved|retired)|not (a )?(draft|never-approved)/i);
  });

  it("fr_035 srih_positionversions is filtered to the current approved version of an approved position only", () => {
    const entry = tableOf("srih_positionversions");
    expect(entry, "srih_positionversions is listed").toBeDefined();
    expect(entry!.recordFilter).toMatch(/current approved version/i);
    expect(entry!.recordFilter).toMatch(/approved position/i);
    expect(entry!.recordFilter).toMatch(/only/i);
  });

  it("fr_035 neither the position returns nor the issue-interaction relation is a knowledge source", () => {
    const tables = configuration().knowledge.dataverse.map((entry) => entry.table);
    expect(tables).not.toContain("srih_positionreturns");
    expect(tables).not.toContain("srih_issueinteractions");
    expect(tables.length, "the other tables are still listed").toBeGreaterThan(8);
  });

  it("nfr_004 the changelog's newest row is 1.1.0 and carries the file's SHA-256", () => {
    const rows = readFileSync(CHANGELOG, "utf8").split("\n").filter((line) => /^\| \d+\.\d+\.\d+ \|/.test(line));
    const newest = rows[0].split("|").map((cell) => cell.trim());
    expect(newest[1]).toBe("1.1.0");
    expect(newest[4]).toBe(createHash("sha256").update(readFileSync(FILE)).digest("hex"));
    expect(rows.length, "the 1.0.0 row is kept").toBeGreaterThanOrEqual(2);
  });
});
