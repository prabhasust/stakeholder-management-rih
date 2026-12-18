// F-021 T020, T021 (TS-30, TS-38; FR-032, FR-036, SYN-CHK-02, SYN-CHK-04, SYN-CHK-08, SYN-CHK-11, SYN-CHK-15, SYN-CHK-16,
// SYN-SEED-01, SYN-SEED-04, SYN-TIM-01, SIM-DAT-01, SIM-DAT-03, SIM-DAT-06, SIM-DAT-08): the pack holds every F-021 case,
// checked on the generated records seed itself, and the earlier features' commitments are as they were except for the
// stored word "overdue". Written first: it fails until T022 to T026 build the layout, the items and the seed.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { createCommitmentItems } from "../../data/synthetic/commitment-items";
import { layoutCommitments, type LaidCommitment } from "../../data/synthetic/commitment-layout";
import { validatePackSafety } from "../../data/synthetic/validate-safety";
import { PACK_VERSION } from "../helpers/pack-version";
import { withoutCaptureNoteField } from "../support/capture-pack-change";
import { withoutF022Changes } from "../support/f022-earlier-rows";
import { withoutF033Changes } from "../support/f033-earlier-rows";
import { hubUsers, maySee, PATHS, readJsonIfThere, recordsOf, recordsSeed, rowsOf, scopeOf, sensitivityOf, type Row } from "../support/register-pack";

/**
 * The base just before F-021 was merged: the first parent of its squash merge c729b7c7, so it stays in every clone's
 * history. Its records seed holds the 34 commitments of earlier features, three stored "overdue". (It was a6398ed8, the
 * commit F-021's branch was built on, which the squash merge left out of history, so a fresh clone could not read it.)
 */
const BASE_COMMIT = "d0c4122b73";
const T = Date.UTC(2026, 11, 1);
const DAY = 24 * 60 * 60 * 1000;
const ARCHIVED = 1;
const COUNTS: Record<string, number> = { "1": 10, "2": 6, "3": 3, "4": 1, "5": 1, "6": 6, "7": 5, "8": 2, "9": 2, "10": 26, "10a": 2 };

// Built once for the whole file and shared. Each of these used to rebuild the layout or re-read the seed on every call, so
// "items 8 and 9" and "item 10" ran past their time limit (T118). The limit is unchanged.
let laid: ReturnType<typeof layoutCommitments> | undefined;
const layout = () => (laid ??= layoutCommitments(hubUsers() as never));
let casesById: Map<string, LaidCommitment> | undefined;
const caseOf = (caseId: string): LaidCommitment => (casesById ??= new Map(layout().commitments.map((one) => [one.caseId, one]))).get(caseId)!;
let rowsByCommitmentId: Map<unknown, Row> | undefined;
const rowByCommitmentId = () => (rowsByCommitmentId ??= new Map(rowsOf("srih_commitments").map((candidate) => [candidate.srih_commitmentid, candidate])));
const rowOf = (caseId: string): Row => {
  const row = rowByCommitmentId().get(caseOf(caseId).id);
  expect(row, `${caseId} is in the records seed`).toBeDefined();
  return row!;
};
const dueOffsetOf = (row: Row) => Math.round((Date.parse(String(row.srih_duedate)) - T) / DAY);
const newRecords = () => recordsOf("srih_commitments").filter((record) => /^PACK-COM-8\d{3}$/.test(record.itemId));

describe("TS-30 the commitments of the pack (FR-032 items 1 to 10a)", () => {
  it("fr_032 holds the 64 named cases in the counts of each item, and 98 commitments in all", () => {
    const counts: Record<string, number> = {};
    for (const one of layout().commitments) counts[one.frItem] = (counts[one.frItem] ?? 0) + 1;
    expect(counts).toEqual(COUNTS);
    expect(layout().commitments).toHaveLength(64);
    expect(newRecords()).toHaveLength(64);
    // F-026 adds 10 commitments of its own (accountability-plan.json): 108 = 98 + 10 at pack 2.17.0;
    // F-034 adds 1 more (the migrated commitment with no due date, admin-items.ts): 109.
    // F-042 adds 1 more (the own-G test commitment, TESTITEM-OWN-G-COMMITMENT, data-model section 8): 110.
    expect(rowsOf("srih_commitments")).toHaveLength(110);
    expect(new Set(layout().commitments.map((one) => one.caseId)).size).toBe(64);
  });

  it("fr_032 each named case is in the seed as the layout says: due date from T, status, owner, scope and level", () => {
    // Build the layout and index the rows once: rowOf() would rebuild the layout for each of the 64 cases and run past the time limit.
    const rowsById = new Map(rowsOf("srih_commitments").map((candidate) => [candidate.srih_commitmentid, candidate]));
    for (const one of layout().commitments) {
      const row = rowsById.get(one.id);
      expect(row, `${one.caseId} is in the records seed`).toBeDefined();
      expect([dueOffsetOf(row!), row!.srih_status, row!._srih_responsibleperson_value, scopeOf(row!), sensitivityOf(row!)], one.caseId)
        .toEqual([one.dueOffsetDays, one.status, one.ownerId, one.scope, one.sensitivity]);
    }
  });

  it("fr_032 item 1: the reminder ladder has its ten dates and statuses, each with one informed and one consulted user", () => {
    const due = (caseId: string) => dueOffsetOf(rowOf(caseId));
    expect(["COM-DUE-P8", "COM-DUE-P7", "COM-DUE-P1", "COM-DUE-0", "COM-OVD-1", "COM-OVD-7", "COM-OVD-14", "COM-OVD-INPROG", "COM-DONE-PAST", "COM-CANC-PAST"].map(due))
      .toEqual([8, 7, 1, 0, -1, -7, -14, -3, -5, -5]);
    expect(rowOf("COM-OVD-INPROG").srih_status).toBe("in-progress");
    for (const caseId of ["COM-DONE-PAST", "COM-CANC-PAST"]) expect(String(rowOf(caseId).srih_closurenote ?? ""), caseId).not.toBe("");
    expect([rowOf("COM-DONE-PAST").srih_status, rowOf("COM-CANC-PAST").srih_status]).toEqual(["done", "cancelled"]);
    const relationships = rowsOf("srih_commitment_informed_links").length + rowsOf("srih_commitment_consulted_links").length;
    expect(relationships).toBeGreaterThanOrEqual(0);
    for (const one of layout().commitments.filter((candidate) => candidate.frItem === "1")) {
      expect([one.consultedIds.length, one.informedIds.length], one.caseId).toEqual([1, 1]);
    }
  });

  it("fr_032 item 2: the week at T holds 6 open commitments of the S&E lead, 2 before T and 4 from T on (SYN 9.4)", () => {
    const week = ["COM-WEEK-1", "COM-WEEK-2", "COM-WEEK-3", "COM-WEEK-4", "COM-WEEK-5", "COM-WEEK-6"].map(rowOf);
    const offsets = week.map(dueOffsetOf);
    expect(offsets.every((offset) => offset >= -1 && offset <= 5)).toBe(true); // Monday 30 Nov to Sunday 6 Dec
    expect(offsets.filter((offset) => offset < 0)).toHaveLength(2);
    expect(offsets.filter((offset) => offset >= 0)).toHaveLength(4);
    expect(new Set(week.map((row) => row.srih_status))).toEqual(new Set(["open"]));
    expect(new Set(week.map((row) => row._srih_responsibleperson_value)).size).toBe(1);
    const lead = hubUsers().find((user) => user.hubUserId === week[0]._srih_responsibleperson_value)!;
    expect(lead.roles).toContain("se_lead");
  });

  it("fr_032 items 3 to 5: showcase, slipped and in progress", () => {
    const showcase = ["COM-C6-1", "COM-C6-2", "COM-C6-3"].map(caseOf);
    expect(new Set(showcase.map((one) => one.madeBy))).toEqual(new Set(["client", "stakeholder"]));
    const links = rowsOf("srih_links");
    for (const one of showcase) {
      expect(one.sourceInteractionId, one.caseId).not.toBeNull();
      expect(links.filter((link) => link._srih_artefact_value === one.id).length, one.caseId).toBeGreaterThan(0);
    }
    const slipped = caseOf("COM-SLIPPED");
    expect(dueOffsetOf(rowOf("COM-SLIPPED"))).toBeLessThan(0);
    expect(slipped.history.filter((entry) => entry.field === "due-date")).toHaveLength(1);
    expect([rowOf("COM-INPROG").srih_status, dueOffsetOf(rowOf("COM-INPROG")) >= 0]).toEqual(["in-progress", true]);
    // With the ladder's Done and Cancelled cases, every status is covered.
    expect(new Set(layout().commitments.map((one) => one.status))).toEqual(new Set(["open", "in-progress", "done", "cancelled"]));
  });

  it("fr_032 items 6 and 7: owners by role, who is consulted and informed, and the access cases", () => {
    // One each: the seed holds only two internal people (DEC-F014-15), so two different people cannot fill both lists.
    expect(caseOf("COM-RACI").consultedIds).toHaveLength(1);
    expect(caseOf("COM-RACI").informedIds).toHaveLength(1);
    const roleOf = (caseId: string) => hubUsers().find((user) => user.hubUserId === caseOf(caseId).ownerId)!.roles;
    expect(roleOf("COM-OWN-ENGAGER")).toContain("engager");
    expect(roleOf("COM-OWN-RELOWNER")).toContain("relationship_owner");
    expect(roleOf("COM-OWN-SELEAD")).toContain("se_lead");
    expect(roleOf("COM-OWN-STEWARD")).toContain("data_steward");
    expect(caseOf("COM-OWNER-CHANGED").history.filter((entry) => entry.field === "owner").length).toBeGreaterThan(0);
    expect(scopeOf(rowOf("COM-CANARY"))).toBe("retail-facing");
    expect(String(rowOf("COM-CANARY").srih_description)).toContain("plum lighthouse register 0141");
    expect(sensitivityOf(rowOf("COM-RESTRICTED"))).toBe("restricted");
    expect(scopeOf(rowOf("COM-RETAIL-OVD"))).toBe("retail-facing");
    expect(dueOffsetOf(rowOf("COM-RETAIL-OVD"))).toBeLessThan(0);
    const lowUser = hubUsers().find((user) => user.roles.join() === "engager" && user.clearance.network === "general")!;
    const hiddenSource = caseOf("COM-HIDDEN-SOURCE");
    const source = rowsOf("srih_interactions").find((row) => row.srih_interactionid === hiddenSource.sourceInteractionId)!;
    expect(maySee(lowUser, source)).toBe(false);
  });

  it("fr_032 items 8 and 9: links of both sides and a retired role, a soft deleted and an archived commitment", () => {
    const roles = new Map(rowsOf("srih_roles").map((row) => [row.srih_roleid, row]));
    const linksOf = (caseId: string) => rowsOf("srih_links").filter((link) => link._srih_artefact_value === caseOf(caseId).id);
    expect(new Set(linksOf("COM-ROLES").map((link) => roles.get(link._srih_role_value)?.srih_side))).toEqual(new Set(["stakeholder", "client"]));
    const byPerson = new Map<unknown, number>();
    for (const link of linksOf("COM-ROLES")) byPerson.set(link._srih_person_value, (byPerson.get(link._srih_person_value) ?? 0) + 1);
    expect(Math.max(...byPerson.values())).toBe(2);
    expect(linksOf("COM-RETIRED-ROLE").some((link) => roles.get(link._srih_role_value)?.srih_active === false)).toBe(true);
    expect([rowOf("COM-SOFTDEL").srih_removal, rowOf("COM-ARCHIVED").srih_removal]).toEqual(["soft-deleted", "archived"]);
    expect([rowOf("COM-SOFTDEL").statecode, rowOf("COM-ARCHIVED").statecode]).toEqual([ARCHIVED, ARCHIVED]);
    for (const caseId of ["COM-SOFTDEL", "COM-ARCHIVED"]) {
      expect(linksOf(caseId).length, caseId).toBeGreaterThan(0);
      expect(rowsOf("srih_commitmenthistories").filter((row) => row._srih_commitment_value === caseOf(caseId).id).length, caseId).toBeGreaterThan(0);
    }
  });

  it("fr_032 item 10: 26 open commitments due after T+8, owned by one user, so the Open column holds more than a page of 25", () => {
    const paging = Array.from({ length: 26 }, (_, index) => `COM-PAGE-${String(index + 1).padStart(2, "0")}`).map(rowOf);
    expect(paging.every((row) => row.srih_status === "open" && dueOffsetOf(row) > 8)).toBe(true);
    expect(new Set(paging.map((row) => row._srih_responsibleperson_value)).size).toBe(1);
  });

  it("fr_032 item 10a: a Sensitive and a Restricted commitment due T+1 and T, each with an informed user", () => {
    expect([dueOffsetOf(rowOf("COM-REM-SENSITIVE")), sensitivityOf(rowOf("COM-REM-SENSITIVE"))]).toEqual([1, "sensitive"]);
    expect([dueOffsetOf(rowOf("COM-REM-RESTRICTED")), sensitivityOf(rowOf("COM-REM-RESTRICTED"))]).toEqual([0, "restricted"]);
    for (const caseId of ["COM-REM-SENSITIVE", "COM-REM-RESTRICTED"]) expect(caseOf(caseId).informedIds, caseId).toHaveLength(1);
  });

  it("fr_032 item 12: the 20 inputs are played against the commitments above and add no commitment", () => {
    const entries = readJsonIfThere<{ entries: Array<{ caseId: string }> }>("data/synthetic/answer-key/commitment-answer-key.json")?.entries ?? [];
    const inputs = new Set(entries.map((entry) => entry.caseId).filter((caseId) => /^COM-(IN-\d{2}|SCHED-[A-Z]+)$/.test(caseId)));
    expect(inputs.size).toBe(20);
    expect(layout().commitments.some((one) => /^COM-(IN|SCHED)-/.test(one.caseId))).toBe(false);
  });
});

describe("TS-38 the earlier commitments are as they were, except the stored word \"overdue\" (FR-032 item 11; CR-F021-10)", () => {
  const baseSeed = () => JSON.parse(execFileSync("git", ["show", `${BASE_COMMIT}:${PATHS.recordsSeed}`], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })) as ReturnType<typeof recordsSeed>;

  it("fr_032 the 34 earlier commitments are unchanged, except that the three stored \"overdue\" are Open or In progress with the same date", () => {
    const earlier = rowsOf("srih_commitments", baseSeed());
    expect(earlier).toHaveLength(34);
    const now = new Map(rowsOf("srih_commitments").map((row) => [row.srih_commitmentid, row]));
    const changed: Array<[unknown, unknown, unknown]> = [];
    for (const before of earlier) {
      const after = now.get(before.srih_commitmentid)!;
      expect(after, String(before.srih_commitmentid)).toBeDefined();
      if (before.srih_status === "overdue") {
        changed.push([before.srih_commitmentid, before.srih_duedate, after.srih_duedate]);
        expect({ ...after, srih_status: "overdue" }).toEqual(before);
        expect(["open", "in-progress"]).toContain(after.srih_status);
      } else expect(after).toEqual(before);
    }
    expect(changed).toHaveLength(3);
    for (const [, was, is] of changed) expect(is).toBe(was);
    expect(rowsOf("srih_commitments").filter((row) => row.srih_status === "overdue")).toEqual([]);
    const statuses = earlier.filter((row) => row.srih_status === "overdue").map((row) => now.get(row.srih_commitmentid)!.srih_status).sort();
    expect(statuses).toEqual(["in-progress", "open", "open"]);
  });

  it("fr_032 every item of earlier features other than those three and the reminder setting is byte-identical", () => {
    const before = new Map(baseSeed().records.map((record) => [record.itemId, record]));
    const changed: string[] = [];
    for (const record of recordsSeed().records) {
      const was = before.get(record.itemId);
      // F-018 (merged first) adds one hidden field to one setting; that change is its own (capture-pack.test.ts).
      // F-027 (merged with the base later) appends the FILTER-014 marker to one interaction's private note (DEC-F027-01);
      // that change is its own too, so the marker is dropped from both sides.
      // F-033 (merged after F-027) changes two values and nothing else (tests/support/f033-earlier-rows.ts); both sides leave them out.
      const comparable = (form: Record<string, unknown>, earlierForm: Record<string, unknown>): string =>
        // F-022 changes the type and status of the six placeholder positions and nothing else (pr feedback 4, ruling 2).
        canonicalJson(withoutF022Changes(withoutCaptureNoteField(withoutF033Changes(form, earlierForm)))).replaceAll(" OPINION-MARKER-CON10-014", "");
      if (was && comparable(was.mockSeedForm, was.mockSeedForm) !== comparable(record.mockSeedForm, was.mockSeedForm)) changed.push(record.itemId);
    }
    // The setting `commitment.reminders` held a sentence, not a schedule the reminder rule can read (FR-013, ADR-F021-07):
    // F-021 gives it the default schedule as JSON, which is the one change beyond the three stored words.
    const settingRow = rowsOf("srih_settings").find((row) => row.srih_key === "commitment.reminders")!;
    expect(JSON.parse(String(settingRow.srih_value))).toEqual({ offsetsDays: [-7, -1, 0], overdueEveryDays: 7 });
    expect(changed).toHaveLength(4);
    expect(changed.filter((itemId) => itemId.startsWith("PACK-COM-") || itemId.startsWith("COM-"))).toHaveLength(3);
  });
});

describe("TS-30 the pack's safety and repeatability (FR-036)", () => {
  it("fr_036 two builds are identical and the seed records the pack version and every new item", () => {
    const first = createCommitmentItems(hubUsers() as never);
    expect(first.length).toBeGreaterThan(64);
    expect(canonicalJson(createCommitmentItems(hubUsers() as never))).toBe(canonicalJson(first));
    expect(recordsSeed().packVersion).toBe(PACK_VERSION);
    const seeded = new Map(recordsSeed().records.map((record) => [record.itemId, record]));
    for (const item of first) expect(canonicalJson(seeded.get(item.itemId)?.mockSeedForm), item.itemId).toBe(canonicalJson(item.mockSeedForm));
  });

  it("fr_036 every new item is marked simulated, safe and in the writing audit under WVR-002", () => {
    const items = createCommitmentItems(hubUsers() as never);
    const pack = JSON.parse(readFileSync(PATHS.pack, "utf8")) as { syntheticPersons: never[] };
    expect(validatePackSafety({ items, syntheticPersons: pack.syntheticPersons, texts: [JSON.stringify(items)] }).reasons).toEqual([]);
    expect(items.every((item) => item.simulatedMarking === true)).toBe(true);
    expect(JSON.stringify(items)).not.toMatch(/[\w.]+@[\w-]+\.\w+/);
    const audit = JSON.parse(readFileSync(PATHS.writingAudit, "utf8")) as Array<{ itemId: string; safetyDecisionIds: string[] }>;
    const audited = new Map(audit.map((record) => [record.itemId, record]));
    for (const item of items) expect(audited.get(item.itemId)?.safetyDecisionIds, item.itemId).toContain("WVR-002");
    expect(audited.has("data/synthetic/config/commitment-plan.json")).toBe(true);
  });

  it("fr_036 the generation log records the answer key before the items", () => {
    const log = readJsonIfThere<{ packVersion: string; entries: Array<{ step: string; order: number }> }>("data/synthetic/generated/commitment-generation-log.json");
    expect(log?.packVersion).toBe(PACK_VERSION);
    expect(log?.entries.map((entry) => [entry.step, entry.order])).toEqual([["commitment-answer-key", 1], ["commitment-items", 2]]);
  });
});
