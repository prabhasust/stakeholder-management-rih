// F-008 pack additions: staff accounts, SYS-010 seed items, test inputs, answer key and rebuild (TS-PACK-01 to TS-PACK-09).
// FR-033 to FR-037, NFR-005. Counts are the ones the spec states (research R-13, R-14).
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalJson, hashCanonicalJson } from "../../data/synthetic/canonical-json";
import { createSys010Items, deriveSys010Seed, reconcileSeedWithPack } from "../../data/synthetic/derive-seeds";
import { createAnswerKey, createPackAdditions, createPackItems, packAdditionFiles } from "../../data/synthetic/generate-pack";
import { loadMockSeed } from "../../mocks/shared/seed-loader";
import { reconcileCatalogueSeeds } from "../../data/synthetic/reconcile-seeds";
import type { MockSeed } from "../../data/synthetic/seed-access";
import { createStaffAccounts } from "../../data/synthetic/staff-accounts";
import type { PackItem } from "../../data/synthetic/types";
import { readPackAdditions, validatePackAdditions } from "../../data/synthetic/validate-pack";
import { validatePackSafety } from "../../data/synthetic/validate-safety";
import { validateSchema } from "../support/contract-validator";

const ROLE_LABEL_PATTERN = /^(Support administrator|Approver|Compliance reviewer|Hub administrator|Engager) [1-9]$/;

function readCastNames(): string[] {
  const cast = JSON.parse(readFileSync("data/synthetic/persons/cast.json", "utf8")) as Array<{ inventedName: string }>;
  return cast.flatMap((person) => person.inventedName.split(" "));
}

describe("TS-PACK-08 staff accounts (FR-037, FR-034, SYN-PRN-01, SYN-PRN-03)", () => {
  const staff = createStaffAccounts();

  it("holds eight accounts, each with a directory identifier, persona, scope and simulated marking", () => {
    expect(staff).toHaveLength(8);
    for (const account of staff) {
      expect(account.personId).toMatch(/^STAFF-[A-Z-]+-[0-9]{2}$/);
      expect(account.directoryId).toMatch(/^DIR-[A-Z0-9-]{4,60}$/);
      expect(account.persona).toMatch(/^(ust_support_admin|approver|compliance_reviewer|hub_admin|engager)$/);
      expect(account.scope.length).toBeGreaterThan(0);
      expect(account.simulatedMarking).toBe(true);
    }
    expect(new Set(staff.map((account) => account.personId)).size).toBe(8);
    expect(new Set(staff.map((account) => account.directoryId)).size).toBe(8);
  });

  it("follows the persona counts of research R-13", () => {
    const countOf = (persona: string): number => staff.filter((account) => account.persona === persona).length;
    expect(countOf("ust_support_admin")).toBe(2);
    expect(countOf("approver")).toBe(2);
    expect(countOf("compliance_reviewer")).toBe(1);
    expect(countOf("hub_admin")).toBe(1);
    expect(countOf("engager")).toBe(2);
  });

  it("gives the two UST support administrators no scope by default (SIM 6.2)", () => {
    const supportAdmins = staff.filter((account) => account.persona === "ust_support_admin");
    expect(supportAdmins).toHaveLength(2);
    for (const account of supportAdmins) expect(account.scope).toBe("none");
  });

  it("is role-only: a role label and no personal name (P-F008-01)", () => {
    const castNames = readCastNames();
    for (const account of staff) {
      expect(account.roleLabel).toMatch(ROLE_LABEL_PATTERN);
      for (const name of castNames) expect(JSON.stringify(account)).not.toContain(name);
    }
  });

  it("passes the safety and name screening: no real-style domain, identifier or missing marking", () => {
    expect(validatePackSafety({ items: staff }).reasons).toEqual([]);
  });

  it("is built from fixed values, so two builds are identical and nothing is written by a model (FR-037)", () => {
    expect(createStaffAccounts()).toEqual(createStaffAccounts());
  });
});

// --- TS-PACK-01, TS-PACK-03, TS-PACK-04: the SYS-010 seed ---

interface SeedRecord {
  itemId: string;
  scope: string;
  sensitivity: string;
  responsiblePersonId: string;
  permittedViewers: string[];
  dateOffset: number;
  objectItemId: string;
  actorPersonId?: string;
  operation?: string;
  accessPlant: boolean;
  realInterfaceForm: unknown;
  mockSeedForm: unknown;
  simulatedMarking: boolean;
}

interface SeedFile {
  packId: string;
  packVersion: string;
  records: SeedRecord[];
}

interface PackFile {
  packId: string;
  packVersion: string;
  items: Array<{ itemId: string; kind: string }>;
}

const MOCK_PERSONAS = ["MOCK-TEST-PERSONA", "MOCK-READONLY-PERSONA"];

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

describe("TS-PACK-01, TS-PACK-03, TS-PACK-04 the SYS-010 seed (FR-033, FR-036)", () => {
  const seed = readJson<SeedFile>("data/synthetic/seeds/sys-010.json");
  const pack = readJson<PackFile>("data/synthetic/generated/pack.json");
  const auditRecords = seed.records.filter((record) => record.itemId.startsWith("AUDIT-"));
  const labelRecords = seed.records.filter((record) => record.itemId.startsWith("DOC-LABEL-"));

  it("holds 31 audit events and one label record per document item, and nothing else", () => {
    const documentItems = pack.items.filter((item) => item.kind === "document");
    expect(auditRecords).toHaveLength(31);
    expect(auditRecords.map((record) => record.itemId)).toEqual(
      Array.from({ length: 31 }, (_, index) => `AUDIT-${String(index + 1).padStart(3, "0")}`),
    );
    expect(labelRecords).toHaveLength(documentItems.length);
    expect(seed.records).toHaveLength(auditRecords.length + labelRecords.length);
  });

  it("gives the audit events the operation counts of research R-14", () => {
    const countOf = (operation: string): number => auditRecords.filter((record) => record.operation === operation).length;
    expect(countOf("read")).toBe(18);
    expect(countOf("change")).toBe(6);
    expect(countOf("export")).toBe(3);
    expect(countOf("permission_change")).toBe(2);
    expect(countOf("admin_action")).toBe(2);
    const staffIds = createStaffAccounts().map((account) => account.personId);
    for (const record of auditRecords) expect(staffIds).toContain(record.actorPersonId);
  });

  it("gives every item scope, sensitivity, responsible person and permitted viewers (SYN-SEED-02)", () => {
    for (const record of seed.records) {
      expect(record.scope.length).toBeGreaterThan(0);
      expect(["general", "sensitive", "restricted"]).toContain(record.sensitivity);
      expect(record.responsiblePersonId.length).toBeGreaterThan(0);
      expect(record.permittedViewers.length).toBeGreaterThan(0);
    }
  });

  it("records the pack version it was built from (SYN-SEED-04)", () => {
    expect(seed.packId).toBe(pack.packId);
    expect(seed.packVersion).toBe(pack.packVersion);
  });

  it("keeps dates as whole-minute offsets from T and holds no calendar date (SYN-TIM-01, SYN-SEED-03)", () => {
    for (const record of seed.records) expect(Number.isInteger(record.dateOffset)).toBe(true);
    expect(JSON.stringify(seed)).not.toMatch(/\d{4}-\d{2}-\d{2}/);
  });

  it("holds no item that is not in the pack: every item points at a pack item (SYN-SEED-05)", () => {
    const packIds = new Set(pack.items.map((item) => item.itemId));
    for (const record of seed.records) expect(packIds.has(record.objectItemId)).toBe(true);
    expect(seed.records.some((record) => record.itemId.startsWith("FAULT-"))).toBe(false);
  });

  it("holds exactly 20 access plants, each seen by one mock persona and not the other (SIM-MCK-15)", () => {
    const plants = seed.records.filter((record) => record.accessPlant);
    expect(plants).toHaveLength(20);
    for (const record of plants) {
      const viewersAmongMocks = record.permittedViewers.filter((viewer) => MOCK_PERSONAS.includes(viewer));
      expect(viewersAmongMocks).toHaveLength(1);
    }
    for (const record of seed.records.filter((item) => !item.accessPlant)) {
      expect([...record.permittedViewers].sort()).toEqual([...MOCK_PERSONAS].sort());
    }
  });

  it("has the same content and expected result in the real-interface form and the seed form (SYN-CHK-16)", () => {
    for (const record of seed.records) {
      expect(record.simulatedMarking).toBe(true);
      expect(record.realInterfaceForm).toEqual(record.mockSeedForm);
    }
  });

  it("is reconciled against the audit-event and document-label item set (SYN-CHK-15)", () => {
    const expected = JSON.parse(canonicalJson(createSys010Items(createPackItems()))) as PackItem[];
    const reconciled = reconcileSeedWithPack(
      { packId: pack.packId, packVersion: pack.packVersion, items: expected },
      seed as unknown as MockSeed,
    );
    expect(reconciled).toBe(true);
    const seedPaths = readdirSync("data/synthetic/seeds").map((name) => `data/synthetic/seeds/${name}`);
    expect(reconcileCatalogueSeeds("governance/semantics/integration-catalogue.yaml", seedPaths).isReconciled).toBe(true);
  });
});

// --- TS-PACK-05, TS-PACK-06, TS-PACK-07: test inputs, fault fixtures, answer key ---

interface InputEvent {
  time: string;
  type: string;
  user: string;
  sensitivity: string;
  detail: string;
}

interface SecurityEventInput {
  inputId: string;
  userStory: string;
  settings?: { exportAlertThresholdRows: number };
  events: InputEvent[];
  expectedAlerts: string[];
}

interface ElevationInput {
  inputId: string;
  userStory: string;
  requesterPersonId: string;
  request: { role: string; reason: string; minutes: number };
  approverPersonId?: string;
  approvalOffsetMinutes?: number;
  endEarlyOffsetMinutes?: number;
  pamFault: string;
  siemFault: string;
  expectedOutcome: string;
  expectedRefusalCode?: string;
  expectedSteps: string[];
  expectedActiveWindowMinutes?: [number, number];
  expectedRefusedAttemptEvents?: number;
}

interface GroupSetup {
  approverGroupId: string;
  approverMembers: string[];
  supportGroupId: string;
  supportMembers: string[];
}

interface FaultFixture {
  fixtureId: string;
  mock: string;
  kind: string;
}

interface AnswerKeyEntry {
  itemId: string;
  seededBackends: string[];
  expectedConnectorResults: Array<{ test: string; expected: string }>;
}

const SECURITY_MONITORING_CONTRACT = "specs/008-audit-labels-security-monitoring/contracts/security-monitoring-mock.openapi.yaml";
const TEN_EVENT_TYPES = [
  "signin", "record.read", "record.change", "record.export", "access.denied",
  "permission.change", "admin.action", "privilege.elevated", "ai.query", "flow.failed",
];

function detailValue(event: InputEvent, key: string): string | undefined {
  return event.detail.split(";").map((pair) => pair.split("=")).find(([name]) => name === key)?.[1];
}

function secondsBetweenFirstAndLast(events: readonly InputEvent[]): number {
  const times = events.map((event) => Date.parse(event.time));
  return (Math.max(...times) - Math.min(...times)) / 1000;
}

describe("TS-PACK-05 the monitoring and privileged access mocks have no seed, only test inputs (FR-034)", () => {
  const securityInputs = readJson<{ securityEventInputs: SecurityEventInput[] }>("data/synthetic/inputs/sys-011-events.json").securityEventInputs;
  const requestFile = readJson<{ groupSetup: GroupSetup; elevationScenarioInputs: ElevationInput[] }>("data/synthetic/inputs/sys-012-requests.json");
  const elevationInputs = requestFile.elevationScenarioInputs;
  const inputWith = (predicate: (input: SecurityEventInput) => boolean): SecurityEventInput | undefined => securityInputs.find(predicate);
  const exportRows = (input: SecurityEventInput): number => Number(detailValue(input.events[0], "rows"));

  it("has no seed file for SYS-011 or SYS-012", () => {
    const seedNames = readdirSync("data/synthetic/seeds");
    expect(seedNames).not.toContain("sys-011.json");
    expect(seedNames).not.toContain("sys-012.json");
  });

  it("holds events that match the SecurityEvent contract, with the hub as source", () => {
    for (const input of securityInputs) {
      for (const event of input.events) {
        expect(validateSchema(SECURITY_MONITORING_CONTRACT, "SecurityEvent", event), input.inputId).toEqual([]);
        expect((event as unknown as { source: string }).source).toBe("srih-hub");
      }
    }
  });

  it("covers all ten event types", () => {
    const typesCovered = new Set(securityInputs.flatMap((input) => input.events.map((event) => event.type)));
    expect([...typesCovered].sort()).toEqual([...TEN_EVENT_TYPES].sort());
    for (const type of TEN_EVENT_TYPES) {
      expect(securityInputs.some((input) => input.userStory === "US2-1" && input.events.length === 1 && input.events[0].type === type)).toBe(true);
    }
  });

  it("covers the export threshold at 501 and 500 rows, and at 1,001 and 501 rows with a setting of 1,000 (US2-5)", () => {
    const exports = securityInputs.filter((input) => input.userStory === "US2-5");
    const byCase = (rows: number, threshold: number | undefined): SecurityEventInput | undefined =>
      exports.find((input) => exportRows(input) === rows && input.settings?.exportAlertThresholdRows === threshold);
    expect(byCase(501, undefined)?.expectedAlerts).toEqual(["mass_export"]);
    expect(byCase(500, undefined)?.expectedAlerts).toEqual([]);
    expect(byCase(501, 1000)?.expectedAlerts).toEqual([]);
    expect(byCase(1001, 1000)?.expectedAlerts).toEqual(["mass_export"]);
  });

  it("covers five denials in ten minutes, four, and five over more than ten minutes (US2-6)", () => {
    const denials = securityInputs.filter((input) => input.userStory === "US2-6");
    const five = denials.filter((input) => input.events.length === 5);
    const fiveInWindow = five.find((input) => secondsBetweenFirstAndLast(input.events) <= 600);
    const fiveSpread = five.find((input) => secondsBetweenFirstAndLast(input.events) > 600);
    const four = denials.find((input) => input.events.length === 4);
    expect(fiveInWindow?.expectedAlerts).toEqual(["repeated_denials"]);
    expect(fiveSpread?.expectedAlerts).toEqual([]);
    expect(four?.expectedAlerts).toEqual([]);
    for (const input of denials) {
      expect(new Set(input.events.map((event) => event.user)).size).toBe(1);
      expect(input.events.every((event) => event.type === "access.denied")).toBe(true);
    }
  });

  it("covers the four single-event alerts together and the four negative cases (US2-7, US2-12)", () => {
    const together = inputWith((input) => input.userStory === "US2-7");
    expect([...(together?.expectedAlerts ?? [])].sort()).toEqual(
      ["admin_restricted_read", "ai_permission_test_failure", "flow_failure", "privilege_elevation"],
    );
    const negatives = securityInputs.filter((input) => input.userStory === "US2-12");
    expect(negatives).toHaveLength(4);
    for (const input of negatives) {
      expect(input.events).toHaveLength(1);
      expect(input.expectedAlerts).toEqual([]);
    }
    const typesOfNegatives = negatives.map((input) => input.events[0].type).sort();
    expect(typesOfNegatives).toEqual(["ai.query", "privilege.elevated", "record.read", "record.read"]);
  });

  it("holds at least 18 elevation inputs covering every US1 outcome and every hub refusal code", () => {
    expect(elevationInputs.length).toBeGreaterThanOrEqual(18);
    const outcomes = new Set(elevationInputs.map((input) => input.expectedOutcome));
    expect([...outcomes].sort()).toEqual(
      ["approval_refused_by_hub", "approved", "awaiting_approval", "lapsed", "refused", "refused_at_submission"],
    );
    const codes = new Set(elevationInputs.map((input) => input.expectedRefusalCode).filter(Boolean));
    for (const code of [
      "role_not_on_list", "over_maximum", "approver_in_support_group",
      "approver_not_in_approver_group", "approver_is_requester", "approval_after_lapse",
    ]) {
      expect(codes.has(code), code).toBe(true);
    }
    const faults = new Set(elevationInputs.map((input) => input.pamFault));
    for (const fault of ["none", "approval_never_arrives", "removal_fails", "approval_check_off"]) expect(faults.has(fault)).toBe(true);
    expect(elevationInputs.some((input) => input.siemFault === "down")).toBe(true);
  });

  it("gives each approved elevation an active window that matches its minutes (US1-4, US1-15)", () => {
    const approved = elevationInputs.filter((input) => input.expectedOutcome === "approved");
    expect(approved.length).toBeGreaterThan(0);
    for (const input of approved) {
      const [start, end] = input.expectedActiveWindowMinutes ?? [0, 0];
      expect(start, input.inputId).toBe(input.approvalOffsetMinutes);
      expect(end, input.inputId).toBe(input.endEarlyOffsetMinutes ?? (input.approvalOffsetMinutes ?? 0) + input.request.minutes);
    }
    const lateAtMinuteFifty = elevationInputs.find((input) => input.userStory === "US1-15" && input.approvalOffsetMinutes === 50);
    expect(lateAtMinuteFifty?.expectedActiveWindowMinutes).toEqual([50, 110]);
  });

  it("sets up the two groups from the staff accounts, with one approver also in the support group", () => {
    const staff = createStaffAccounts();
    const directoryIdOf = (personId: string): string | undefined => staff.find((account) => account.personId === personId)?.directoryId;
    const approvers = staff.filter((account) => account.persona === "approver").map((account) => account.directoryId);
    const supportAdmins = staff.filter((account) => account.persona === "ust_support_admin").map((account) => account.directoryId);
    expect(requestFile.groupSetup.approverMembers).toEqual(approvers);
    expect(requestFile.groupSetup.supportMembers).toEqual(expect.arrayContaining(supportAdmins));
    expect(requestFile.groupSetup.supportMembers.filter((member) => approvers.includes(member))).toHaveLength(1);
    for (const input of elevationInputs) {
      expect(directoryIdOf(input.requesterPersonId), input.inputId).toBeDefined();
      if (input.approverPersonId) expect(directoryIdOf(input.approverPersonId), input.inputId).toBeDefined();
    }
  });
});

describe("TS-PACK-06 the answer key records backends and expected results (FR-035, SYN-KEY-04, SYN-KEY-06)", () => {
  const answerKey = readJson<AnswerKeyEntry[]>("data/synthetic/answer-key/answer-key.json");
  const entryFor = (itemId: string): AnswerKeyEntry | undefined => answerKey.find((entry) => entry.itemId === itemId);
  const seed = readJson<SeedFile>("data/synthetic/seeds/sys-010.json");
  const securityInputs = readJson<{ securityEventInputs: Array<{ inputId: string }> }>("data/synthetic/inputs/sys-011-events.json").securityEventInputs;
  const elevationInputs = readJson<{ elevationScenarioInputs: Array<{ inputId: string }> }>("data/synthetic/inputs/sys-012-requests.json").elevationScenarioInputs;

  it("has an entry for every seed item with SYS-010 as its backend and a test result", () => {
    for (const record of seed.records) {
      const entry = entryFor(record.itemId);
      expect(entry?.seededBackends, record.itemId).toEqual(["SYS-010"]);
      expect(entry?.expectedConnectorResults.length, record.itemId).toBeGreaterThan(0);
    }
  });

  it("has an entry for every monitoring and privileged access input with no seeded backend", () => {
    for (const { inputId } of [...securityInputs, ...elevationInputs]) {
      const entry = entryFor(inputId);
      expect(entry?.seededBackends, inputId).toEqual([]);
      expect(entry?.expectedConnectorResults.length, inputId).toBeGreaterThan(0);
      for (const result of entry?.expectedConnectorResults ?? []) {
        expect(result.test.length).toBeGreaterThan(0);
        expect(result.expected.length).toBeGreaterThan(0);
      }
    }
  });

  it("is under no product path and is not read by the hub", () => {
    for (const productFolder of ["apps", "packages", "services", "connectors"]) {
      for (const file of readdirSync(productFolder, { recursive: true, encoding: "utf8" })) {
        const path = `${productFolder}/${file}`;
        if (!/\.(ts|tsx|js|json|md)$/.test(path)) continue;
        expect(readFileSync(path, "utf8"), path).not.toContain("answer-key");
      }
    }
  });
});

describe("TS-PACK-07 fault fixtures and counts (FR-036, SYN-CHK-19, SC-007)", () => {
  const fixtures = readJson<FaultFixture[]>("data/synthetic/answer-key/faults.json");

  it("holds exactly two fixtures per mock, one duplicate and one malformed, with the agreed identifiers", () => {
    expect(fixtures.map((fixture) => fixture.fixtureId).sort()).toEqual([
      "FAULT-SYS-010-BAD", "FAULT-SYS-010-DUP", "FAULT-SYS-011-BAD",
      "FAULT-SYS-011-DUP", "FAULT-SYS-012-BAD", "FAULT-SYS-012-DUP",
    ]);
    for (const mock of ["sys-010", "sys-011", "sys-012"]) {
      const ofMock = fixtures.filter((fixture) => fixture.mock === mock);
      expect(ofMock.map((fixture) => fixture.kind).sort()).toEqual(["duplicate", "malformed"]);
    }
  });

  it("keeps the fixtures out of the seed and out of the volume counts", () => {
    const seedText = readFileSync("data/synthetic/seeds/sys-010.json", "utf8");
    const inputText = readFileSync("data/synthetic/inputs/sys-011-events.json", "utf8")
      + readFileSync("data/synthetic/inputs/sys-012-requests.json", "utf8");
    expect(seedText + inputText).not.toContain("FAULT-");
  });

  it("is checked by the pack validator: counts, simulated markings and the schema (T036)", () => {
    const additions = readPackAdditions("data/synthetic/generated");
    expect(validatePackAdditions(additions)).toEqual([]);
    expect(validatePackAdditions({ ...additions, auditEventItems: additions.auditEventItems.slice(1) }).join(" ")).toContain("31 audit events");
    expect(validatePackAdditions({ ...additions, staffAccounts: additions.staffAccounts.slice(1) }).join(" ")).toContain("8 staff accounts");
    expect(validatePackAdditions({ ...additions, faultFixtures: additions.faultFixtures.slice(1) }).join(" ")).toContain("2 fault fixtures");
    const unmarked = { ...additions.auditEventItems[0], simulatedMarking: false } as unknown as typeof additions.auditEventItems[number];
    expect(validatePackAdditions({ ...additions, auditEventItems: [unmarked, ...additions.auditEventItems.slice(1)] }).join(" ")).toContain("simulated");
    const lessPlants = additions.auditEventItems.map((item) => ({ ...item, accessPlant: false }));
    expect(validatePackAdditions({ ...additions, auditEventItems: lessPlants }).join(" ")).toContain("20 access plants");
  });
});

// --- TS-PACK-09, TS-PACK-02: rebuild and pack version ---

describe("TS-PACK-09 two builds from the same configuration and seed are byte-identical (NFR-005, SYN-PRN-07)", () => {
  const config = readJson<{ packId: string; packVersion: string; fixedSeed: string }>("data/synthetic/config/pack.json");
  const buildPack = (): { packId: string; packVersion: string; fixedSeed: string; items: PackItem[] } => ({
    packId: config.packId,
    packVersion: config.packVersion,
    fixedSeed: config.fixedSeed,
    items: createPackItems(),
  });
  const render = (value: unknown): string => `${canonicalJson(value)}\n`;

  it("gives the same additions, files and seed on every build", () => {
    const first = buildPack();
    const second = buildPack();
    const firstAdditions = createPackAdditions(first);
    const secondAdditions = createPackAdditions(second);
    expect(render(firstAdditions)).toBe(render(secondAdditions));
    expect(packAdditionFiles(firstAdditions, "out").map((file) => render(file.value)))
      .toEqual(packAdditionFiles(secondAdditions, "out").map((file) => render(file.value)));
    expect(render(deriveSys010Seed(first.packId, first.packVersion, createSys010Items(first.items))))
      .toBe(render(deriveSys010Seed(second.packId, second.packVersion, createSys010Items(second.items))));
  });

  it("matches the files the generator wrote to disk, byte for byte", () => {
    const pack = buildPack();
    const additions = createPackAdditions(pack);
    for (const file of packAdditionFiles(additions, "data/synthetic/generated")) {
      expect(readFileSync(file.path, "utf8"), file.path).toBe(render(file.value));
    }
    const seed = deriveSys010Seed(pack.packId, pack.packVersion, createSys010Items(pack.items));
    expect(readFileSync("data/synthetic/seeds/sys-010.json", "utf8")).toBe(render(seed));
    expect(readFileSync("data/synthetic/answer-key/answer-key.json", "utf8"))
      .toBe(render([...createAnswerKey(pack.items), ...additions.answerKeyEntries]));
  });

  it("uses no clock or random value, so the same inputs give the same hash (FR-037)", () => {
    const pack = buildPack();
    expect(hashCanonicalJson(createPackAdditions(pack))).toBe(hashCanonicalJson(createPackAdditions(pack)));
  });
});

describe("TS-PACK-02 a seed built from another pack version is refused at mock start (SYN-SEED-04)", () => {
  const { packVersion } = readJson<{ packVersion: string }>("data/synthetic/config/pack.json");

  it("loads the seed when the version matches", () => {
    expect(loadMockSeed("sys-010", { expectedPackVersion: packVersion }).packVersion).toBe(packVersion);
  });

  it("refuses the seed when the mock expects another version", () => {
    expect(() => loadMockSeed("sys-010", { expectedPackVersion: "9.9.9" })).toThrow("another pack version");
  });
});
