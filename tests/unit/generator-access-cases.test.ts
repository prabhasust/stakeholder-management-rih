// T025 (T-GEN-03; FR-005, FR-020): every minimum case of data-model section 11 is in the generated pack. The test
// counts each case in the generated files and names any case that is short, so a gap shows as a named failure.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/derive-seeded-hub-users";
import type { MockSeed, MockSeedItem } from "../../data/synthetic/seed-access";

const COLUMN_PROFILE_ROLES = new Set(["engager", "relationship_owner", "se_lead"]);
const ROLES = ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive", "hub_administrator", "compliance_reviewer", "support_admin"];
const SCOPES = ["network", "retail-facing"] as const;
const LEVELS = ["general", "sensitive", "restricted"] as const;

interface ExpectedLogEntry { eventId: string; action: string; outcome: string; receipt?: string; recordCount?: number }
interface ScriptedEvent { eventId: string; hubUserId: string; operation: string; target: string }
interface Pack {
  users: SeededHubUserEntry[];
  records: MockSeedItem[];
  scriptedEvents: ScriptedEvent[];
  expectedLogEntries: ExpectedLogEntry[];
  /** The sys-001 account ids of kind no_hub_group. */
  noHubGroupAccountIds: string[];
}

function generatedPack(): Pack {
  const identity = (JSON.parse(readFileSync("data/synthetic/seeds/sys-001.json", "utf8")) as MockSeed).records;
  const noHubGroupAccountIds = identity.filter((record) => record.itemKind === "user" && record.accountKind === "no_hub_group").map((record) => String(record.realInterfaceForm.id));
  const users = (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers;
  const records = (JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as MockSeed).records;
  const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as { accessExpectations: { scriptedEvents: ScriptedEvent[]; expectedLogEntries: ExpectedLogEntry[] } };
  return { users, records, scriptedEvents: key.accessExpectations.scriptedEvents, expectedLogEntries: key.accessExpectations.expectedLogEntries, noHubGroupAccountIds };
}

const entitySetOf = (record: MockSeedItem) => String(record.mockSeedForm["@srih.entitySet"] ?? "");
const responsibleOf = (record: MockSeedItem) => record.mockSeedForm._srih_responsibleperson_value as string | undefined;
const holdsOnly = (user: SeededHubUserEntry, scope: string) => user.scopes.length === 1 && user.scopes[0] === scope;
const isCanary = (record: MockSeedItem) => /CANARY-/.test(JSON.stringify(record.mockSeedForm));

/** Each minimum case of data-model section 11 with how many the pack must hold and how many it holds. */
function caseCounts(pack: Pack): Array<{ name: string; atLeast: number; found: number }> {
  const { users, records } = pack;
  const usersWith = (test: (user: SeededHubUserEntry) => boolean) => users.filter(test).length;
  const engagerIds = new Set(users.filter((user) => user.roles.includes("engager")).map((user) => user.hubUserId));
  const userIds = new Set(users.map((user) => user.hubUserId));
  const approverIds = new Set(users.filter((user) => user.roles.includes("approver")).map((user) => user.hubUserId));
  const cases: Array<{ name: string; atLeast: number; found: number }> = [];

  // Users
  for (const role of ROLES) {
    // The relationship owner role is held with engager (SIM 6.2), so "alone" means with no role beyond those two.
    const alone = role === "relationship_owner"
      ? (user: SeededHubUserEntry) => user.roles.length === 2 && user.roles.includes("engager") && user.roles.includes(role)
      : (user: SeededHubUserEntry) => user.roles.length === 1 && user.roles[0] === role;
    cases.push({ name: `role ${role} held alone`, atLeast: 1, found: usersWith(alone) });
  }
  cases.push({ name: "two roles", atLeast: 1, found: usersWith((user) => user.roles.length === 2) });
  cases.push({ name: "network only", atLeast: 1, found: usersWith((user) => holdsOnly(user, "network")) });
  cases.push({ name: "retail-facing only", atLeast: 1, found: usersWith((user) => holdsOnly(user, "retail-facing")) });
  cases.push({ name: "both team scopes", atLeast: 1, found: usersWith((user) => user.scopes.length === 2) });
  for (const scope of SCOPES) for (const level of LEVELS) {
    cases.push({ name: `cleared ${scope} ${level}`, atLeast: 1, found: usersWith((user) => user.clearance[scope] === level) });
  }
  for (const scope of SCOPES) for (const holds of [true, false]) {
    cases.push({ name: `column profile ${holds ? "yes" : "no"} in ${scope}`, atLeast: 1, found: usersWith((user) => user.scopes.includes(scope) && user.holdsColumnProfile === holds) });
  }
  // View but not export: an engager views every business record in scope but exports only their own (FS 2.2).
  cases.push({ name: "view but not export (an engager)", atLeast: 1, found: usersWith((user) => user.roles.includes("engager") && !user.roles.some((role) => ["relationship_owner", "se_lead", "data_steward", "executive", "approver"].includes(role))) });
  cases.push({ name: "hub group with no role", atLeast: 1, found: usersWith((user) => user.roles.length === 0 && user.groupIds.length > 0 && user.personaKey === "board-report-reader") });
  cases.push({ name: "retail-side probe users", atLeast: 3, found: usersWith((user) => user.personaKey === "retail-side-probe-user" && holdsOnly(user, "retail-facing") && user.clearance["retail-facing"] === "general" && user.roles.includes("engager")) });
  cases.push({ name: "column profile follows the roles", atLeast: users.length, found: usersWith((user) => user.holdsColumnProfile === user.roles.some((role) => COLUMN_PROFILE_ROLES.has(role))) });

  // Records
  for (const scope of SCOPES) for (const level of LEVELS) {
    const inCell = records.filter((record) => record.scope === scope && record.sensitivity === level);
    cases.push({ name: `record ${scope} ${level} responsible a seeded engager`, atLeast: 1, found: inCell.filter((record) => engagerIds.has(responsibleOf(record) ?? "")).length });
    cases.push({ name: `record ${scope} ${level} responsible another seeded user`, atLeast: 1, found: inCell.filter((record) => { const id = responsibleOf(record) ?? ""; return userIds.has(id) && !engagerIds.has(id); }).length });
  }
  cases.push({ name: "position version drafted by a seeded approver", atLeast: 1, found: records.filter((record) => entitySetOf(record) === "srih_positionversions" && approverIds.has(String(record.mockSeedForm._srih_submittedby_value ?? ""))).length });
  for (const level of ["sensitive", "restricted"] as const) {
    cases.push({ name: `hub-wide ${level} canary`, atLeast: 1, found: records.filter((record) => record.scope === "hub-wide" && record.sensitivity === level && isCanary(record)).length });
  }
  const noGroupIds = new Set(pack.noHubGroupAccountIds);
  const noGroupEvents = new Set(pack.scriptedEvents.filter((event) => noGroupIds.has(event.hubUserId)).map((event) => event.eventId));
  cases.push({ name: "no_hub_group refusal entry", atLeast: 1, found: pack.expectedLogEntries.filter((entry) => noGroupEvents.has(entry.eventId) && entry.action === "read" && entry.outcome === "refused" && entry.receipt === "role").length });
  // A read of more than 100 logged records in one request: 101 ids in one table and one ring-fenced (scope, level) cell.
  const cellSizes = new Map<string, number>();
  for (const record of records.filter((candidate) => candidate.scope === "retail-facing")) {
    const cell = `${entitySetOf(record)}|${record.sensitivity}`;
    cellSizes.set(cell, (cellSizes.get(cell) ?? 0) + 1);
  }
  cases.push({ name: "101 logged records in one list", atLeast: 101, found: Math.max(0, ...cellSizes.values()) });
  // Exactly the bulk read the pack scripts: the 101 bulk issues plus F-050's two (pack 2.7.0) and F-026's retail-facing
  // accountability issue (pack 2.18.0), so 104. An equality again, so a pack that grows or shrinks the bulk read changes this
  // number on purpose (T043 undoes the `>= 101` loosening). F-022 (pack 2.31.0) adds three open retail-facing issues this reader may
  // open (ML-105, ML-106 and ML-110 of its plan; the restricted retail-facing one, ML-107, is not readable by them), so 107.
  // F-031 (pack 2.32.0, DEC-F031-PACK-01) adds two retail-facing issues this reader may open, so 109.
  // F-045 (pack 2.33.0) adds one open general retail-facing issue, PACK-ISS-80003, which this reader may open too, so 110.
  cases.push({ name: "110-record read in the scripted events", atLeast: 1, found: pack.expectedLogEntries.filter((entry) => entry.action === "read" && entry.recordCount === 110).length });
  const documentIds = new Set(records.filter((record) => entitySetOf(record) === "srih_documents").map((record) => String(record.mockSeedForm.srih_documentid)));
  cases.push({ name: "record with a linked Document", atLeast: 1, found: records.filter((record) => entitySetOf(record) === "srih_links" && documentIds.has(String(record.mockSeedForm._srih_artefact_value))).length });
  return cases;
}

const gapsOf = (pack: Pack) => caseCounts(pack).filter((entry) => entry.found < entry.atLeast).map((entry) => `${entry.name}: ${entry.found} of ${entry.atLeast}`);

describe("T-GEN-03 every minimum case of data-model section 11 is in the pack", () => {
  it("names no short case", () => {
    expect(gapsOf(generatedPack())).toEqual([]);
  });

  it("names the case that is short when a fixture drops it (the count can fail)", () => {
    const pack = generatedPack();
    const withoutProbes = { ...pack, users: pack.users.filter((user) => user.personaKey !== "retail-side-probe-user") };
    expect(gapsOf(withoutProbes)).toEqual(expect.arrayContaining([expect.stringContaining("retail-side probe users")]));
    const withoutApproverDraft = { ...pack, records: pack.records.filter((record) => record.mockSeedForm._srih_submittedby_value === undefined) };
    expect(gapsOf(withoutApproverDraft)).toEqual(expect.arrayContaining([expect.stringContaining("position version drafted by a seeded approver")]));
  });
});
