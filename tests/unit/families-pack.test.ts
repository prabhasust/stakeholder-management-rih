// F-051 T002 (TS-21; FR-029 to FR-031, NFR-003, SC-010; SYN-KEY-01, SYN-SEED-01, SYN-SAF-01): the pack holds every case
// the theme tests need. Each case is worked out from the generated records seed and compared with the families answer key.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { familiesUser, loadFamiliesPlan } from "../../data/synthetic/families-items";
import { buildLocalPack } from "../../data/synthetic/generate-pack";
import { hubUsers, readJsonIfThere, recordsOf, rowsOf } from "../support/register-pack";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";

const KEY_PATH = "data/synthetic/generated/families-answer-key.json";
const SAMPLE_PATH = "data/synthetic/generated/theme-sample.json";
const LOG_PATH = "data/synthetic/generated/families-generation-log.json";

interface Block { total: number; groups: Array<{ typeName: string; count: number }> }
interface Entry { caseId: string; profile: string; kind: string; tests: string[]; expected: Record<string, unknown> }

const entries = () => readJsonIfThere<{ entries: Entry[] }>(KEY_PATH)?.entries ?? [];
const entriesOf = (caseId: string) => entries().filter((entry) => entry.caseId === caseId);
const userOf = (profile: string) =>
  familiesUser(loadFamiliesPlan(), profile as "se-lead", hubUsers() as unknown as SeededHubUserEntry[]);

describe("the families cases of the pack (FR-029)", () => {
  it("builds the answer key and the theme sample byte for byte the same twice", () => {
    const options = { fixedSeed: "2026-12-01", configPath: "data/synthetic/config/pack.json" };
    const first = buildLocalPack(options).families;
    const second = buildLocalPack(options).families;
    expect(canonicalJson(second)).toBe(canonicalJson(first));
    expect(`${canonicalJson(first.answerKey)}\n`).toBe(readFileSync(KEY_PATH, "utf8"));
    expect(`${canonicalJson(first.sample)}\n`).toBe(readFileSync(SAMPLE_PATH, "utf8"));
  }, 120_000);

  it("holds every case, each naming the tests that use it", () => {
    const ids = [
      "FAM-HOME-CLOCK-09", "FAM-HOME-CLOCK-14", "FAM-HOME-CLOCK-19", "FAM-HOME-TILES-MERGED", "FAM-HOME-TILES-ALL",
      "FAM-HOME-ROWS-NONE", "FAM-HOME-ROWS-ALLOWED", "FAM-HOME-ROWS-REFUSED", "FAM-HDRCTL-1", "FAM-ORGTYPE-1", "FAM-ORGTYPE-NONE",
    ];
    expect(ids.filter((caseId) => entriesOf(caseId).length === 0)).toEqual([]);
    expect(entries().filter((entry) => entry.tests.length === 0)).toEqual([]);
  });

  it("has users with different tile sets, one with only 'Find a stakeholder' and one with none", () => {
    const shown = entriesOf("FAM-HOME-TILES-MERGED").map((entry) => (entry.expected.shown as string[]).join(","));
    expect(shown).toContain("find-a-stakeholder");
    expect(shown).toContain("");
  });

  it("greets the greeting user by first name at the three clocks", () => {
    for (const clock of ["09", "14", "19"]) {
      expect(String(entriesOf(`FAM-HOME-CLOCK-${clock}`)[0]?.expected.greeting)).toMatch(/^Good (morning|afternoon|evening), \S+$/);
    }
  });

  it("counts at least three organisation types, one of them 'No type set' people", () => {
    const counts = entriesOf("FAM-ORGTYPE-1").find((entry) => entry.profile === "se-lead")?.expected as { stakeholders: Block; organisations: Block } | undefined;
    expect(counts?.organisations.groups.length).toBeGreaterThanOrEqual(3);
    expect(counts?.stakeholders.groups.map((group) => group.typeName)).toContain("No type set");
  });

  it("holds a person with no organisation, and an archived person and organisation the counts leave out", () => {
    expect(rowsOf("contacts").some((row) => !row._parentcustomerid_value)).toBe(true);
    expect(rowsOf("contacts").some((row) => row.statecode === 1)).toBe(true);
    expect(rowsOf("accounts").some((row) => row.statecode === 1)).toBe(true);
  });

  it("has a user who may open the register but no record, and one with no register role", () => {
    const none = entriesOf("FAM-ORGTYPE-NONE")[0]?.expected as { stakeholders: Block; organisations: Block };
    expect([none?.stakeholders.total, none?.organisations.total]).toEqual([0, 0]);
    expect(entriesOf("FAM-ORGTYPE-1").map((entry) => entry.profile)).not.toContain("no-register");
    expect(userOf("no-register").roles).not.toContain("engager");
  });

  it("gives the access-log user a record above general", () => {
    const user = userOf(loadFamiliesPlan().accessLogProfile);
    const above = recordsOf("contacts").some((record) => record.sensitivity !== "general" && user.scopes.includes(record.scope as "network"));
    expect(above).toBe(true);
  });

  it.each(["srih_interactions", "srih_commitments", "srih_issues", "srih_risks"])("holds a record in %s", (entitySet) => {
    expect(rowsOf(entitySet).length).toBeGreaterThan(0);
  });

  it("marks the sample simulated and logs the order and the WVR-002 authorship", () => {
    const sample = readJsonIfThere<{ simulated: boolean; theme: { cards: unknown[] } }>(SAMPLE_PATH);
    expect(sample?.simulated).toBe(true);
    expect(sample?.theme.cards).toHaveLength(5);
    const log = readJsonIfThere<{ writtenBy: string; entries: Array<{ step: string }> }>(LOG_PATH);
    expect(log?.writtenBy).toContain("WVR-002");
    expect(log?.entries.map((entry) => entry.step)).toEqual(["families-answer-key", "theme-sample"]);
  });
});
