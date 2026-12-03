// T083 (T-LOG-08, T-LOG-09, T-FC-02 gap part, SC-014 log part; FR-018, FR-030, FR-017, NFR-RF-05): the compliance
// reviewer's "who saw what", GET /api/v1/access-log/entries, through the backend over the real records mock.
// The answer key's scripted events run first; the reviewer's answer for one record and for one period is then their
// expected entries, in time order. Every request for the log, allowed or refused, writes one `log-read` entry with what
// was asked and how many came back. Every other role is refused, and the records mock lets only the reviewer list
// entries (RS-15). A settings change with no entry shows as a `gap` until its entry is written late. Synthetic data only.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { buildAccessEvents } from "../../services/bff/src/access/security-events";
import { fakeTokenFor, startAccessBackend, type AccessBackend } from "../support/access-backend";
import {
  answerKey, entriesOfRequest, expectedLogEntries, LOG_ENTITY_SET, recordIdOf, reviewer, runScriptedEvents, scriptedEvents,
  type ScriptedRun,
} from "../support/access-scripted-run";
import { validateSchema } from "../support/contract-validator";
import { API } from "../support/records-mock-client";

const CONTRACT = "specs/006-access-model/contracts/access-bff.openapi.yaml";
type User = Pick<SeededHubUserEntry, "hubUserId" | "groupIds">;
interface Entry { id: string; time: string; requestId: string; action: string; outcome: string; receipt?: string; recordCount?: number; recordIds?: string[] }

const notReviewers = answerKey.seededHubUsers.filter((user) => !user.roles.includes("compliance_reviewer"));
const administrator = answerKey.seededHubUsers.find((user) => user.roles.includes("hub_administrator"))!;
/**
 * Events whose expected entry the answer key gives but the log cannot hold as given; reported to the reviewer as
 * answer-key defects (the key is generated, never edited by hand):
 * - EV-011: its log refused every write, so no entry of it can be in the log; the key lists it as `failed`.
 * - EV-008: EV-007 has just moved the person to retail-facing, so the network-only engager no longer sees it and the
 *   refusal is the unseen-record refusal, receipt `scope` (AM-04, decideScopeChange); the key expects `action`.
 * - EV-007: the scope change moved to F-049 (CR-F006-04). Until it is built the route refuses it, so its entry is
 *   `refused`; the key expects the change F-049 builds. EV-008 and EV-011 go to F-049 with decision 18.
 */
const NOT_COMPARED_EVENT_IDS = [...scriptedEvents.filter((event) => event.logWritable === false).map((event) => event.eventId), "EV-007", "EV-008"];

let world: AccessBackend;
let run: ScriptedRun;
beforeAll(async () => {
  world = await startAccessBackend();
  run = await runScriptedEvents(world);
}, 120_000);
afterAll(async () => { await world.close(); });

const readLog = (query: Record<string, string>, user: User = reviewer, requestId: string = randomUUID()) =>
  world.backend.request(`/api/v1/access-log/entries?${new URLSearchParams(query).toString()}`, {
    headers: { authorization: `Bearer ${fakeTokenFor(user)}`, "x-request-id": requestId },
  });

/** What the answer key names of an entry: its action, outcome, and its receipt and count where the key gives them. */
const shapeOf = (entry: { action: string; outcome: string; receipt?: string; recordCount?: number }) => ({
  action: entry.action, outcome: entry.outcome,
  ...(entry.receipt === undefined ? {} : { receipt: entry.receipt }),
  ...(entry.recordCount === undefined ? {} : { recordCount: entry.recordCount }),
});

/** Every page of one query, following nextCursor. */
async function allPages(query: Record<string, string>): Promise<Entry[]> {
  const entries: Entry[] = [];
  let cursor: string | undefined;
  do {
    const reply = await readLog(cursor === undefined ? query : { ...query, cursor });
    expect(reply.status, reply.text).toBe(200);
    expect(validateSchema(CONTRACT, "AccessLogPage", reply.json())).toEqual([]);
    entries.push(...reply.json().entries);
    cursor = reply.json().nextCursor;
  } while (cursor !== undefined);
  return entries;
}

describe("T-LOG-08 the reviewer's who saw what (FR-018, Story 4 scenario 6)", () => {
  it("fr_018 for one record: the expected entries of the events that read it, in time order", async () => {
    const recordId = recordIdOf(scriptedEvents.find((event) => event.operation === "log-read")!.target.split(" for ")[1]);
    const readers = scriptedEvents.filter((event) => event.operation === "read" && event.target.includes(recordId)).map((event) => event.eventId);
    const reply = await readLog({ record: `srih_interaction:${recordId}` });

    expect(reply.status, reply.text).toBe(200);
    expect(reply.headers["cache-control"]).toBe("no-store");
    expect(validateSchema(CONTRACT, "AccessLogPage", reply.json())).toEqual([]);
    const entries = reply.json().entries as Entry[];
    expect(entries.map(shapeOf)).toEqual(expectedLogEntries.filter((entry) => readers.includes(entry.eventId)).map(shapeOf));
    expect(entries.map((entry) => entry.requestId)).toEqual(readers.map((eventId) => run.requestIdOf[eventId]));
  });

  it("fr_018 for one period: every expected entry of the scripted run, in time order", async () => {
    const entries = await allPages({ from: run.from, to: run.to, pageSize: "100" });
    const compared = Object.entries(run.requestIdOf).filter(([eventId]) => !NOT_COMPARED_EVENT_IDS.includes(eventId)).map(([, requestId]) => requestId);
    const ofTheRun = entries.filter((entry) => compared.includes(entry.requestId));

    // Each entry holds at least the fields the key gives (a scope change also carries its count of 1, for example).
    expect(ofTheRun).toMatchObject(expectedLogEntries.filter((entry) => !NOT_COMPARED_EVENT_IDS.includes(entry.eventId)).map(shapeOf));
    expect(entries.map((entry) => entry.time)).toEqual([...entries.map((entry) => entry.time)].sort());
  });

  it("nfr_rf_05 paging by cursor gives the same entries as one page", async () => {
    const onePage = await allPages({ from: run.from, to: run.to, pageSize: "100" });
    const smallPages = await allPages({ from: run.from, to: run.to, pageSize: "3" });
    expect(smallPages.map((entry) => entry.id)).toEqual(onePage.map((entry) => entry.id));
  });
});

describe("T-LOG-09 every request for the log is itself logged (FR-030, SC-014)", () => {
  it("fr_030 an allowed request writes one log-read entry with what was asked and how many came back, and no entry content", async () => {
    const requestId = randomUUID();
    const recordId = recordIdOf(scriptedEvents[1].target);
    const reply = await readLog({ record: `srih_interaction:${recordId}` }, reviewer, requestId);

    expect(reply.status).toBe(200);
    const written = entriesOfRequest(world, requestId);
    expect(written).toHaveLength(1);
    expect(written[0]).toMatchObject({
      srih_action: "log-read", srih_outcome: "allowed", srih_receipt: "role", srih_actinguser: reviewer.hubUserId,
      srih_queryrecord: `srih_interaction:${recordId}`, srih_entriesreturned: reply.json().entries.length,
    });
    expect(written[0].srih_recordids).toBeUndefined();
  });

  it("fr_030 a refused request writes one refused log-read entry with the period asked, and sends access.denied", async () => {
    const requestId = randomUUID();
    const eventsBefore = world.events.length;
    const reply = await readLog({ from: run.from, to: run.to }, administrator, requestId);

    expect(reply.status).toBe(403);
    const written = entriesOfRequest(world, requestId);
    expect(written).toHaveLength(1);
    expect(written[0]).toMatchObject({
      srih_action: "log-read", srih_outcome: "refused", srih_receipt: "action", srih_actinguser: administrator.hubUserId,
      srih_queryfrom: run.from, srih_queryto: run.to, srih_recordcount: 0,
    });
    const sent = world.events.slice(eventsBefore);
    expect(sent.flatMap((facts) => buildAccessEvents(facts, new Date().toISOString()).map((built) => built.event.type))).toEqual(["access.denied"]);
  });

  it("sc_014 the reviewer reads the refused request's entry in the period", async () => {
    const requestId = randomUUID();
    const from = new Date().toISOString();
    await readLog({ from: run.from, to: run.to }, administrator, requestId);
    const entries = await allPages({ from, to: new Date(Date.now() + 1000).toISOString() });
    expect(entries.filter((entry) => entry.requestId === requestId).map(shapeOf)).toEqual([
      { action: "log-read", outcome: "refused", receipt: "action", recordCount: 0 },
    ]);
  });
});

describe("T-LOG-09 every role but the compliance reviewer is refused (FR-018, S-19)", () => {
  it("fr_018 each of the other seeded users gets 403 and no entry", async () => {
    for (const user of notReviewers) {
      const reply = await readLog({ from: run.from, to: run.to }, user);
      expect(reply.status, user.personaKey).toBe(403);
      expect(reply.json().entries, user.personaKey).toBeUndefined();
    }
  }, 120_000);

  it("rs_15 the records mock lists entries for the reviewer only; every other user and the service identity get 403", async () => {
    const path = `${API}/${LOG_ENTITY_SET}?$orderby=createdon asc&$top=5`;
    expect((await world.records.call(reviewer.hubUserId, "GET", path)).status).toBe(200);
    expect((await world.records.call(undefined, "GET", path, { credential: world.records.run.serviceToken })).status).toBe(403);
    for (const user of notReviewers) expect((await world.records.call(user.hubUserId, "GET", path)).status, user.personaKey).toBe(403);
  }, 60_000);
});

describe("input limits of the entries route", () => {
  it.each([
    ["record and a period together", { record: `srih_interaction:${randomUUID()}`, from: "2026-01-01T00:00:00Z", to: "2026-01-02T00:00:00Z" }, "record"],
    ["neither a record nor a period", {}, "record"],
    ["a record that is not table:uuid", { record: "srih_interaction:not-an-id" }, "record"],
    ["a period with no time zone", { from: "2026-01-01T00:00:00", to: "2026-01-02T00:00:00Z" }, "from"],
    ["to before from", { from: "2026-01-02T00:00:00Z", to: "2026-01-01T00:00:00Z" }, "to"],
    ["a span over 366 days", { from: "2024-01-01T00:00:00Z", to: "2026-01-01T00:00:00Z" }, "to"],
    ["a page size over 100", { record: `srih_interaction:${randomUUID()}`, pageSize: "101" }, "pageSize"],
    ["an undeclared parameter", { record: `srih_interaction:${randomUUID()}`, role: "compliance_reviewer" }, "role"],
    ["a cursor this service did not issue", { record: `srih_interaction:${randomUUID()}`, cursor: "not-a-cursor" }, "cursor"],
  ])("refuses %s with 400 naming the parameter", async (_label, query, field) => {
    const reply = await readLog(query as Record<string, string>);
    expect(reply.status).toBe(400);
    expect(reply.json()).toMatchObject({ type: "urn:srih:problem:bad_request", field });
  });
});

/** The setting rows as stored, read straight from the mock as the administrator. */
async function settingRow(settingKey: string): Promise<{ id: string; etag: string; value: string }> {
  const reply = await world.records.call(administrator.hubUserId, "GET", `${API}/srih_settings?$select=srih_settingid,srih_key,srih_value`);
  const row = (reply.body.value as Array<Record<string, string>>).find((candidate) => candidate.srih_key === settingKey)!;
  return { id: row.srih_settingid, etag: row["@odata.etag"], value: row.srih_value };
}

describe("T-FC-02 a settings change with no entry is a gap until its entry is written late (R-05, D5)", () => {
  it("fr_028 the period query lists the change as a gap; once the held entry is written with lateWrite=true the gap is gone", async () => {
    const from = new Date().toISOString();
    const row = await settingRow("access.hiddenFields");
    // The change is saved around the BFF, as a repair with the log down leaves it: saved, with no entry yet.
    await world.records.call(administrator.hubUserId, "PATCH", `${API}/srih_settings(${row.id})`, { headers: { "If-Match": row.etag }, body: { srih_value: row.value } });
    const to = () => new Date(Date.now() + 1000).toISOString();

    const gaps = (await allPages({ from, to: to() })).filter((entry) => entry.outcome === "gap");
    expect(gaps).toHaveLength(1);
    expect(gaps[0]).toMatchObject({ action: "settings-change", recordIds: [row.id] });

    // The repair route holds its entry when the log is down (T087); the next successful write writes it late.
    const held = world.accessLog.hold({
      caller: { objectId: administrator.hubUserId }, requestId: randomUUID(), action: "repair", outcome: "allowed", receipt: "action",
      recordTable: "srih_setting", recordIds: [row.id], recordCount: 0, settingKey: "access.hiddenFields",
      detail: "door=backend-for-frontend;action=repair_restore",
    });
    expect(held.held).toBe(true);
    await allPages({ from, to: to() });

    const after = await allPages({ from, to: to() });
    expect(after.filter((entry) => entry.outcome === "gap")).toEqual([]);
    const late = world.records.mock.readRows(world.records.run.runId, LOG_ENTITY_SET).filter((entry) => entry.srih_action === "repair");
    expect(late.map((entry) => String(entry.srih_detail))).toEqual([expect.stringContaining("lateWrite=true")]);
  }, 60_000);
});
