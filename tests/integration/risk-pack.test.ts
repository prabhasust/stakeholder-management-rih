// T013 (TS-33; FR-026, FR-028, FR-029, NFR-SEC-D07, SIM-DAT-01, SIM-DAT-03, SIM-DAT-06, SIM-DAT-08, SYN-CHK-02,
// SYN-CHK-04, SYN-CHK-08, SYN-CHK-11, SYN-CHK-15, SYN-CHK-16, SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10,
// SYN-SEED-01, SYN-SEED-04, SYN-TIM-01, SYN-PRN-07): the pack holds every F-023 case, checked on the generated records
// seed itself.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { loadAccountabilityPlan } from "../../data/synthetic/accountability-layout";
import { createRiskItems } from "../../data/synthetic/risk-items";
import { validatePackSafety } from "../../data/synthetic/validate-safety";
import { PACK_VERSION } from "../helpers/pack-version";
import { hubUsers, maySee, PATHS, readJsonIfThere, recordsOf, recordsSeed, rowsOf, scopeOf, sensitivityOf, type Row } from "../support/register-pack";

/** The commit F-023 was built on, whose records seed holds the 18 risks of earlier features. */
const BASE_COMMIT = "dafa433";
const NAMED_CASES = [
  "RSK-ESC-ELT", "RSK-ESC-BOARD", "RSK-ESC-RECENT", "RSK-READY", "RSK-CLEARED", "RSK-TWICE", "RSK-CLOSED", "RSK-SOFTDEL",
  "RSK-ARCHIVED", "RSK-RETIRED-CAT", "RSK-OWNER-CHANGED", "RSK-OWN-ENGAGER", "RSK-OWN-RELOWNER", "RSK-OWN-SELEAD",
  "RSK-OWN-STEWARD", "RSK-CANARY",
];
const T = Date.UTC(2026, 11, 1);
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
const ARCHIVED = 1;

interface KeyEntry { caseId: string; page: { riskId?: string }; outcomes: Array<{ attempt: string; allowed: boolean; refusal?: string; field?: string; input?: Record<string, unknown> }> }
const key = () => readJsonIfThere<{ entries: KeyEntry[] }>("data/synthetic/answer-key/risk-answer-key.json");

/** The risk the answer key names for a case. */
function riskOf(caseId: string): Row {
  const riskId = key()?.entries.find((entry) => entry.caseId === caseId && entry.page.riskId)?.page.riskId;
  const row = rowsOf("srih_risks").find((candidate) => candidate.srih_riskid === riskId);
  expect(row, `${caseId} is in the records seed`).toBeDefined();
  return row!;
}

const newRiskRecords = () => recordsOf("srih_risks").filter((record) => /^PACK-RSK-7\d{3}$/.test(record.itemId));
const matrixRisks = () => newRiskRecords().filter((record) => Number(record.itemId.slice(-4)) <= 7025).map((record) => record.mockSeedForm);
const settingValue = <Value>(settingKey: string): Value => JSON.parse(String(rowsOf("srih_settings").find((row) => row.srih_key === settingKey)?.srih_value ?? "null")) as Value;
const categoryRows = () => {
  const parent = rowsOf("srih_categories").find((row) => row.srih_name === "Risk category");
  return rowsOf("srih_categories").filter((row) => row._srih_parent_value === parent?.srih_categoryid);
};

describe("T013 the risks of the pack (FR-026 items 2 to 4)", () => {
  it("fr_026 holds exactly 25 matrix risks, one in each cell, across both scopes and every level", () => {
    const rows = matrixRisks();
    expect(rows).toHaveLength(25);
    expect(new Set(rows.map((row) => `${row.srih_likelihood}x${row.srih_consequence}`)).size).toBe(25);
    expect(new Set(rows.map(scopeOf))).toEqual(new Set(["network", "retail-facing"]));
    expect(new Set(rows.map(sensitivityOf))).toEqual(new Set(["general", "sensitive", "restricted"]));
    const retired = categoryRows().filter((row) => row.srih_active === false).map((row) => row.srih_categoryid);
    for (const row of rows) {
      expect([row.srih_escalated, row.srih_status, row.statecode]).toEqual([false, "open", 0]);
      expect(retired).not.toContain(row._srih_category_value);
    }
  });

  it("fr_026 holds the 16 named risks, 59 risks in all, exactly 3 of them escalated (and F-026's own escalated risk)", () => {
    const ids = new Set(NAMED_CASES.map((caseId) => riskOf(caseId).srih_riskid));
    expect(ids.size).toBe(16);
    expect(newRiskRecords()).toHaveLength(41);
    // F-026 adds 6 risks of its own (accountability-plan.json): 65 = 59 + 6 at pack 2.17.0.
    expect(rowsOf("srih_risks")).toHaveLength(65);
    const escalated = rowsOf("srih_risks").filter((row) => row.srih_escalated === true);
    // The escalated risks of F-026 are the plan's `escalated` cases (ACV-RSK-ESC), found by their plan title.
    const accountabilityTitles = new Set(loadAccountabilityPlan().cases.filter((one) => one.type === "risk" && one.escalated).map((one) => one.title));
    const accountabilityEscalated = escalated.filter((row) => accountabilityTitles.has(String(row.srih_title)));
    expect(accountabilityEscalated).toHaveLength(accountabilityTitles.size);
    expect(escalated.filter((row) => !accountabilityEscalated.includes(row)).map((row) => row.srih_riskid).sort())
      .toEqual(["RSK-ESC-ELT", "RSK-ESC-BOARD", "RSK-ESC-RECENT"].map((caseId) => riskOf(caseId).srih_riskid).sort());
    expect(new Set(escalated.map((row) => row.srih_escalatedto))).toEqual(new Set(["elt", "board"]));
    for (const row of escalated) expect(row._srih_escalatedby_value && row.srih_escalatedon).toBeTruthy();
  });

  it("fr_026 only RSK-ESC-RECENT was escalated in the 7 days before T", () => {
    const recent = riskOf("RSK-ESC-RECENT").srih_riskid;
    const sets = rowsOf("srih_riskescalations").filter((row) => row.srih_entrytype === "set");
    expect(sets.length).toBeGreaterThan(3);
    for (const row of sets) {
      const within = T - Date.parse(String(row.srih_actedon)) <= SEVEN_DAYS;
      expect(within, String(row.srih_riskescalationid)).toBe(row._srih_risk_value === recent);
    }
    // One event for each time the flag was set (contracts/escalation-event.md, E-1).
    expect(rowsOf("srih_escalationevents")).toHaveLength(sets.length);
  });

  it("fr_026 the named states hold: closed, archived, retired category, canary, and history on the first three", () => {
    expect(riskOf("RSK-CLOSED").srih_status).toBe("closed");
    expect([riskOf("RSK-SOFTDEL").statecode, riskOf("RSK-ARCHIVED").statecode]).toEqual([ARCHIVED, ARCHIVED]);
    const retired = categoryRows().filter((row) => row.srih_active === false).map((row) => row.srih_categoryid);
    expect(retired).toContain(riskOf("RSK-RETIRED-CAT")._srih_category_value);
    const canary = riskOf("RSK-CANARY");
    expect([scopeOf(canary), String(canary.srih_title)]).toEqual(["retail-facing", expect.stringContaining("plum lighthouse register 0141")]);
    for (const caseId of ["RSK-CLOSED", "RSK-SOFTDEL", "RSK-ARCHIVED"]) {
      const riskId = riskOf(caseId).srih_riskid;
      expect(rowsOf("srih_links").filter((row) => row._srih_artefact_value === riskId).length, caseId).toBeGreaterThan(0);
      expect(rowsOf("srih_riskescalations").filter((row) => row._srih_risk_value === riskId).length, caseId).toBeGreaterThan(0);
    }
  });

  it("fr_026 the 18 risks of earlier features are unchanged", () => {
    const before = JSON.parse(execFileSync("git", ["show", `${BASE_COMMIT}:${PATHS.recordsSeed}`], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })) as ReturnType<typeof recordsSeed>;
    const earlier = rowsOf("srih_risks", before);
    expect(earlier).toHaveLength(18);
    const now = new Map(rowsOf("srih_risks").map((row) => [row.srih_riskid, row]));
    for (const row of earlier) expect(now.get(row.srih_riskid)).toEqual(row);
  });
});

describe("T013 settings, links and refusal inputs (FR-026 items 1 and 5 to 8)", () => {
  it("fr_026 the matrix gives all 25 cells a band and uses all three colour levels", () => {
    const matrix = settingValue<{ bands: Array<{ id: string; colourLevel: string }>; cells: Array<{ band: string | null }> }>("risks.matrix");
    expect(matrix.cells).toHaveLength(25);
    expect(matrix.cells.every((cell) => matrix.bands.some((band) => band.id === cell.band))).toBe(true);
    expect(new Set(matrix.bands.map((band) => band.colourLevel))).toEqual(new Set(["green", "amber", "red"]));
  });

  it("fr_026 each contact list has a user who may open every escalated risk and one who may not", () => {
    const escalated = rowsOf("srih_risks").filter((row) => row.srih_escalated === true);
    const users = new Map(hubUsers().map((user) => [user.hubUserId, user]));
    for (const level of ["elt", "board"]) {
      const contacts = settingValue<{ contacts: string[] }>(`risks.escalationContacts.${level}`).contacts.map((id) => users.get(id)!);
      expect(contacts.some((user) => escalated.every((row) => maySee(user, row))), level).toBe(true);
      expect(contacts.some((user) => !escalated.every((row) => maySee(user, row))), level).toBe(true);
    }
  });

  it("fr_026 risk links use roles of both sides, a retired role, and records some users may not open", () => {
    const riskIds = new Set(rowsOf("srih_risks").map((row) => row.srih_riskid));
    const links = rowsOf("srih_links").filter((row) => riskIds.has(row._srih_artefact_value));
    const roles = new Map(rowsOf("srih_roles").map((row) => [row.srih_roleid, row]));
    expect(new Set(links.map((link) => link._srih_role_value)).size).toBeGreaterThan(1);
    expect(new Set(links.map((link) => roles.get(link._srih_role_value)?.srih_side))).toEqual(new Set(["stakeholder", "client"]));
    expect(links.some((link) => roles.get(link._srih_role_value)?.srih_active === false)).toBe(true);
    const generalUser = hubUsers().find((user) => user.roles.join() === "engager" && user.clearance.network === "general")!;
    const people = new Map(rowsOf("contacts").map((row) => [row.contactid, row]));
    expect(links.some((link) => !maySee(generalUser, people.get(link._srih_person_value)!))).toBe(true);
    const issues = new Map(rowsOf("srih_issues").map((row) => [row.srih_issueid, row]));
    const relatedIssues = rowsOf("srih_riskrelations").filter((row) => row.srih_relatedtable === "srih_issue");
    expect(relatedIssues.some((row) => !maySee(generalUser, issues.get(row.srih_relatedrecord)!))).toBe(true);
  });

  it("fr_026 holds the owner and validation inputs that must be refused, and the empty save that must not", () => {
    const outcomes = (item: number) => key()?.entries.filter((entry) => entry.caseId.startsWith(`RSK-${item}-`)).flatMap((entry) => entry.outcomes) ?? [];
    const users = new Map(hubUsers().map((user) => [user.hubUserId, user]));
    const refusedOwnerRoles = outcomes(7).filter((outcome) => outcome.refusal === "owner_cannot_own").map((outcome) => users.get(String(outcome.input?.owner))?.roles.join());
    expect(refusedOwnerRoles).toEqual(expect.arrayContaining(["executive", "approver", "relationship_owner"]));
    const validation = outcomes(8);
    const values = (field: string) => validation.filter((outcome) => !outcome.allowed && outcome.field === field).map((outcome) => outcome.input?.[field]);
    expect(values("likelihood")).toEqual(expect.arrayContaining([0, 6]));
    expect(values("consequence")).toEqual(expect.arrayContaining([0, 6]));
    expect(values("title")).toContain("");
    expect(values("category").length).toBeGreaterThan(0);
    expect(validation.some((outcome) => outcome.allowed && outcome.input?.description === "" && outcome.input?.actions === "")).toBe(true);
  });
});

describe("T013 the pack's safety and repeatability (FR-028, FR-029)", () => {
  it("fr_028 two builds are identical and the seed records the pack version", () => {
    const first = createRiskItems();
    expect(first.length).toBeGreaterThan(41);
    expect(canonicalJson(createRiskItems())).toBe(canonicalJson(first));
    expect(recordsSeed().packVersion).toBe(PACK_VERSION);
    const seeded = new Map(recordsSeed().records.map((record) => [record.itemId, record]));
    for (const item of first) expect(canonicalJson(seeded.get(item.itemId)?.mockSeedForm), item.itemId).toBe(canonicalJson(item.mockSeedForm));
  });

  it("fr_029 every new item is marked simulated, safe, and recorded in the writing audit under WVR-002", () => {
    const items = createRiskItems();
    const pack = JSON.parse(readFileSync(PATHS.pack, "utf8")) as { syntheticPersons: never[] };
    expect(validatePackSafety({ items, syntheticPersons: pack.syntheticPersons, texts: [JSON.stringify(items)] }).reasons).toEqual([]);
    expect(items.every((item) => item.simulatedMarking === true)).toBe(true);
    // The new rows hold no email address at all, so no domain other than the simulation ones can appear.
    expect(JSON.stringify(items)).not.toMatch(/[\w.]+@[\w-]+\.\w+/);
    const audit = JSON.parse(readFileSync(PATHS.writingAudit, "utf8")) as Array<{ itemId: string; safetyDecisionIds: string[] }>;
    const audited = new Map(audit.map((record) => [record.itemId, record]));
    for (const item of items) expect(audited.get(item.itemId)?.safetyDecisionIds, item.itemId).toContain("WVR-002");
    expect(audited.has("data/synthetic/config/risk-plan.json")).toBe(true);
  });

  it("fr_029 the generation log records the answer key before the items", () => {
    const log = readJsonIfThere<{ packVersion: string; entries: Array<{ step: string; order: number }> }>("data/synthetic/generated/risk-generation-log.json");
    expect(log?.packVersion).toBe(PACK_VERSION);
    expect(log?.entries.map((entry) => [entry.step, entry.order])).toEqual([["risk-answer-key", 1], ["risk-items", 2]]);
  });
});
