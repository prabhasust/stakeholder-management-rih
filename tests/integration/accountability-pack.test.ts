// F-026 T004 (TS-16; FR-018, FR-020, NFR-SEC-D07, SIM-DAT-01, SIM-DAT-03, SIM-DAT-06, SIM-DAT-08, SYN-CHK-02, SYN-CHK-04,
// SYN-CHK-08, SYN-CHK-11, SYN-CHK-15, SYN-CHK-16, SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-SEED-01, SYN-SEED-04,
// SYN-TIM-01, SYN-PRN-07): the pack holds the 22 accountability cases of data-model.md section 11, checked on the generated
// records seed itself, and every earlier item is as it was. Written first: it fails until T006 to T010 build the plan, the
// layout, the items and the seed.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isActivityRow } from "../../data/synthetic/activity-items";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { layoutAccountability, type LaidCase } from "../../data/synthetic/accountability-layout";
import { createAccountabilityItems } from "../../data/synthetic/accountability-items";
import { validatePackSafety } from "../../data/synthetic/validate-safety";
import { PACK_VERSION } from "../helpers/pack-version";
import { isBriefingItem } from "../support/briefing-pack";
import { withoutF022Changes } from "../support/f022-earlier-rows";
import { withoutF033Changes } from "../support/f033-earlier-rows";
import { isF022AddedRow } from "../support/f022-added-rows";
import { isF031Item } from "../support/f031-pack-items";
import { isF045AddedRow } from "../support/f045-added-rows";
import { isF034Row } from "../support/f034-admin-rows";
import { isF042Row } from "../support/f042-added-rows";
import { hubUsers, PATHS, readJsonIfThere, recordsOf, recordsSeed, rowsOf, scopeOf, sensitivityOf, type Row } from "../support/register-pack";

/**
 * The base F-026 was last merged with (chore/sdd-factory-setup at 9b0cd8284, the second parent of the merge before the
 * code gate), whose records seed holds every earlier row, F-025's included. (It was c729b7c7, F-021's squash merge on the
 * main line; F-025 merged into the base after that and added its own rows, as its own test allows.)
 */
const BASE_COMMIT = "9b0cd8284";
const T = Date.UTC(2026, 11, 1);
const DAY = 24 * 60 * 60 * 1000;
const REMOVED = 1;
/** The seed held 132 issues, 98 commitments and 59 risks at pack 2.16.0 (T002, Observed). */
const EARLIER = { srih_issues: 132, srih_commitments: 98, srih_risks: 59 };
const SET_OF = { issue: "srih_issues", commitment: "srih_commitments", risk: "srih_risks" } as const;
const ID_OF = { issue: "srih_issueid", commitment: "srih_commitmentid", risk: "srih_riskid" } as const;

let laid: ReturnType<typeof layoutAccountability> | undefined;
const layout = () => (laid ??= layoutAccountability(hubUsers() as never));
const caseOf = (caseId: string): LaidCase => layout().cases.find((one) => one.caseId === caseId)!;
const rowOf = (caseId: string): Row => {
  const one = caseOf(caseId);
  const row = rowsOf(SET_OF[one.type]).find((candidate) => candidate[ID_OF[one.type]] === one.id);
  expect(row, `${caseId} is in the records seed`).toBeDefined();
  return row!;
};
const dueOffsetOf = (row: Row) => Math.round((Date.parse(String(row.srih_duedate)) - T) / DAY);
const linksOf = (caseId: string) => rowsOf("srih_links").filter((link) => link._srih_artefact_value === caseOf(caseId).id);

describe("TS-16 the accountability cases of the pack (FR-018)", () => {
  it("fr_018 holds the 22 cases: 6 issues, 10 commitments and 6 risks, each with its own id", () => {
    const counts = { issue: 0, commitment: 0, risk: 0 };
    for (const one of layout().cases) counts[one.type] += 1;
    expect(counts).toEqual({ issue: 6, commitment: 10, risk: 6 });
    expect(new Set(layout().cases.map((one) => one.caseId)).size).toBe(22);
    expect(new Set(layout().cases.map((one) => one.id)).size).toBe(22);
  });

  it("fr_018 the seed holds 138 issues, 108 commitments and 65 risks: the earlier ones and the 22 new", () => {
    // F-034, merged after F-026, adds one issue and one commitment of its own (data-model.md section 11, FR-033); they are
    // left out by id (tests/support/f034-admin-rows.ts), so the count is still the earlier rows and F-026's.
    // F-022, merged with the base after F-026, adds issues of its own (PACK-ISS-6nnnn); they are left out by id too
    // (tests/support/f022-added-rows.ts, which lists only what F-022 adds).
    // F-031 adds issues of its own (PACK-DQ-nnnn, a named list): they are left out here too.
    // F-042 adds one hub-only commitment (tests/support/f042-added-rows.ts); it is left out the same way.
    // F-045 (T035) adds four issues PACK-ISS-80001 to 80004 of its own; they are left out by id too (tests/support/f045-added-rows.ts).
    const rowsWithoutLater = (entitySet: string) => recordsOf(entitySet).filter((record) => !isF034Row(record.itemId) && !isF022AddedRow(record.itemId) && !isF031Item(record.itemId) && !isF042Row(record.itemId) && !isF045AddedRow(record.itemId));
    expect(rowsWithoutLater("srih_issues")).toHaveLength(EARLIER.srih_issues + 6);
    expect(rowsWithoutLater("srih_commitments")).toHaveLength(EARLIER.srih_commitments + 10);
    expect(rowsWithoutLater("srih_risks")).toHaveLength(EARLIER.srih_risks + 6);
  });

  it("fr_018 each case is in the seed as the layout says: status, owner, scope, level and due date from T", () => {
    for (const one of layout().cases) {
      const row = rowOf(one.caseId);
      expect([row.srih_status, row._srih_responsibleperson_value, scopeOf(row), sensitivityOf(row)], one.caseId)
        .toEqual([one.status, one.ownerId, one.scope, one.sensitivity]);
      if (one.type === "commitment") expect(dueOffsetOf(row), one.caseId).toBe(one.dueOffsetDays);
    }
  });

  it("fr_018 the due dates, statuses and notes of the commitments are the ones data-model.md section 11 lists", () => {
    const offsets = Object.fromEntries(["ACV-COM-OPEN", "ACV-COM-DUESOON", "ACV-COM-INPROG", "ACV-COM-OVD", "ACV-COM-DONE", "ACV-COM-CANC", "ACV-ORG-PEER", "ACV-RESTRICTED", "ACV-SOFTDEL", "ACV-RETIRED-ROLE"]
      .map((caseId) => [caseId, dueOffsetOf(rowOf(caseId))]));
    expect(offsets).toEqual({
      "ACV-COM-OPEN": 20, "ACV-COM-DUESOON": 3, "ACV-COM-INPROG": 10, "ACV-COM-OVD": -3, "ACV-COM-DONE": -10, "ACV-COM-CANC": 5,
      "ACV-ORG-PEER": 15, "ACV-RESTRICTED": 12, "ACV-SOFTDEL": 5, "ACV-RETIRED-ROLE": 30,
    });
    expect([rowOf("ACV-COM-INPROG").srih_status, rowOf("ACV-COM-DONE").srih_status, rowOf("ACV-COM-CANC").srih_status]).toEqual(["in-progress", "done", "cancelled"]);
    for (const caseId of ["ACV-COM-DONE", "ACV-COM-CANC"]) expect(String(rowOf(caseId).srih_closurenote ?? ""), caseId).not.toBe("");
    expect([rowOf("ACV-ISS-CLOSED").srih_status, rowOf("ACV-RSK-CLOSED").srih_status]).toEqual(["closed", "closed"]);
    expect(rowOf("ACV-OPP-OPEN").srih_issuetype).toBe("opportunity");
    expect(rowOf("ACV-RSK-ESC").srih_escalated).toBe(true);
  });

  it("fr_018 who may see what: the canary and the hidden-only risk are Retail-facing, the restricted commitment is restricted", () => {
    expect(scopeOf(rowOf("ACV-CANARY"))).toBe("retail-facing");
    expect(String(rowOf("ACV-CANARY").srih_title)).toContain("plum lighthouse register 0141");
    expect(scopeOf(rowOf("ACV-HIDDEN-ONLY"))).toBe("retail-facing");
    expect(sensitivityOf(rowOf("ACV-RESTRICTED"))).toBe("restricted");
  });

  it("fr_018 links: two roles for one person, two people for one issue, a retired role, a client role and one case with no link", () => {
    const roles = new Map(rowsOf("srih_roles").map((row) => [row.srih_roleid, row]));
    const roleNames = (caseId: string) => linksOf(caseId).map((link) => roles.get(link._srih_role_value)?.srih_name).sort();
    expect(roleNames("ACV-TWO-ROLES")).toEqual(["Policy setter", "Regulator"]);
    expect(new Set(linksOf("ACV-TWO-ROLES").map((link) => link._srih_person_value)).size).toBe(1);
    expect(new Set(linksOf("ACV-TWO-PEOPLE").map((link) => link._srih_person_value)).size).toBe(2);
    expect(roleNames("ACV-RETIRED-ROLE")).toEqual(["Former Liaison"]);
    expect(roles.get(linksOf("ACV-RETIRED-ROLE")[0]._srih_role_value)?.srih_active).toBe(false);
    expect(roleNames("ACV-COM-OPEN")).toEqual(["Distributor", "Regulator"]);
    const sides = linksOf("ACV-COM-OPEN").map((link) => roles.get(link._srih_role_value)?.srih_side).sort();
    expect(sides).toEqual(["client", "stakeholder"]);
    expect(linksOf("ACV-NO-LINK")).toHaveLength(0);
  });

  it("fr_018 S1 and S2 are cast people of the same organisation, and the plan's placement of the three is the seed's", () => {
    const people = new Map(rowsOf("contacts").map((row) => [Number(String(row.contactid).slice(-12)), row]));
    const { S1, S2, S3, placement } = layout().plan.stakeholders;
    expect(people.get(S1.personNumber)?._parentcustomerid_value).toBe(people.get(S2.personNumber)?._parentcustomerid_value);
    for (const stakeholder of [S1, S2, S3]) {
      const row = people.get(stakeholder.personNumber)!;
      expect([scopeOf(row), sensitivityOf(row)], stakeholder.itemId).toEqual([placement.scope, placement.sensitivity]);
    }
  });

  it("fr_018 a soft-deleted commitment and an archived risk are in the seed, in the removed state, with links", () => {
    expect(rowOf("ACV-SOFTDEL").srih_removal).toBe("soft-deleted");
    expect([rowOf("ACV-SOFTDEL").statecode, rowOf("ACV-ARCHIVED").statecode]).toEqual([REMOVED, REMOVED]);
    for (const caseId of ["ACV-SOFTDEL", "ACV-ARCHIVED"]) expect(linksOf(caseId).length, caseId).toBeGreaterThan(0);
  });
});

describe("TS-16 the earlier items are as they were (FR-018 item 8; SIM-DAT-08)", () => {
  const baseSeed = () => JSON.parse(execFileSync("git", ["show", `${BASE_COMMIT}:${PATHS.recordsSeed}`], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })) as ReturnType<typeof recordsSeed>;

  it("fr_018 every record of the base seed is in the seed byte for byte; the only new records are the cases and their links and history", () => {
    const now = new Map(recordsSeed().records.map((record) => [record.itemId, record]));
    const before = baseSeed().records;
    // F-018's hidden capture field changed one setting of its own (capture-pack.test.ts); none of F-026's rows touches it.
    // F-027, merged with the base after F-026, appends the FILTER-014 marker to one interaction's private note
    // (DEC-F027-01); that change is its own, so the marker is dropped before the comparison.
    const withoutF027Marker = (form: unknown): string => canonicalJson(form).replaceAll(" OPINION-MARKER-CON10-014", "");
    // F-033, merged with the base after F-026, changes two values and nothing else (tests/support/f033-earlier-rows.ts:
    // CR-F033-06 E and CR-F033-01 D); both sides leave them out, as commitment-pack fr_032 does.
    const comparable = (form: Record<string, unknown> | undefined, earlierForm: Record<string, unknown>): string =>
      // F-022 changes the type and status of the six placeholder positions and nothing else (pr feedback 4, ruling 2).
      withoutF027Marker(withoutF022Changes(withoutF033Changes(form, earlierForm)));
    const changed = before
      .filter((record) => comparable(now.get(record.itemId)?.mockSeedForm, record.mockSeedForm) !== comparable(record.mockSeedForm, record.mockSeedForm))
      .map((record) => record.itemId);
    expect(changed).toEqual([]);
    const newIds = new Set(createAccountabilityItems(hubUsers() as never).map((item) => item.itemId));
    // F-024, merged with the base after F-026, adds its own documents, their links and history rows and its settings, all
    // numbered from 10001 (document-layout.ts). They are left out here, so F-026's rows are still the only other new ones.
    const isF024Row = (itemId: string): boolean => /^PACK-[A-Z]{3}-1\d{4}$/.test(itemId);
    // F-020, merged with the base after F-026, adds capture items of its own (the AI capture cases and its capture plan
    // cases, PACK-CAI-8022 onward; F-018's own capture items are in the base seed). F-026 adds no capture item, so they are
    // left out here too, and F-026's rows are still the only other new ones.
    const isF020Row = (itemId: string): boolean => itemId.startsWith("PACK-CAI-");
    // F-035, merged with the base after F-026, adds its activity, follow, mention and noted-mark rows and a few history rows
    // and one interaction of its own (isActivityRow names them). They are left out too. F-034, merged after F-035, adds its
    // administration items (PACK-ADM-nnnn, FR-033) and changes no earlier row; its rows are left out by id as well.
    // F-045 (T035) adds one person, four issues and four links (PACK-PER-80001, PACK-ISS-80001 to 80004, PACK-LNK-80001 to 80004).
    const added = recordsSeed().records
      .filter((record) => !before.some((record_) => record_.itemId === record.itemId) && !isF024Row(record.itemId) && !isF020Row(record.itemId) && !isActivityRow(record) && !isF034Row(record.itemId) && !isF022AddedRow(record.itemId) && !isBriefingItem(record.itemId) && !isF031Item(record.itemId) && !isF042Row(record.itemId) && !isF045AddedRow(record.itemId))
      .map((record) => record.itemId);
    expect(new Set(added)).toEqual(newIds);
  });
});

describe("TS-16 the pack's safety and repeatability (FR-020)", () => {
  it("fr_020 two builds are identical and the seed records the pack version and every new item", () => {
    const first = createAccountabilityItems(hubUsers() as never);
    expect(first.length).toBeGreaterThan(22);
    expect(canonicalJson(createAccountabilityItems(hubUsers() as never))).toBe(canonicalJson(first));
    expect(recordsSeed().packVersion).toBe(PACK_VERSION);
    const seeded = new Map(recordsSeed().records.map((record) => [record.itemId, record]));
    for (const item of first) expect(canonicalJson(seeded.get(item.itemId)?.mockSeedForm), item.itemId).toBe(canonicalJson(item.mockSeedForm));
  });

  it("fr_020 every new item is marked simulated and safe, uses no address, and dates are offsets from T", () => {
    const items = createAccountabilityItems(hubUsers() as never);
    const pack = JSON.parse(readFileSync(PATHS.pack, "utf8")) as { syntheticPersons: never[] };
    expect(validatePackSafety({ items, syntheticPersons: pack.syntheticPersons, texts: [JSON.stringify(items)] }).reasons).toEqual([]);
    expect(items.every((item) => item.simulatedMarking === true)).toBe(true);
    expect(JSON.stringify(items)).not.toMatch(/[\w.]+@[\w-]+\.\w+/);
    for (const item of items) expect(Number.isInteger(item.dateOffsetDays), item.itemId).toBe(true);
  });

  it("fr_020 every new agent-written title is in the writing audit under WVR-002, and the plan is audited", () => {
    const items = createAccountabilityItems(hubUsers() as never);
    const audit = JSON.parse(readFileSync(PATHS.writingAudit, "utf8")) as Array<{ itemId: string; safetyDecisionIds: string[] }>;
    const audited = new Map(audit.map((record) => [record.itemId, record]));
    for (const item of items) expect(audited.get(item.itemId)?.safetyDecisionIds, item.itemId).toContain("WVR-002");
    expect(audited.has("data/synthetic/config/accountability-plan.json")).toBe(true);
  });

  it("fr_020 the generation log records the answer key before the items", () => {
    const log = readJsonIfThere<{ packVersion: string; entries: Array<{ step: string; order: number }> }>("data/synthetic/generated/accountability-generation-log.json");
    expect(log?.packVersion).toBe(PACK_VERSION);
    expect(log?.entries.map((entry) => [entry.step, entry.order])).toEqual([["accountability-answer-key", 1], ["accountability-items", 2]]);
  });
});
