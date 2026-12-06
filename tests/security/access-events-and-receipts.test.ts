// T085 (T-EVT-01, T-EVT-02, T-EVT-03, T-RCP-01, T-RCP-02, T-RCP-03, SC-016, SC-018; FR-034, FR-035, FR-038,
// NFR-SEC-L02, BI-17): the security events the access log sends, and the receipts on its entries, over the answer
// key's scripted events and the real records mock. Each logged request sends one event of its type, naming its entry;
// a failing sender changes no entry and no reply; refusals carry a known door; every allow or refuse entry has a
// receipt; refusals of a hidden, an above-clearance and a missing record cannot be told apart; and the four SC-016
// types are exactly the ones sent. A repair sends one admin.action and nothing else. Synthetic data only.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { logRefusal } from "../../services/bff/src/access/refusal-log";
import { buildAccessEvents, type AccessEventFacts } from "../../services/bff/src/access/security-events";
import { fakeTokenFor, startAccessBackend, startAccessRecords, type AccessBackend } from "../support/access-backend";
import {
  answerKey, entriesOfRequest, LOG_ENTITY_SET, reviewer, runScriptedEvents, scriptedEvents, storedEntries, userOf, type ScriptedRun,
} from "../support/access-scripted-run";
import { API } from "../support/records-mock-client";

type Entry = Record<string, unknown>;
/** SC-016: the only event types the scripted access events may send. */
const SC_016_TYPES = ["access.denied", "permission.change", "record.export", "record.read"];
/** The doors of FR-035 (refusal-log.ts). */
const DOOR_DETAIL = /^door=(backend-for-frontend|background-service);requestId=[A-Za-z0-9_.:-]{1,64}(;|$)/;
const OUT_OF_SCOPE = "5eed0003-0000-4000-8000-000000000107"; // retail-facing, for a network-only engager
const ABOVE_CLEARANCE = "5eed0003-0000-4000-8000-000000000109"; // network / Restricted, for a General engager
const eventOf = (eventId: string) => scriptedEvents.find((event) => event.eventId === eventId)!;
const lead = answerKey.seededHubUsers.find((user) => user.roles.includes("se_lead") && user.clearance.network === "restricted")!;
const now = () => new Date().toISOString();
const typesOf = (sent: readonly AccessEventFacts[]) => sent.flatMap((facts) => buildAccessEvents(facts, now()).map((built) => built.event.type));

/** The set of event types is exactly SC-016's four, each present and no other. */
function expectExactlySc016(types: readonly string[]): void {
  expect([...new Set(types)].sort()).toEqual(SC_016_TYPES);
}

let world: AccessBackend;
let run: ScriptedRun;
let exportRequestId: string;
beforeAll(async () => {
  world = await startAccessBackend();
  run = await runScriptedEvents(world);
  // ASSUMPTION: the answer key's scripted events hold no export, so record.export could never be among them. One
  // export by the lead is added to the run; it is the "export" the task's list names. It holds `network` rows only:
  // an export across two scopes sends one event per scope (data-model section 9), which is not what is proved here.
  exportRequestId = randomUUID();
  await world.recordsFor(lead, exportRequestId).exportRows("interaction", { where: { status: "confirmed", scope: "network" }, pageSize: 5 });
}, 120_000);
afterAll(async () => { await world.close(); });

const factsOfRequest = (requestId: string) => world.events.filter((facts) => facts.requestId === requestId);

describe("T-EVT-01 each logged request sends one event of its type, naming its entry (FR-034)", () => {
  const cases = (): Array<[string, string, string]> => [
    ["EV-002 restricted read", run.requestIdOf["EV-002"], "record.read"],
    ["EV-001 refusal", run.requestIdOf["EV-001"], "access.denied"],
    ["EV-009 settings change", run.requestIdOf["EV-009"], "permission.change"],
    // Until F-049 builds the scope change (CR-F006-04, pr feedback 2 item 6) the route refuses it: one refusal entry
    // and one access.denied. Its permission.change case moves to F-049 with T068.
    ["EV-007 scope change (refused until F-049)", run.requestIdOf["EV-007"], "access.denied"],
    ["export", exportRequestId, "record.export"],
  ];

  it("fr_034 one event each, with the entry's user, outcome and count", () => {
    for (const [label, requestId, type] of cases()) {
      const [entry, ...more] = entriesOfRequest(world, requestId);
      expect(more, label).toEqual([]);
      const sent = factsOfRequest(requestId);
      const built = sent.flatMap((facts) => buildAccessEvents(facts, now()));
      expect(built.map((one) => one.event.type), label).toEqual([type]);
      // The event names its entry by the entry's id; its time is the sender's clock when it is built (data-model §9).
      expect(sent[0].logEntryId, label).toBe(entry.srih_accesslogentryid);
      expect(built[0].event.user, label).toBe(entry.srih_actinguser);
      expect(built[0].event.result, label).toBe(entry.srih_outcome === "refused" ? "denied" : "allowed");
      expect(built[0].event.detail, label).toContain(`rows=${Number(entry.srih_recordcount ?? 0)}`);
    }
  });

  it("sc_016 over the scripted events (and the one export) the types sent are exactly the four of SC-016", () => {
    expectExactlySc016(typesOf(world.events));
  });

  it("sc_016 refusal: a fixture that adds a fifth type fails the check", () => {
    expect(() => expectExactlySc016([...typesOf(world.events), "admin.action"])).toThrow();
  });
});

describe("T-EVT-03 and T-RCP-01 every refusal names a known door; every allow or refuse entry has a receipt (FR-035, FR-038)", () => {
  it("fr_035 every access.denied detail is door=<DoorId>;requestId=<id>", () => {
    const denied = world.events.flatMap((facts) => buildAccessEvents(facts, now())).filter((built) => built.event.type === "access.denied");
    expect(denied.length).toBeGreaterThan(0);
    for (const built of denied) expect(built.event.detail).toMatch(DOOR_DETAIL);
  });

  it("fr_038 every allowed or refused entry holds a receipt", () => {
    const decided = storedEntries(world).filter((entry) => entry.srih_outcome === "allowed" || entry.srih_outcome === "refused");
    expect(decided.length).toBeGreaterThan(0);
    expect(decided.filter((entry) => typeof entry.srih_receipt !== "string")).toEqual([]);
  });

  it("fr_038 only the compliance reviewer may list entries in the store (RS-15)", async () => {
    for (const user of answerKey.seededHubUsers) {
      const reply = await world.records.call(user.hubUserId, "GET", `${API}/${LOG_ENTITY_SET}?$top=1`);
      expect(reply.status, user.personaKey).toBe(user.hubUserId === reviewer.hubUserId ? 200 : 403);
    }
  }, 60_000);
});

describe("T-RCP-02 and T-RCP-03 refusals of a hidden, an above-clearance, a missing and a malformed record look alike", () => {
  /** An entry without what differs between any two requests: its id, time and request. */
  const comparable = ({ srih_accesslogentryid: _id, createdon: _time, srih_requestid: _request, srih_detail: _detail, srih_recordids: _ids, ...rest }: Entry) => rest;

  async function refusedRead(id: string): Promise<{ category?: string; entry: Entry }> {
    const requestId = randomUUID();
    const reply = await world.recordsFor(userOf(eventOf("EV-003").hubUserId), requestId).read("interaction", id);
    const written = entriesOfRequest(world, requestId);
    expect(written).toHaveLength(1);
    return { category: reply.status === "failure" ? reply.error.category : "success", entry: written[0] };
  }

  it("fr_038 out of scope, above clearance and missing give the same reply and the same entry, receipt scope and count 0", async () => {
    const replies = [await refusedRead(OUT_OF_SCOPE), await refusedRead(ABOVE_CLEARANCE), await refusedRead(randomUUID())];
    expect(replies.map((reply) => reply.category)).toEqual(replies.map(() => replies[0].category));
    expect(replies[0].entry).toMatchObject({ srih_outcome: "refused", srih_receipt: "scope", srih_recordcount: 0 });
    expect(replies.map((reply) => comparable(reply.entry))).toEqual(replies.map(() => comparable(replies[0].entry)));
  });

  it("fr_038 a malformed id is written as invalid:<length>, with the missing-record receipt and reply", async () => {
    const missing = await refusedRead(randomUUID());
    const malformedId = "not a record id";
    const malformed = await refusedRead(malformedId);
    expect(malformed.category).toBe(missing.category);
    expect(malformed.entry.srih_recordids).toBe(`invalid:${malformedId.length}`);
    expect(comparable(malformed.entry)).toEqual(comparable(missing.entry));
  });

  it("fr_038 a malformed table is written as invalid:<length>, with the same receipt", async () => {
    const requestId = randomUUID();
    const malformedTable = "Srih Interaction!";
    const user = userOf(eventOf("EV-003").hubUserId);
    await logRefusal({ accessLog: world.accessLog, sendEvents: async () => undefined }, {
      objectId: user.hubUserId, requestId, action: "read", receipt: "scope", recordTable: malformedTable, recordId: randomUUID(),
    });
    const [entry] = entriesOfRequest(world, requestId);
    expect(entry).toMatchObject({ srih_recordtable: `invalid:${malformedTable.length}`, srih_receipt: "scope", srih_recordcount: 0 });
  });
});

describe("T-EVT-02 a failing sender changes no entry and no reply (NFR-SEC-L02)", () => {
  it("nfr_sec_l02 entries are still written, replies are as with a working sender, and event_send_failed is written", async () => {
    const working = await startAccessRecords();
    const failing = await startAccessRecords({ eventsFail: true });
    try {
      const reader = userOf(eventOf("EV-002").hubUserId);
      const refused = userOf(eventOf("EV-003").hubUserId);
      const replies = async (target: typeof working) => [
        await target.recordsFor(reader).read("interaction", ABOVE_CLEARANCE),
        await target.recordsFor(refused).read("interaction", OUT_OF_SCOPE),
      ].map((reply) => (reply.status === "success" ? reply.value.id : reply.error.category));
      expect(await replies(failing)).toEqual(await replies(working));
      const written = (target: typeof working) => target.records.mock.readRows(target.records.run.runId, LOG_ENTITY_SET)
        .map((entry) => [entry.srih_action, entry.srih_outcome, entry.srih_receipt]);
      expect(written(failing)).toEqual(written(working));
      expect(failing.diagnostics.filter((line) => line.includes("event_send_failed"))).toHaveLength(2);
    } finally {
      await working.close();
      await failing.close();
    }
  }, 60_000);
});

describe("SC-018 a repair sends exactly one admin.action and no SC-016 type (separate from the scripted events)", () => {
  it("fr_034 a repair by the repair group: one admin.action whose detail names the repair", async () => {
    const repairWorld = await startAccessBackend();
    try {
      const administrator = answerKey.seededHubUsers.find((user) => user.roles.includes("hub_administrator"))!;
      const rolesRow = async () => {
        const rows = await repairWorld.records.call(administrator.hubUserId, "GET", `${API}/srih_settings?$select=srih_settingid,srih_key,srih_value`, {
          headers: { prefer: "odata.maxpagesize=100" },
        });
        return (rows.body.value as Array<Record<string, string>>).find((row) => row.srih_key === "identity.hubGroupRoles")!;
      };
      const roles = await rolesRow();
      const mappings = JSON.parse(roles.srih_value) as Array<{ groupId: string; roles: string[] }>;
      const repairGroup = mappings.find((entry) => entry.roles.length === 1 && entry.roles[0] === "hub_administrator")!.groupId;
      // The settings are made unusable first: no group is mapped to hub_administrator.
      const broken = await repairWorld.records.call(administrator.hubUserId, "PATCH", `${API}/srih_settings(${roles.srih_settingid})`, {
        headers: { "If-Match": roles["@odata.etag"] }, body: { srih_value: JSON.stringify(mappings.filter((entry) => entry.groupId !== repairGroup)) },
      });
      expect(broken.status, JSON.stringify(broken.body)).toBeLessThan(300);
      const etag = (await rolesRow())["@odata.etag"];
      const before = repairWorld.events.length;
      const reply = await repairWorld.backend.request("/api/v1/access/settings/identity.hubGroupRoles", {
        method: "PUT",
        headers: { authorization: `Bearer ${fakeTokenFor(administrator)}`, "content-type": "application/json", "if-match": etag, "idempotency-key": randomUUID() },
        body: JSON.stringify({ value: [{ groupId: repairGroup, roles: ["hub_administrator"] }] }),
      });
      expect(reply.status, reply.text).toBe(200);
      const built = repairWorld.events.slice(before).flatMap((facts) => buildAccessEvents(facts, now()));
      expect(built.map((one) => one.event.type)).toEqual(["admin.action"]);
      expect(built[0].event.detail).toContain("action=repair_map_group");
    } finally {
      await repairWorld.close();
    }
  }, 60_000);

  // The restore moved to F-049 with T066 and T076 (CR-F006-04); until then it is refused (T-FC-03). Its event case
  // is F-049's.
  it.todo("fr_034 a restore by the repair group: one admin.action with action=repair_restore (F-049, CR-F006-04)");
});
