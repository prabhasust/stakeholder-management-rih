// T080 (T-LOG-01, T-LOG-02, T-LOG-03, T-LOG-04, T-LOG-14, SC-006; FR-015, FR-016, FR-017, FR-035, FS-ACC-08,
// FS-RPT-05, NFR-SEC-L01, NFR-SEC-D05): what the access log holds, read straight from the records mock after the
// answer key's scripted events and a few more requests. Every export, create, change, archive, settings change, scope
// change and refusal writes one entry; a restricted, ring-fenced or opinion-field read writes one entry per request and
// a general read writes none; an administrator's refusal names their role; no entry holds a value, a token or a
// contact detail; a read of more than 100 logged records writes linked parts that "who saw what" finds. Every entry
// matches the overlay contract. Synthetic data only.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadAccessContracts, validateAgainstContract } from "../../connectors/record-store/contract";
import { RecordStoreConnector, type CallContext } from "../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import { createRequestContext } from "../../connectors/shared/request-context";
import { fakeTokenFor, startAccessBackend, type AccessBackend } from "../support/access-backend";
import {
  answerKey, entriesOfRequest, expectedLogEntries, recordIdOf, reviewer, runScriptedEvents, scriptedEvents, storedEntries, tokenBeforeFirstBulkIssue, userOf,
  type ScriptedRun,
} from "../support/access-scripted-run";
import { loadRecordsSeed } from "../support/records-fixtures";
import { ok } from "../support/records-model-fixtures";
import { sample } from "../support/records-samples";

type Entry = Record<string, unknown>;
const personaOf = (hubUserId: string) => answerKey.seededHubUsers.find((user) => user.hubUserId === hubUserId)!;
const firstWith = (test: (user: (typeof answerKey.seededHubUsers)[number]) => boolean) => answerKey.seededHubUsers.find(test)!;

const lead = firstWith((user) => user.roles.includes("se_lead") && user.clearance.network === "restricted");
const networkEngager = firstWith((user) => user.roles.includes("engager") && user.clearance.network === "general" && user.holdsColumnProfile);
const retailEngager = firstWith((user) => user.roles.includes("engager") && user.clearance["retail-facing"] === "sensitive");
const administrators = [firstWith((user) => user.roles.includes("hub_administrator")), firstWith((user) => user.roles.includes("support_admin"))];

/**
 * Seeded interactions (sys-006): 106 is network / General with no opinion value (102, say, holds a sentiment, so its
 * read is rightly logged), 107 retail-facing / General, 109 network / Restricted.
 */
const GENERAL_INTERACTION = "5eed0003-0000-4000-8000-000000000106";
/** A list column holds one value a line (access-log.ts). */
const listOf = (column: unknown) => String(column).split("\n");
const RING_FENCED_INTERACTION = "5eed0003-0000-4000-8000-000000000107";
const RESTRICTED_INTERACTION = "5eed0003-0000-4000-8000-000000000109";
/** The opinion value written into a new interaction; no entry may ever hold it. */
const OPINION_VALUE = "Synthetic opinion they favour option two";
const eventOf = (eventId: string) => scriptedEvents.find((event) => event.eventId === eventId)!;

let world: AccessBackend;
let run: ScriptedRun;
beforeAll(async () => {
  world = await startAccessBackend();
  run = await runScriptedEvents(world);
}, 120_000);
afterAll(async () => { await world.close(); });

/** One request through AccessControlledRecords as `user`; gives back the entries it wrote. */
async function entriesOf(user: Parameters<AccessBackend["recordsFor"]>[0], call: (records: ReturnType<AccessBackend["recordsFor"]>) => Promise<unknown>): Promise<Entry[]> {
  const requestId = randomUUID();
  await call(world.recordsFor(user, requestId));
  return entriesOfRequest(world, requestId);
}

/** Makes records as the executive alias, around the access rules and the log: arrangement only (as scope-change-fixtures). */
function maker(): { connector: RecordStoreConnector; context: () => CallContext } {
  const connector = new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: world.records.baseUrl, caCertificatePem: world.records.certificatePem });
  const context = (): CallContext => ({
    identity: { kind: "signed-in", reference: "SEED-USER-004" }, userToken: world.records.run.tokens["SEED-USER-004"], requestContext: createRequestContext(),
  });
  return { connector, context };
}

/** The facts every entry must hold: who, when, which record or setting, what and how it ended (FR-015). */
function expectWhoWhenWhatOutcome(entry: Entry, user: string, action: string, outcome: string): void {
  expect(entry).toMatchObject({ srih_actinguser: user, srih_action: action, srih_outcome: outcome });
  expect(typeof entry.createdon).toBe("string");
  expect(entry.srih_recordids ?? entry.srih_settingkey).toBeTruthy();
}

describe("T-LOG-01 one entry for each change, export and refusal (FR-015)", () => {
  it("fr_015 create, change, archive and export as the lead each write one entry naming the record", async () => {
    // ASSUMPTION: a create is the one change with two entries. The first is written before the store call (FR-017)
    // when no id exists yet; the second names the new record once it exists (pr feedback 1 item 9). Exactly one
    // entry names the record, which is what this test holds T-LOG-01's "one entry" to.
    const created = await entriesOf(lead, (records) => records.create("interaction", sample.interaction({ responsiblePerson: lead.hubUserId })));
    const naming = created.filter((entry) => entry.srih_recordids !== undefined);
    expect(created.map((entry) => [entry.srih_action, entry.srih_outcome])).toEqual([["create", "allowed"], ["create", "allowed"]]);
    expect(naming).toHaveLength(1);
    expectWhoWhenWhatOutcome(naming[0], lead.hubUserId, "create", "allowed");

    const id = String(naming[0].srih_recordids);
    const version = ok(await world.recordsFor(lead).read("interaction", id, ["subject"])).version;
    const changed = await entriesOf(lead, (records) => records.update("interaction", id, version, { subject: "Synthetic meeting moved" }));
    expect(changed.map((entry) => entry.srih_action)).toEqual(["edit"]);
    expectWhoWhenWhatOutcome(changed[0], lead.hubUserId, "edit", "allowed");

    // F-016 CR-F016-02 B and F-021 CR-F021-02 A: the hub's archive of an interaction or a commitment is the Data Steward's
    // alone, so the lead archives a position made for this step. The entry's shape is what this test holds.
    const commitment = ok(await world.recordsFor(lead).create("position", sample.position({ responsiblePerson: lead.hubUserId })));
    const latest = ok(await world.recordsFor(lead).read("position", commitment.id, ["title"])).version;
    const archived = await entriesOf(lead, (records) => records.archive("position", commitment.id, latest));
    expect(archived.map((entry) => entry.srih_action)).toEqual(["archive"]);
    expectWhoWhenWhatOutcome(archived[0], lead.hubUserId, "archive", "allowed");

    const exported = await entriesOf(lead, (records) => records.exportRows("interaction", { where: { status: "confirmed" }, pageSize: 5 }));
    expect(exported.map((entry) => entry.srih_action)).toEqual(["export"]);
    expectWhoWhenWhatOutcome(exported[0], lead.hubUserId, "export", "allowed");
  });

  // EV-007, the scope change, is refused until F-049 builds it (CR-F006-04, pr feedback 2 item 6).
  it.each([["EV-009", "settings-change", "allowed"], ["EV-007", "scope-change", "refused"], ["EV-001", "read", "refused"]])(
    "fr_015 the scripted %s writes one %s entry, %s",
    (eventId, action, outcome) => {
      const written = entriesOfRequest(world, run.requestIdOf[eventId]);
      expect(written).toHaveLength(1);
      expectWhoWhenWhatOutcome(written[0], eventOf(eventId).hubUserId, action, outcome);
    },
  );
});

describe("T-LOG-02 a logged read writes one entry per request; a general read writes none (FR-016)", () => {
  it("fr_016 a restricted read is one entry with the record's id and count", () => {
    const written = entriesOfRequest(world, run.requestIdOf["EV-002"]);
    expect(written).toHaveLength(1);
    expect(written[0]).toMatchObject({ srih_receipt: "sensitivity", srih_recordids: RESTRICTED_INTERACTION, srih_recordcount: 1 });
  });

  it("fr_016 a ring-fenced read is one entry with receipt scope", async () => {
    const written = await entriesOf(retailEngager, (records) => records.read("interaction", RING_FENCED_INTERACTION));
    expect(written).toHaveLength(1);
    expect(written[0]).toMatchObject({ srih_action: "read", srih_outcome: "allowed", srih_receipt: "scope", srih_recordids: RING_FENCED_INTERACTION, srih_recordcount: 1 });
  });

  it("fr_016 an opened opinion field is one entry naming the field, never its value", async () => {
    const { connector, context } = maker();
    const made = ok(await connector.createRecord(context(), "interaction", sample.interaction({ notes: OPINION_VALUE, responsiblePerson: networkEngager.hubUserId })));
    // Owned by the reader on purpose: another user's draft is missing to them (F-016 CR-F016-02 A), and this test is about the field.
    const written = await entriesOf(networkEngager, (records) => records.read("interaction", made.id));
    expect(written).toHaveLength(1);
    expect(written[0]).toMatchObject({ srih_receipt: "field", srih_recordids: made.id, srih_recordcount: 1 });
    expect(listOf(written[0].srih_fieldnames)).toContain("notes");
  });

  it("fr_016 a general read with no opinion value writes no entry", async () => {
    const written = await entriesOf(networkEngager, (records) => records.read("interaction", GENERAL_INTERACTION));
    expect(written).toEqual([]);
  });
});

describe("T-LOG-03 an administrator's refused restricted read names their role (FR-035)", () => {
  it.each(administrators.map((user) => [user.personaKey, user]))("fr_035 %s", async (_name, user) => {
    const written = await entriesOf(user, (records) => records.read("interaction", RESTRICTED_INTERACTION));
    expect(written).toHaveLength(1);
    expect(written[0]).toMatchObject({ srih_action: "read", srih_outcome: "refused" });
    expect(String(written[0].srih_detail)).toMatch(/(^|;)adminRole=[a-z_]+(;|$)/);
  });
});

describe("T-LOG-14 a read of more than 100 logged records writes linked parts (FR-015, data-model section 8)", () => {
  /** The seeded bulk issues are retail-facing; this adds enough more to make 250 for the second read. */
  async function addRetailIssues(count: number): Promise<void> {
    const { connector, context } = maker();
    for (let made = 0; made < count; made += 1) ok(await connector.createRecord(context(), "issue", sample.issue({ scope: "retail-facing" })));
  }

  async function whoSawRecord(recordId: string): Promise<string[]> {
    const query = new URLSearchParams({ record: `srih_issue:${recordId}`, pageSize: "100" });
    const reply = await world.backend.request(`/api/v1/access-log/entries?${query.toString()}`, { headers: { authorization: `Bearer ${fakeTokenFor(reviewer)}` } });
    expect(reply.status, reply.text).toBe(200);
    return (reply.json().entries as Array<{ requestId: string }>).map((entry) => entry.requestId);
  }

  function expectParts(written: Entry[], total: number, partSizes: number[]): string[] {
    expect(written.map((entry) => [entry.srih_partnumber, entry.srih_partcount, entry.srih_recordcount]))
      .toEqual(partSizes.map((_size, index) => [index + 1, partSizes.length, total]));
    const ids = written.flatMap((entry) => listOf(entry.srih_recordids));
    expect(written.map((entry) => listOf(entry.srih_recordids).length)).toEqual(partSizes);
    expect(new Set(ids).size).toBe(total);
    return ids;
  }

  it("fr_015 the pack's bulk read gives 2 parts and 250 give 3, and who saw what finds the 101st and the 250th", async () => {
    // The size of the first read is the pack's own count (the answer key's EV-005 entry), not a number typed here: pack 2.7.0
    // added two retail-facing issues (F-050 DS-TRUST-4 and -5) to the 101 bulk ones and pack 2.18.0 one more (F-026's
    // accountability issue), so it is 104 (parts of 100 and 4), and the next pack that adds one will change the key and not
    // this test.
    const reader = userOf(eventOf("EV-005").hubUserId);
    const firstRead = expectedLogEntries.find((entry) => entry.eventId === "EV-005")!.recordCount as number;
    expect(firstRead, "the pack's bulk read is more than 100 records").toBeGreaterThan(100);
    const firstIds = expectParts(entriesOfRequest(world, run.requestIdOf["EV-005"]).sort(byPart), firstRead, [100, firstRead - 100]);
    expect(await whoSawRecord(firstIds[100])).toContain(run.requestIdOf["EV-005"]);

    await addRetailIssues(250 - firstRead);
    const token = await tokenBeforeFirstBulkIssue(world, reader);
    const requestId = randomUUID();
    ok(await world.recordsFor(reader, requestId).changesSince("issue", token));
    const secondIds = expectParts(entriesOfRequest(world, requestId).sort(byPart), 250, [100, 100, 50]);
    expect(await whoSawRecord(secondIds[249])).toContain(requestId);
  }, 120_000);
});

const byPart = (left: Entry, right: Entry) => Number(left.srih_partnumber) - Number(right.srih_partnumber);

describe("T-LOG-04 and SC-006 no entry holds a value, a token or a contact detail; every entry matches the contract", () => {
  /** Every seeded text that could be a value: it has a space or an `@` (names, titles, notes, addresses). */
  function seededValues(): string[] {
    const values = loadRecordsSeed().records.flatMap((record) => Object.values(record.mockSeedForm));
    return [...new Set(values.filter((value): value is string => typeof value === "string" && /[ @]/.test(value)))];
  }

  it("nfr_sec_l01 0 seeded values, tokens or opinion values in any entry", () => {
    const tokens = [...Object.values(world.records.run.tokens), world.records.run.serviceToken, fakeTokenFor(reviewer)];
    const forbidden = [...seededValues(), ...tokens, OPINION_VALUE];
    const texts = storedEntries(world).map((entry) => JSON.stringify(entry));
    expect(texts.length).toBeGreaterThan(0);
    expect(forbidden.filter((value) => texts.some((text) => text.includes(value)))).toEqual([]);
  });

  it("fr_015 every entry validates against the overlay's AccessLogEntryCreate (the store's two columns aside)", () => {
    const contract = loadAccessContracts();
    for (const { createdon, _createdby_value, ...written } of storedEntries(world)) {
      expect(typeof createdon).toBe("string");
      expect(String(_createdby_value)).toMatch(/^[0-9a-f-]{36}$/);
      expect(validateAgainstContract(contract, "AccessLogEntryCreate", written), JSON.stringify(written)).toEqual([]);
    }
  });
});

/** Every scripted user is in the answer key; a missing one would make the tests above prove nothing. */
it("the scripted users are seeded", () => {
  for (const event of scriptedEvents) expect(personaOf(event.hubUserId)).toBeDefined();
  expect(recordIdOf(eventOf("EV-002").target)).toBe(RESTRICTED_INTERACTION);
});
