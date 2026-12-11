// T003 (TS-34, TS-07 mock part; FR-017, FR-020, FR-026, FR-027, FR-029, FR-035; CR-F016-01 parts A to F; SIM-MCK-05,
// SIM-CON-08, NFR-DAT-01). Written first: it fails until T006 builds the changes in the records mock and CON-08.
// Part A the type code is checked against the `interaction.types` setting; part B an interaction is removed and
// restored by one update; part C new list options; part D topics read and removed; part E a draft is the owner's
// alone (RS-20); part F a change set of 2 to 60 writes with `associate` and `disassociate`. Then each new operation
// under the five fault modes, and the mock and connector giving the same shape.
// Test data: interactions and links come from the pack's records seed; a new record copies a seeded one's values.
import { readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { CallContext, ListQuery, StoredRecord } from "../../connectors/record-store/port";
import type { ConnectorResult } from "../../connectors/shared/result";
import { resolveSeededUserId, seededUsers } from "../../data/synthetic/seeded-users";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { ok, refusalOf, seedPersonId, seedRoleId } from "../support/records-model-fixtures";
import { sample } from "../support/records-samples";
import { LEAD, newId, seedRowsOf, startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";
import { isRoleLensItem, removeRoleLensRows } from "../support/f015-role-lens-rows";

// ASSUMPTION (T003): the port shapes CR-F016-01 adds are not written down yet, so they are named here, in the style
// of the port's existing `associate`, `archiveRecord` and `ListQuery`. T006 builds the real ones; this local type is
// then replaced by the port's own, and any difference in a name is the one place to fix.
type OptionsAdded = {
  linkedPersonIn?: string[];
  occurredBetween?: { from: string; to: string };
  textContains?: string;
  relatedTo?: { topics: string };
  after?: { values: Array<string | number>; id: string };
  orderBy?: { field: string; direction: "asc" | "desc" } | Array<{ field: string; direction: "asc" | "desc" }>;
  draftOwner?: string;
  removal?: "archived" | "soft-deleted";
};
/** The port's `ListQuery` with its `orderBy` widened to one or two fields, and the options above added. */
type FutureListQuery = Omit<ListQuery, "orderBy"> & OptionsAdded;
type WriteAdded =
  | { action: "associate"; table: "interaction"; id: string; relationship: "topics"; targetId: string }
  | { action: "disassociate"; table: "interaction"; id: string; relationship: "topics"; targetId: string };
interface InteractionStore {
  listRecords(context: CallContext, table: "interaction" | "link", query: FutureListQuery): Promise<ConnectorResult<{ records: StoredRecord[]; nextCursor?: string }>>;
  listRelated(context: CallContext, table: "interaction", id: string, relationship: "topics", query?: { pageSize?: number }): Promise<ConnectorResult<{ records: StoredRecord[] }>>;
  disassociate(context: CallContext, table: "interaction", id: string, relationship: "topics", targetId: string): Promise<ConnectorResult<Record<string, never>>>;
  restoreRecord(context: CallContext, table: string, id: string, version: string): Promise<ConnectorResult<{ version: string }>>;
  applyChangeSet(context: CallContext, writes: Array<Record<string, unknown> | WriteAdded>): Promise<ConnectorResult<{ written: Array<{ table: string; id: string; version: string }> }>>;
  readChangeHistory: RegisterStoreHarness["connector"]["readChangeHistory"];
}

// T006 correction: the mock moves every seeded date by the days between the pack's day T and the run's day, so a test
// that compares a date range with the raw seed dates must start its run on day T (as tests/support/run-day.ts says).
// Without this, the occurredBetween case passed only on the day the pack was built.
const PACK_DAY_T = new Date((JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as { calendarAnchorT: string }).calendarAnchorT);

let harness: RegisterStoreHarness;
let store: InteractionStore;
beforeAll(async () => {
  harness = await startRegisterStoreHarness({ simulationNow: PACK_DAY_T });
  store = harness.connector as unknown as InteractionStore;
});
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const lead = () => harness.as(LEAD);
const mock = () => harness.running.mock;
const runId = () => harness.running.run.runId;

// The interaction types the pack's setting holds: the six defaults, one internal only, one retired (FR-026; T011/T012).
const TYPES = [
  { code: "meeting", name: "Meeting", internalOnly: false, active: true },
  { code: "workshop", name: "Workshop", internalOnly: true, active: true },
  { code: "fax", name: "Fax", internalOnly: false, active: false },
];
async function setTypesSetting(types: unknown): Promise<void> {
  ok(await harness.connector.createRecord(lead(), "setting", { key: "interaction.types", value: JSON.stringify(types) }));
}

/** Another seeded user who holds the network scope at every level, so only a draft rule can keep a record from them. */
function otherPersona(): string {
  const leadId = seededUsers().find((user) => user.hubUserId === LEAD || user.personaKey === LEAD)?.hubUserId;
  const found = seededUsers().find((user) => user.hubUserId !== leadId && user.scopes.includes("network") && user.clearance.network === "restricted");
  if (!found) throw new Error("The seeded users hold no second user cleared to restricted in the network scope.");
  return found.hubUserId;
}

const seededInteractions = () => seedRowsOf("srih_interactions");
const seededLinks = () => seedRowsOf("srih_links");
const idOf = (row: { mockSeedForm: Record<string, unknown> }, key: string) => row.mockSeedForm[key] as string;

describe("TS-34 part A: the type is a code checked against the interaction.types setting (FR-026)", () => {
  it("fr_026 a code outside the pattern is refused bad_data naming interactionType", async () => {
    await setTypesSetting(TYPES);
    for (const code of ["Meeting", "1meeting", "has space", "x".repeat(51), ""]) {
      const result = await harness.connector.createRecord(lead(), "interaction", sample.interaction({ interactionType: code }));
      expect(refusalOf(result), `code "${code}"`).toMatchObject({ category: "bad_data", fieldName: "interactionType" });
    }
  });

  it("fr_026 a retired code is refused retired_value on create and on a change of type, and kept where already held", async () => {
    await setTypesSetting(TYPES);
    expect(refusalOf(await harness.connector.createRecord(lead(), "interaction", sample.interaction({ interactionType: "fax" }))))
      .toMatchObject({ category: "bad_data", ruleId: "RS-07", fieldName: "interactionType" });
    const created = ok(await harness.connector.createRecord(lead(), "interaction", sample.interaction()));
    expect(refusalOf(await harness.connector.updateRecord(lead(), "interaction", created.id, created.version, { interactionType: "fax" })))
      .toMatchObject({ category: "bad_data", ruleId: "RS-07" });
    // A record that already holds a retired code keeps it when another field changes.
    mock().resetRun(runId());
    const held = seededInteractions()[0];
    const before = ok(await harness.connector.readRecord(lead(), "interaction", idOf(held, "srih_interactionid"), ["interactionType"]));
    await setTypesSetting([{ code: String(before.interactionType), name: "Retired", internalOnly: false, active: false }]);
    ok(await harness.connector.updateRecord(lead(), "interaction", before.id, before.version, { subject: "Changed subject only" }));
  });

  it("fr_026 RS-05 reads internal only from interaction.types: a confirmed workshop needs no external person", async () => {
    await setTypesSetting(TYPES);
    const withInternalLinkOnly = async (interactionType: string) => {
      const created = ok(await harness.connector.createRecord(lead(), "interaction", sample.interaction({ interactionType })));
      ok(await harness.connector.createRecord(lead(), "link", {
        person: seedPersonId("internal"), artefact: `interaction:${created.id}`, role: seedRoleId("client"), roleSource: "user",
      }));
      return harness.connector.updateRecord(lead(), "interaction", created.id, created.version, { status: "confirmed" });
    };
    // The old setting key no longer decides it (R-07): naming "meeting" there changes nothing.
    ok(await harness.connector.createRecord(lead(), "setting", { key: "interaction.internalOnlyTypes", value: "meeting" }));
    ok(await withInternalLinkOnly("workshop"));
    expect(refusalOf(await withInternalLinkOnly("meeting")).ruleId).toBe("RS-05");
  });
});

describe("TS-34 part B: removal and restore (FR-035)", () => {
  it("fr_035 removal is written with state in one update, and restoreRecord brings it back with removal null", async () => {
    const created = ok(await harness.connector.createRecord(lead(), "interaction", sample.interaction()));
    const removed = ok(await harness.connector.updateRecord(lead(), "interaction", created.id, created.version, { state: "archived", removal: "soft-deleted" }));
    const row = () => mock().readRow(runId(), "srih_interactions", created.id);
    expect(row()?.statecode).toBe(1);
    expect(row()?.srih_removal).toBe("soft-deleted");
    ok(await store.restoreRecord(lead(), "interaction", created.id, removed.version));
    expect(row()?.statecode).toBe(0);
    expect(row()?.srih_removal ?? null).toBeNull();
  });

  it("fr_035 RS-12 still refuses a restore on every other table and on an interaction with no removal", async () => {
    const organisation = ok(await harness.connector.createRecord(lead(), "organisation", sample.organisation()));
    const archivedOrganisation = ok(await harness.connector.archiveRecord(lead(), "organisation", organisation.id, organisation.version));
    expect(refusalOf(await store.restoreRecord(lead(), "organisation", organisation.id, archivedOrganisation.version)).ruleId).toBe("RS-12");

    const created = ok(await harness.connector.createRecord(lead(), "interaction", sample.interaction()));
    const archivedWithoutRemoval = ok(await harness.connector.archiveRecord(lead(), "interaction", created.id, created.version));
    expect(refusalOf(await store.restoreRecord(lead(), "interaction", created.id, archivedWithoutRemoval.version)).ruleId).toBe("RS-12");
  });
});

describe("TS-34 part C: the new ListQuery options (FR-001, FR-004, FR-009, FR-010)", () => {
  const list = (query: FutureListQuery) => store.listRecords(lead(), "interaction", { fields: ["subject", "occurredAt"], pageSize: 100, ...query });
  const idsOf = (result: ConnectorResult<{ records: StoredRecord[] }>) => ok(result).records.map((record) => record.id).sort();

  it("fr_001 linkedPersonIn gives the interactions linked to any of 1 to 100 people", async () => {
    // The first three external people of the links F-005 and F-014 seeded: F-016's pack 2.8.0 links the two internal people
    // to every pack interaction, which is more than one page, and this test is of the option, not of paging.
    const external = new Set(seedRowsOf("contacts").filter((row) => row.mockSeedForm.srih_persontype === "external").map((row) => idOf(row, "contactid")));
    const people = [...new Set(seededLinks().filter((link) => !/^PACK-LNK-5\d{3}$/.test(link.itemId)).map((link) => idOf(link, "_srih_person_value")).filter((id) => external.has(id)))].slice(0, 3);
    // T006 correction: a link may name another table's record (a Document); only an interaction is listed here.
    const interactionIds = new Set(seededInteractions().map((row) => idOf(row, "srih_interactionid")));
    // F-015 (FR-018) links these same people to its drafts, which only their owner may list (RS-20), a rule the expected list below
    // does not model. Its rows are taken out of the run and left out by id here (tests/support/f015-role-lens-rows.ts).
    removeRoleLensRows({ removeRow: (entitySet, id) => mock().removeRow(harness.running.run.runId, entitySet, id) });
    const expected = new Set(seededLinks().filter((link) => !isRoleLensItem(link.itemId) && people.includes(idOf(link, "_srih_person_value")) && link.mockSeedForm.statecode === 0)
      .map((link) => idOf(link, "_srih_artefact_value")).filter((artefact) => interactionIds.has(artefact)));
    expect(idsOf(await list({ linkedPersonIn: people }))).toEqual([...expected].sort());
  });

  it("fr_001 linkedPersonIn of 0 or 101 people is bad_data before any call", async () => {
    for (const count of [0, 101]) {
      const result = await list({ linkedPersonIn: Array.from({ length: count }, () => newId()) });
      expect(refusalOf(result).category, `${count} people`).toBe("bad_data");
    }
  });

  it("fr_004 occurredBetween gives from inclusive and to exclusive", async () => {
    const dates = seededInteractions().map((row) => String(row.mockSeedForm.srih_occurredat)).sort();
    const [from, to] = [dates[10], dates[20]];
    const expected = seededInteractions().filter((row) => {
      const at = String(row.mockSeedForm.srih_occurredat);
      return at >= from && at < to;
    }).map((row) => idOf(row, "srih_interactionid")).sort();
    expect(idsOf(await list({ occurredBetween: { from, to } }))).toEqual(expected);
  });

  it("fr_009 textContains is case-insensitive over the subject and summary, 1 to 100 characters", async () => {
    const word = String(seededInteractions()[0].mockSeedForm.srih_subject).split(" ")[0];
    // T006 correction: the seed names one interaction twice; the store holds each id once, so the expected ids are a set.
    const expected = [...new Set(seededInteractions().filter((row) => `${row.mockSeedForm.srih_subject} ${row.mockSeedForm.srih_summary}`.toLowerCase().includes(word.toLowerCase()))
      .map((row) => idOf(row, "srih_interactionid")))].sort();
    expect(idsOf(await list({ textContains: word.toUpperCase() }))).toEqual(expected);
    for (const text of ["", "x".repeat(101)]) expect(refusalOf(await list({ textContains: text })).category, `length ${text.length}`).toBe("bad_data");
  });

  it("fr_012 textContains never matches the notes, with or without the column profile", async () => {
    // T042 correction: the keyword is matched over the subject and the summary only (FR-012); `notes` is opinion and is
    // in no filter (FR-016). The summary word shows the planted row is one the keyword can find.
    const noProfile = seededUsers().find((user) => !user.holdsColumnProfile && user.scopes.includes("network") && user.clearance.network === "restricted");
    if (!noProfile) throw new Error("The seeded users hold no user without the opinion column profile.");
    const planted = ok(await harness.connector.createRecord(lead(), "interaction", sample.interaction({
      summary: "Quokkamarker in the summary", notes: "Zebrafishmarker only in the notes",
    })));
    const asUser = await store.listRecords(harness.as(noProfile.hubUserId), "interaction", { fields: ["subject"], textContains: "Zebrafishmarker" });
    expect(ok(asUser).records.map((record) => record.id)).not.toContain(planted.id);
    expect(idsOf(await list({ textContains: "Zebrafishmarker" }))).not.toContain(planted.id);
    expect(idsOf(await list({ textContains: "Quokkamarker" }))).toContain(planted.id);
  });

  it("fr_010 relatedTo gives the interactions of one topic", async () => {
    const topic = ok(await harness.connector.createRecord(lead(), "topic", { name: "Synthetic topic for the filter" }));
    const tagged = ok(await harness.connector.createRecord(lead(), "interaction", sample.interaction()));
    ok(await harness.connector.associate(lead(), "interaction", tagged.id, "topics", topic.id));
    expect(idsOf(await list({ relatedTo: { topics: topic.id } }))).toEqual([tagged.id]);
  });

  it("fr_004 after continues a keyset over orderBy of two fields plus id, with no repeat and none missing", async () => {
    const orderBy = [{ field: "occurredAt", direction: "desc" as const }, { field: "subject", direction: "asc" as const }];
    // T006 correction: the seed holds more than 100 interactions, so "everything" is every page of the full sort, not the first.
    const everything: StoredRecord[] = [];
    for (let cursor: string | undefined; everything.length < 1000;) {
      const page = ok(await list({ orderBy, ...(cursor ? { cursor } : {}) }));
      everything.push(...page.records);
      cursor = page.nextCursor;
      if (!cursor) break;
    }
    const seen: string[] = [];
    let after: { values: Array<string | number>; id: string } | undefined;
    for (let page = 0; page < 500; page += 1) {
      const next = ok(await list({ orderBy, pageSize: 7, ...(after ? { after } : {}) })).records;
      if (next.length === 0) break;
      seen.push(...next.map((record) => record.id));
      const last = next[next.length - 1];
      after = { values: [String(last.occurredAt), String(last.subject)], id: last.id };
    }
    expect(seen).toEqual(everything.map((record) => record.id));
    expect(new Set(seen).size).toBe(seen.length);
  });

  it("fr_004 an orderBy of three fields is bad_data", async () => {
    const orderBy = ["occurredAt", "subject", "status"].map((field) => ({ field, direction: "asc" as const }));
    expect(refusalOf(await list({ orderBy })).category).toBe("bad_data");
  });

  it("fr_020 draftOwner lists the owner's drafts and every confirmed interaction, never another user's draft", async () => {
    const other = otherPersona();
    const draft = ok(await harness.connector.createRecord(lead(), "interaction", sample.interaction({ status: "draft" })));
    // T006 correction: the option takes the hub user's id, not a persona alias; and with 159 seeded interactions a new
    // draft is past the first page, so the owner's drafts are asked for by status as well.
    const own = idsOf(await store.listRecords(lead(), "interaction", { fields: ["status"], pageSize: 100, where: { status: "draft" }, draftOwner: resolveSeededUserId(LEAD) }));
    expect(own).toContain(draft.id);
    const asOther = ok(await store.listRecords(harness.as(other), "interaction", { fields: ["status"], pageSize: 100, draftOwner: other })).records;
    expect(asOther.map((record) => record.id)).not.toContain(draft.id);
    expect(asOther.every((record) => record.status === "confirmed" || record.responsiblePerson === other)).toBe(true);
  });

  it("fr_035 removal lists the removed interactions of one kind only when includeArchived is set", async () => {
    const created = ok(await harness.connector.createRecord(lead(), "interaction", sample.interaction()));
    ok(await harness.connector.updateRecord(lead(), "interaction", created.id, created.version, { state: "archived", removal: "soft-deleted" }));
    // Pack 2.8.0 seeds one soft-deleted interaction (F-016 FR-031 item 14); it is listed with the new one.
    const seededSoftDeleted = seededInteractions().filter((row) => row.mockSeedForm.srih_removal === "soft-deleted").map((row) => idOf(row, "srih_interactionid"));
    expect(idsOf(await list({ removal: "soft-deleted", includeArchived: true }))).toEqual([...seededSoftDeleted, created.id].sort());
    expect(idsOf(await list({ removal: "archived", includeArchived: true }))).not.toContain(created.id);
    expect(refusalOf(await list({ removal: "soft-deleted" })).category, "removal needs includeArchived").toBe("bad_data");
    expect(idsOf(await list({}))).not.toContain(created.id);
  });

  it("nfr_dat_01 a bad value in any option is bad_data, naming no stored value", async () => {
    const bad: Array<FutureListQuery> = [
      { occurredBetween: { from: "yesterday", to: "tomorrow" } },
      { occurredBetween: { from: "2026-12-02T00:00:00.000Z", to: "2026-12-01T00:00:00.000Z" } },
      { relatedTo: { topics: "not-an-id" } },
      { after: { values: ["x"], id: "not-an-id" } },
      { removal: "deleted" as never, includeArchived: true },
    ];
    for (const query of bad) expect(refusalOf(await list(query)).category, JSON.stringify(query)).toBe("bad_data");
  });
});

describe("TS-34 part D: topics are read and removed (FR-027)", () => {
  it("fr_027 listRelated gives an interaction's topics and disassociate removes one", async () => {
    const interaction = ok(await harness.connector.createRecord(lead(), "interaction", sample.interaction()));
    const topics = [ok(await harness.connector.createRecord(lead(), "topic", { name: "Synthetic topic one" })),
      ok(await harness.connector.createRecord(lead(), "topic", { name: "Synthetic topic two" }))];
    for (const topic of topics) ok(await harness.connector.associate(lead(), "interaction", interaction.id, "topics", topic.id));
    const idsNow = async () => ok(await store.listRelated(lead(), "interaction", interaction.id, "topics")).records.map((record) => record.id).sort();
    expect(await idsNow()).toEqual(topics.map((topic) => topic.id).sort());
    ok(await store.disassociate(lead(), "interaction", interaction.id, "topics", topics[0].id));
    expect(await idsNow()).toEqual([topics[1].id]);
  });

  it("fr_027 disassociate of a topic not on the interaction is not_found, and nothing changes", async () => {
    const interaction = ok(await harness.connector.createRecord(lead(), "interaction", sample.interaction()));
    const result = await store.disassociate(lead(), "interaction", interaction.id, "topics", newId());
    expect(result.status === "failure" && result.error.category).toBe("not_found");
  });
});

describe("TS-34 and TS-07 (mock part) part E: RS-20, a draft is its owner's alone", () => {
  it("fr_020 another persona's draft is not returned, counted, searched or changed, and RS-20 is the rule", async () => {
    const other = harness.as(otherPersona());
    const draft = ok(await harness.connector.createRecord(lead(), "interaction", sample.interaction({ status: "draft", subject: "Draftonlyzebrafish subject" })));

    const read = await harness.connector.readRecord(other, "interaction", draft.id, ["subject"]);
    expect(read.status === "failure" && read.error.category).toBe("not_found");
    const listed = ok(await harness.connector.listRecords(other, "interaction", { fields: ["subject"], pageSize: 100 }));
    expect(listed.records.map((record) => record.id)).not.toContain(draft.id);
    const searched = ok(await harness.connector.searchRecords(other, "Draftonlyzebrafish"));
    expect(searched.hits.map((hit) => hit.id)).not.toContain(draft.id);
    expect(searched.count).toBe(0);
    const changed = await harness.connector.updateRecord(other, "interaction", draft.id, draft.version, { subject: "Taken over" });
    expect(changed.status === "failure" && changed.error.category).toBe("not_found");
    expect(mock().readRow(runId(), "srih_interactions", draft.id)?.srih_subject).toBe("Draftonlyzebrafish subject");
    // The owner still has it.
    expect(ok(await harness.connector.readRecord(lead(), "interaction", draft.id, ["subject"])).subject).toBe("Draftonlyzebrafish subject");
  });

  it("fr_020 a link whose artefact is another persona's draft is not returned or counted either", async () => {
    const other = harness.as(otherPersona());
    const draft = ok(await harness.connector.createRecord(lead(), "interaction", sample.interaction({ status: "draft" })));
    const person = seededLinks()[0];
    const link = ok(await harness.connector.createRecord(lead(), "link", {
      person: idOf(person, "_srih_person_value"), artefact: `interaction:${draft.id}`, role: idOf(person, "_srih_role_value"), roleSource: "user",
    }));
    const listed = ok(await harness.connector.listRecords(other, "link", { where: { artefact: draft.id }, fields: ["role"] }));
    expect(listed.records.map((record) => record.id)).not.toContain(link.id);
    const asOwner = ok(await harness.connector.listRecords(lead(), "link", { where: { artefact: draft.id }, fields: ["role"] }));
    expect(asOwner.records.map((record) => record.id)).toContain(link.id);
  });
});

describe("TS-34 part F: a change set of 2 to 60 writes with associate and disassociate (FR-017)", () => {
  const createWrite = (id: string) => ({ action: "create", table: "interaction", id, fields: sample.interaction() });

  // F-034 CR-06 raised the most writes of a change set from 60 to 200. Whole interactions are large and the mock reads at
  // most 64 KB of body, so 200 of them are not sent here; 200 small writes are tested in admin-record-store-connector.test.ts.
  it("fr_017 2 and 60 writes are accepted, and 1 or 201 are bad_data before any call", async () => {
    for (const count of [2, 60]) {
      const writes = Array.from({ length: count }, () => createWrite(newId()));
      const result = await store.applyChangeSet(lead(), writes);
      expect(result.status, `${count} writes`).toBe("success");
    }
    const before = harness.running.manager.status(runId())?.requestLog?.length ?? 0;
    for (const count of [1, 201]) {
      const result = await store.applyChangeSet(lead(), Array.from({ length: count }, () => createWrite(newId())));
      expect(refusalOf(result).category, `${count} writes`).toBe("bad_data");
    }
    expect(harness.running.manager.status(runId())?.requestLog?.length ?? 0).toBe(before);
  });

  it("fr_017 an interaction, a link and a topic are saved together, and a topic is taken off in a later set", async () => {
    const interactionId = newId();
    const topic = ok(await harness.connector.createRecord(lead(), "topic", { name: "Synthetic topic for the set" }));
    const person = seededLinks()[0];
    const linkId = newId();
    ok(await store.applyChangeSet(lead(), [
      createWrite(interactionId),
      { action: "create", table: "link", id: linkId, fields: { person: idOf(person, "_srih_person_value"), artefact: `interaction:${interactionId}`, role: idOf(person, "_srih_role_value"), roleSource: "user" } },
      { action: "associate", table: "interaction", id: interactionId, relationship: "topics", targetId: topic.id },
    ]));
    expect(mock().readRow(runId(), "srih_links", linkId)).toBeDefined();
    expect(ok(await store.listRelated(lead(), "interaction", interactionId, "topics")).records.map((record) => record.id)).toEqual([topic.id]);
    ok(await store.applyChangeSet(lead(), [
      { action: "disassociate", table: "interaction", id: interactionId, relationship: "topics", targetId: topic.id },
      { action: "update", table: "interaction", id: interactionId, version: ok(await harness.connector.readRecord(lead(), "interaction", interactionId, ["status"])).version, changes: { subject: "Retitled" } },
    ]));
    expect(ok(await store.listRelated(lead(), "interaction", interactionId, "topics")).records).toEqual([]);
  });

  it("fr_017 none is applied when one write fails", async () => {
    const firstId = newId();
    const failing = { action: "update", table: "interaction", id: newId(), version: 'W/"1"', changes: { subject: "Never saved" } };
    const result = await store.applyChangeSet(lead(), [createWrite(firstId), createWrite(newId()), failing]);
    expect(result.status).toBe("failure");
    expect(mock().readRow(runId(), "srih_interactions", firstId)).toBeUndefined();
  });
});

describe("TS-34 the same result shape from the mock and the connector (SIM-CON-08)", () => {
  it("sim_con_08 each new read has the shape the sandbox suite expects: id and version on every row", async () => {
    const topic = ok(await harness.connector.createRecord(lead(), "topic", { name: "Synthetic topic for the shape" }));
    const interaction = ok(await harness.connector.createRecord(lead(), "interaction", sample.interaction()));
    ok(await harness.connector.associate(lead(), "interaction", interaction.id, "topics", topic.id));
    const related = ok(await store.listRelated(lead(), "interaction", interaction.id, "topics"));
    expect(Object.keys(related).sort()).toEqual(["records"]);
    expect(related.records[0]).toMatchObject({ id: topic.id, version: expect.any(String) });
    const listed = ok(await store.listRecords(lead(), "interaction", { fields: ["subject"], pageSize: 1, linkedPersonIn: [idOf(seededLinks()[0], "_srih_person_value")] }));
    expect(Object.keys(listed).every((key) => key === "records" || key === "nextCursor")).toBe(true);
    expect(listed.records[0]).toMatchObject({ id: expect.any(String), version: expect.any(String), subject: expect.any(String) });
  });
});

// ----- the five fault modes for each new operation (FR-028, SIM-MCK-05) -----
type Outcome = ConnectorResult<unknown>;
/** What a write does to the store: a number read from it, and how much one successful write changes that number. */
interface Effect { measure(started: RegisterStoreHarness): number | Promise<number>; change: number }
type NewOperation = { name: string; call(started: RegisterStoreHarness): Promise<Outcome> } & ({ kind: "read" } | { kind: "write"; effect: Effect });
const SEEDED_PERSON = () => idOf(seededLinks()[0], "_srih_person_value");
const SEEDED_INTERACTION = () => idOf(seededInteractions()[0], "srih_interactionid");
const asStore = (started: RegisterStoreHarness) => started.connector as unknown as InteractionStore;

/** A seeded interaction of the network scope and general level that holds a topic, and that topic. */
function seededWithTopic(): { id: string; topic: string } {
  const row = seededInteractions().find((candidate) => Array.isArray(candidate.mockSeedForm["@srih.topics"])
    && candidate.mockSeedForm.srih_status === "confirmed" && candidate.mockSeedForm.statecode === 0
    && candidate.mockSeedForm.srih_scope === 100000000 && candidate.mockSeedForm.srih_sensitivity === 100000000);
  if (!row) throw new Error("The seed holds no general network interaction with a topic.");
  return { id: idOf(row, "srih_interactionid"), topic: (row.mockSeedForm["@srih.topics"] as string[])[0] };
}

/** A seeded interaction of the network scope and general level that is removed, so a restore of it is accepted. */
function seededRemoved(): string {
  const row = seededInteractions().find((candidate) => candidate.mockSeedForm.statecode === 1 && candidate.mockSeedForm.srih_removal !== undefined
    && candidate.mockSeedForm.srih_scope === 100000000 && candidate.mockSeedForm.srih_sensitivity === 100000000);
  if (!row) throw new Error("The seed holds no removed general network interaction.");
  return idOf(row, "srih_interactionid");
}

/** An active seeded topic that `seededWithTopic` does not hold. */
function otherTopic(): string {
  const held = seededInteractions().find((candidate) => idOf(candidate, "srih_interactionid") === seededWithTopic().id)!.mockSeedForm["@srih.topics"] as string[];
  const topic = seedRowsOf("srih_topics").map((row) => idOf(row, "srih_topicid")).find((id) => !held.includes(id));
  if (!topic) throw new Error("The seed holds no second topic.");
  return topic;
}

const storedRows = (s: RegisterStoreHarness) => s.running.mock.readRows(s.running.run.runId, "srih_interactions");
const interactionCount = (s: RegisterStoreHarness) => storedRows(s).length;
const removedCount = (s: RegisterStoreHarness) => storedRows(s).filter((row) => row.statecode === 1).length;
const versionIn = (s: RegisterStoreHarness, id: string) => s.running.mock.readVersion(s.running.run.runId, "srih_interactions", id) ?? "no-version";
/** 1 when `seededWithTopic` holds the topic, else 0. Read with no fault, so the measure itself cannot be faulted. */
async function holdsTopic(s: RegisterStoreHarness, topic: string): Promise<number> {
  s.running.setFault("none");
  const related = ok(await asStore(s).listRelated(s.as(LEAD), "interaction", seededWithTopic().id, "topics"));
  return related.records.filter((record) => record.id === topic).length;
}

// A page of 50: the mock caps a reply at 100 rows, so on a full page its repeated row would take another's place.
const listed = (query: Omit<FutureListQuery, "fields">) => (started: RegisterStoreHarness) =>
  asStore(started).listRecords(started.as(LEAD), "interaction", { fields: ["subject"], pageSize: 50, ...query });
const TWO_FIELDS = [{ field: "occurredAt", direction: "desc" as const }, { field: "subject", direction: "asc" as const }];
const FAR_FUTURE = "2999-01-01T00:00:00.000Z";

const NEW_OPERATIONS: NewOperation[] = [
  { name: "listRecords linkedPersonIn", kind: "read", call: (s) => listed({ linkedPersonIn: [SEEDED_PERSON()] })(s) },
  { name: "listRecords textContains", kind: "read", call: listed({ textContains: "meeting" }) },
  { name: "listRecords occurredBetween", kind: "read", call: listed({ occurredBetween: { from: "2000-01-01T00:00:00.000Z", to: FAR_FUTURE } }) },
  { name: "listRecords relatedTo", kind: "read", call: (s) => listed({ relatedTo: { topics: seededWithTopic().topic } })(s) },
  { name: "listRecords orderBy two fields", kind: "read", call: listed({ orderBy: TWO_FIELDS }) },
  { name: "listRecords after", kind: "read", call: listed({ orderBy: TWO_FIELDS, after: { values: [FAR_FUTURE, "a"], id: "00000000-0000-4000-8000-000000000000" } }) },
  { name: "listRecords draftOwner", kind: "read", call: (s) => listed({ draftOwner: resolveSeededUserId(LEAD) })(s) },
  { name: "listRecords removal", kind: "read", call: listed({ removal: "soft-deleted", includeArchived: true }) },
  { name: "listRelated", kind: "read", call: (s) => asStore(s).listRelated(s.as(LEAD), "interaction", seededWithTopic().id, "topics") },
  {
    name: "createRecord with a type code", kind: "write",
    call: (s) => s.connector.createRecord(s.as(LEAD), "interaction", sample.interaction()),
    effect: { measure: interactionCount, change: 1 },
  },
  {
    name: "updateRecord removal", kind: "write",
    call: (s) => s.connector.updateRecord(s.as(LEAD), "interaction", seededWithTopic().id, versionIn(s, seededWithTopic().id), { state: "archived", removal: "soft-deleted" }),
    effect: { measure: removedCount, change: 1 },
  },
  {
    name: "disassociate", kind: "write",
    call: (s) => asStore(s).disassociate(s.as(LEAD), "interaction", seededWithTopic().id, "topics", seededWithTopic().topic),
    effect: { measure: (s) => holdsTopic(s, seededWithTopic().topic), change: -1 },
  },
  {
    name: "restoreRecord", kind: "write",
    call: (s) => asStore(s).restoreRecord(s.as(LEAD), "interaction", seededRemoved(), versionIn(s, seededRemoved())),
    effect: { measure: removedCount, change: -1 },
  },
  {
    name: "applyChangeSet 60 writes", kind: "write",
    call: (s) => asStore(s).applyChangeSet(s.as(LEAD), Array.from({ length: 60 }, () => ({ action: "create", table: "interaction", id: newId(), fields: sample.interaction() }))),
    effect: { measure: interactionCount, change: 60 },
  },
  {
    name: "applyChangeSet associate and disassociate", kind: "write",
    call: (s) => asStore(s).applyChangeSet(s.as(LEAD), [
      { action: "disassociate", table: "interaction", id: seededWithTopic().id, relationship: "topics", targetId: seededWithTopic().topic },
      { action: "associate", table: "interaction", id: seededWithTopic().id, relationship: "topics", targetId: otherTopic() },
    ]),
    effect: { measure: (s) => holdsTopic(s, otherTopic()), change: 1 },
  },
];

let started: RegisterStoreHarness | undefined;
afterEach(async () => { await started?.close(); started = undefined; });

async function startWith(mode: FaultMode): Promise<RegisterStoreHarness> {
  // The slow delay and the call budget are shortened; the throttled wait is longer than the budget, so the connector
  // ends as throttled at once instead of waiting (as record-store-f014-faults.test.ts does).
  started = await startRegisterStoreHarness(
    { slowDelayMilliseconds: 400, retryAfterSeconds: 1 },
    { backOffMilliseconds: 1, attemptTimeoutMilliseconds: 100, callBudgetMilliseconds: 900 },
  );
  started.running.setFault(mode);
  return started;
}

const categoryOf = (result: Outcome) => (result.status === "failure" ? result.error.category : "success");

describe.each(NEW_OPERATIONS)("FR-028 five fault modes: $name", (operation) => {
  it("sim_mck_05 down gives unavailable", async () => {
    expect(categoryOf(await operation.call(await startWith("down")))).toBe("unavailable");
  });
  it("sim_mck_05 slow gives timeout", async () => {
    expect(categoryOf(await operation.call(await startWith("slow")))).toBe("timeout");
  });
  it("sim_mck_05 throttled gives throttled", async () => {
    expect(categoryOf(await operation.call(await startWith("throttled")))).toBe("throttled");
  });
  it("sim_mck_05 bad data: a read and a change set give bad_data with nothing applied, a single write is applied", async () => {
    const faulty = await startWith("bad_data");
    if (operation.kind === "read") {
      expect(categoryOf(await operation.call(faulty))).toBe("bad_data");
      return;
    }
    // A single write's reply has no body to be malformed: the mock applies it, as for every F-005 write.
    const isChangeSet = operation.name.startsWith("applyChangeSet");
    await expectWrite(faulty, "bad_data", operation, isChangeSet ? "bad_data" : "success", isChangeSet ? 0 : operation.effect.change);
  });
  it("sim_mck_05 duplicate: a read gives each row once, a write succeeds and is applied once", async () => {
    const faulty = await startWith("duplicate");
    if (operation.kind === "write") {
      await expectWrite(faulty, "duplicate", operation, "success", operation.effect.change);
      return;
    }
    const ids = (ok(await operation.call(faulty)) as { records: StoredRecord[] }).records.map((record) => record.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  // The limit only stops a hung run: each case starts its own store, which passes 5 s while the whole suite is running.
  // The timeouts the cases check are the connector's own, set in `startWith`.
}, 30_000);

/** Makes one write under a fault and checks both the result the caller gets and what the store then holds. */
async function expectWrite(
  faulty: RegisterStoreHarness, mode: FaultMode, operation: Extract<NewOperation, { kind: "write" }>, category: string, change: number,
): Promise<void> {
  const before = await operation.effect.measure(faulty);
  faulty.running.setFault(mode);
  const result = await operation.call(faulty);
  expect(categoryOf(result)).toBe(category);
  faulty.running.setFault("none");
  expect(await operation.effect.measure(faulty) - before).toBe(change);
}

// T052: the duplicate case above passes when a read fails or finds nothing, so each read is also compared with the same
// read under no fault.
describe.each(NEW_OPERATIONS.filter((operation) => operation.kind === "read"))("FR-028 duplicate rows: $name", (operation) => {
  it("sim_mck_05 duplicate gives the same rows as no fault, and some", async () => {
    const faulty = await startWith("none");
    const idsOfCall = async () => (ok(await operation.call(faulty)) as { records: StoredRecord[] }).records.map((record) => record.id);
    const normal = await idsOfCall();
    faulty.running.setFault("duplicate");
    expect(await idsOfCall()).toEqual(normal);
    expect(normal.length).toBeGreaterThan(0);
  });
});

describe("CR-F016-09 outside simulated mode the hidden-link question is not asked (OI-F016-21)", () => {
  it("fr_021 hasHiddenLinks answers unavailable in sandbox and sends nothing", async () => {
    const sandbox = await startRegisterStoreHarness({}, { mode: "sandbox" });
    try {
      const asked = await sandbox.connector.hasHiddenLinks(sandbox.as(LEAD), "5eed0003-0000-4000-8000-000000000001");
      expect(asked.status === "failure" && asked.error.category).toBe("unavailable");
      expect(sandbox.running.manager.status(sandbox.running.run.runId)?.requestLog ?? []).toHaveLength(0);
    } finally {
      await sandbox.close();
    }
  });
});
