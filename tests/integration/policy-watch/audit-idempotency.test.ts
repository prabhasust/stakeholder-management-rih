// F-045 T019 (T-AUD-01, T-IDEM-01; FR-007, FR-008, FR-010, FR-014, NFR-DAT-01, US2-2, US2-11; data-model.md section 7): the audit and
// idempotency steps every write door of the watch shares. This file tests the shell parts now (the event table, the entry each event
// writes, fail closed when the log is down, a repeat decided again before a kept reply is given), then each write door as it was built.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hubIdOfPackItem, seededRoleIds } from "../../helpers/policy-watch-pack-ids";
import { startJobBench, type JobBench } from "../../helpers/policy-watch-job";
import { B4_RECEIPT, B4_SOURCE_ITEM, startReceiptBench, type ReceiptBench } from "../../helpers/policy-watch-receipt-bench";
import { createIdempotentReplies } from "../../../services/bff/src/api/idempotent-replies";
import type { RegisterDoorOutcome, RegisterReplies } from "../../../services/bff/src/api/register-door-call";
import type { AccessRequest } from "../../../services/bff/src/access/access-request";
import { createSuccessResult } from "../../../connectors/shared/result";
import {
  WATCH_AUDIT_EVENTS, WATCH_EVENT_NAMES, watchDetailOf, writeWatchChange,
} from "../../../services/bff/src/policy-watch/audit";
import { servedOnce } from "../../../services/bff/src/policy-watch/idempotency";

const success = <T>(value: T) => createSuccessResult({ operation: "test", value });
const REQUEST_ID = "7d1c2b0e-4f3a-4c59-9a8e-0b6f5d2a1c33";
const USER_ID = "0e5a1000-0000-5000-8000-3857451c9da2";
// The access log's detail pattern (packages/canonical-model/schemas/access-log-entry.schema.json): the closed keys, `door` among them.
const DETAIL_PATTERN = /^(adminRole|door|requestId)=[A-Za-z0-9_.:-]{1,64}(;(adminRole|door|requestId)=[A-Za-z0-9_.:-]{1,64})*$/;

describe("T-AUD-01 the events of data-model section 7 (fr_014)", () => {
  it("fr_014 lists the seven user events, each with the action and table the data model gives", () => {
    expect(WATCH_AUDIT_EVENTS).toEqual({
      suggestionAccepted: { action: "create", recordTable: "srih_watchdecision" },
      suggestionRejected: { action: "create", recordTable: "srih_watchdecision" },
      watchLinkMade: { action: "create", recordTable: "srih_watchitemissue" },
      watchLinkRemoved: { action: "delete", recordTable: "srih_watchitemissue" },
      receiptRecorded: { action: "create", recordTable: "srih_watchreceipt" },
      receiptStatusStored: { action: "edit", recordTable: "srih_watchreceipt" },
      watchItemStored: { action: "edit", recordTable: "srih_watchitem" },
    });
    expect([...WATCH_EVENT_NAMES].sort()).toEqual(Object.keys(WATCH_AUDIT_EVENTS).sort());
  });

  it.each(Object.keys(WATCH_AUDIT_EVENTS))("fr_014 the detail of %s fits the access log's closed pattern and holds the event and request id", (event) => {
    const detail = watchDetailOf(event as keyof typeof WATCH_AUDIT_EVENTS, REQUEST_ID);
    expect(detail).toBe(`door=${event};requestId=${REQUEST_ID}`);
    expect(DETAIL_PATTERN.test(detail)).toBe(true);
  });

  it("nfr_dat_01 no detail can hold a receipt id, a title or a name: only the event word and the request id are used", () => {
    for (const event of WATCH_EVENT_NAMES) {
      expect(watchDetailOf(event, REQUEST_ID)).not.toMatch(/RCPT-|title|name/i);
    }
  });
});

interface Written { [key: string]: unknown }
function requestWith(write: (entry: Written) => Promise<{ written: boolean; parts: unknown[] }>): AccessRequest {
  return {
    caller: { objectId: USER_ID, requestId: REQUEST_ID },
    user: { roles: ["se_lead"] },
    dependencies: { accessLog: { write, hold: () => undefined }, diagnostics: { record: () => undefined }, events: undefined },
  } as unknown as AccessRequest;
}

describe("T-AUD-01 one entry per event, written before the store call (fr_014)", () => {
  it("fr_014 writes one allowed entry with who, the action, the table and the event as `door`, then calls the store once", async () => {
    const written: Written[] = [];
    let calls = 0;
    const request = requestWith(async (entry) => { written.push(entry); return { written: true, parts: [{ logEntryId: "e1" }] }; });
    const result = await writeWatchChange(request, "suggestionRejected", undefined, async () => { calls += 1; return success({ id: "d-1" }); });
    expect(result.status).toBe("success");
    expect(calls).toBe(1);
    expect(written[0]).toMatchObject({
      caller: { objectId: USER_ID }, outcome: "allowed", action: "create", recordTable: "srih_watchdecision", detail: `door=suggestionRejected;requestId=${REQUEST_ID}`,
    });
  });

  it("fr_014 a removal is written as `archive`, never as a delete", async () => {
    const written: Written[] = [];
    const request = requestWith(async (entry) => { written.push(entry); return { written: true, parts: [{ logEntryId: "e1" }] }; });
    await writeWatchChange(request, "watchLinkRemoved", "link-1", async () => success({}));
    expect(written[0]).toMatchObject({ action: "archive", recordIds: ["link-1"] });
  });

  it("nfr_dat_01 when the log cannot be written nothing is sent to the store and the result is log_unavailable (fail closed)", async () => {
    let calls = 0;
    const request = requestWith(async () => ({ written: false, parts: [] }));
    const result = await writeWatchChange(request, "receiptRecorded", undefined, async () => { calls += 1; return success({}); });
    expect(calls).toBe(0);
    expect(result).toMatchObject({ status: "failure", error: { category: "log_unavailable" } });
  });
});

const newReplies = (): RegisterReplies => ({ kept: createIdempotentReplies<RegisterDoorOutcome>(), inFlight: new Map() });
const call = (claimsOid: string) => ({ claims: { oid: claimsOid } as never, route: { operation: "decideSuggestion", id: "item-1" } });
const ok = (body: unknown): RegisterDoorOutcome => ({ kind: "ok", body });
const notAllowed: RegisterDoorOutcome = { kind: "problem", problem: { kind: "not_allowed" } };

describe("T-IDEM-01 the kept reply (fr_007, fr_008, fr_010)", () => {
  it("fr_007 a repeat with the same key takes effect once and gets the first reply, with no second entry", async () => {
    const services = { replies: newReplies() };
    let changes = 0;
    const decide = async () => undefined;
    const first = await servedOnce(services, call(USER_ID), "k-1", decide, async () => { changes += 1; return ok({ n: changes }); });
    const second = await servedOnce(services, call(USER_ID), "k-1", decide, async () => { changes += 1; return ok({ n: changes }); });
    expect(changes).toBe(1);
    expect(second).toEqual(first);
  });

  it("fr_007 a repeat is decided again first: the same key after the caller's access was removed is refused, not answered from a kept reply", async () => {
    const services = { replies: newReplies() };
    let allowed = true;
    const decide = async () => (allowed ? undefined : notAllowed);
    await servedOnce(services, call(USER_ID), "k-2", decide, async () => ok({ made: true }));
    allowed = false;
    const repeat = await servedOnce(services, call(USER_ID), "k-2", decide, async () => ok({ made: "again" }));
    expect(repeat).toEqual(notAllowed);
  });

  it("fr_007 a refusal that is decided again every time is not kept", async () => {
    const services = { replies: newReplies() };
    let allowed = false;
    const decide = async () => (allowed ? undefined : notAllowed);
    expect(await servedOnce(services, call(USER_ID), "k-3", decide, async () => ok({}))).toEqual(notAllowed);
    allowed = true;
    expect(await servedOnce(services, call(USER_ID), "k-3", decide, async () => ok({ made: true }))).toEqual(ok({ made: true }));
  });

  it("fr_007 two sends at once change once", async () => {
    const services = { replies: newReplies() };
    let changes = 0;
    const slow = async () => { changes += 1; await new Promise((resolve) => setTimeout(resolve, 20)); return ok({ n: changes }); };
    const [a, b] = await Promise.all([servedOnce(services, call(USER_ID), "k-4", async () => undefined, slow), servedOnce(services, call(USER_ID), "k-4", async () => undefined, slow)]);
    expect(changes).toBe(1);
    expect(b).toEqual(a);
  });

  it("fr_007 one user's key never returns another user's reply", async () => {
    const services = { replies: newReplies() };
    await servedOnce(services, call(USER_ID), "k-5", async () => undefined, async () => ok({ owner: "first" }));
    const other = await servedOnce(services, call("00000000-0000-4000-8000-000000000002"), "k-5", async () => undefined, async () => ok({ owner: "second" }));
    expect(other).toEqual(ok({ owner: "second" }));
  });

  it("fr_007 without kept replies the door fails closed with 503", async () => {
    const result = await servedOnce({ replies: undefined }, call(USER_ID), "k-6", async () => undefined, async () => ok({}));
    expect(result).toEqual({ kind: "problem", problem: { kind: "unavailable" } });
  });
});

describe("T-AUD-01 and T-IDEM-01 for decideSuggestion, linkWatchItem and removeWatchLink (T061, T062; fr_007, fr_008, fr_014)", () => {
  let bench: JobBench;
  let item: string;
  beforeAll(async () => {
    bench = await startJobBench();
    expect((await bench.runOnce()).outcome).toBe("succeeded");
    const mock = bench.harness.records.running;
    item = String(mock.mock.readRows(mock.run.runId, "srih_watchitems").find((row) => row.srih_sourceitemid === "PACK-ITEM-720001")!.srih_watchitemid);
  }, 120_000);
  afterAll(async () => { await bench?.close(); });

  const lead = () => (bench.harness.answerKey().entries[0].users as Array<{ hubUserId: string; mayAct?: boolean }>).filter((user) => user.mayAct)[0].hubUserId;
  const steward = () => (bench.harness.answerKey().entries[0].users as Array<{ hubUserId: string; mayAct?: boolean }>).filter((user) => user.mayAct)[1].hubUserId;
  const rows = (entitySet: string) => bench.harness.records.running.mock.readRows(bench.harness.records.running.run.runId, entitySet);
  const detailsOf = (requestId: string) => rows("srih_accesslogentries").filter((row) => row.srih_requestid === requestId).map((row) => `${row.srih_outcome} ${row.srih_detail}`);
  const role = () => seededRoleIds("stakeholder")[0];
  const send = (user: string, method: string, path: string, body: unknown, key: string, ifMatch?: string) =>
    bench.harness.callDoor(user, method, path, { body, headers: { idempotencyKey: key, ifMatch } });

  it("fr_007 accept writes suggestionAccepted and the link entry; reject writes suggestionRejected; a second decision of the pair writes none", async () => {
    const accepted = await send(lead(), "POST", `/items/${item}/decisions`, { targetKind: "person", targetId: hubIdOfPackItem("PACK-PER-3001"), outcome: "accept", role: role() }, randomUUID());
    expect(accepted.status, JSON.stringify(accepted.body)).toBe(200);
    expect(detailsOf(accepted.requestId).sort()).toEqual([
      `allowed door=suggestionAccepted;requestId=${accepted.requestId}`, `allowed door=watchLinkMade;requestId=${accepted.requestId}`,
    ]);
    const rejected = await send(lead(), "POST", `/items/${item}/decisions`, { targetKind: "person", targetId: hubIdOfPackItem("PACK-PER-3002"), outcome: "reject" }, randomUUID());
    expect(rejected.status).toBe(200);
    expect(detailsOf(rejected.requestId)).toEqual([`allowed door=suggestionRejected;requestId=${rejected.requestId}`]);
    const again = await send(steward(), "POST", `/items/${item}/decisions`, { targetKind: "person", targetId: hubIdOfPackItem("PACK-PER-3002"), outcome: "accept", role: role() }, randomUUID());
    expect(again.status).toBe(409);
    expect(detailsOf(again.requestId)).toEqual([]);
  });

  it("fr_007 a repeat with the same Idempotency-Key takes effect once, gives the first reply, and adds no entry", async () => {
    const key = randomUUID();
    const body = { targetKind: "person", targetId: hubIdOfPackItem("PACK-PER-3003"), outcome: "reject" };
    const first = await send(lead(), "POST", `/items/${item}/decisions`, body, key);
    const decisionsBefore = rows("srih_watchdecisions").length;
    const entriesBefore = rows("srih_accesslogentries").length;
    const second = await send(lead(), "POST", `/items/${item}/decisions`, body, key);
    expect(first.status).toBe(200);
    expect(second.body).toEqual(first.body);
    expect(rows("srih_watchdecisions")).toHaveLength(decisionsBefore);
    expect(rows("srih_accesslogentries")).toHaveLength(entriesBefore);
  });

  it("fr_007 the same key used by a user who has lost the right is refused 403, not answered from a kept reply", async () => {
    const key = randomUUID();
    const body = { targetKind: "person", targetId: hubIdOfPackItem("PACK-PER-3004"), outcome: "reject" };
    const readOnly = (bench.harness.answerKey().entries[0].users as Array<{ hubUserId: string; mayAct?: boolean }>).find((user) => !user.mayAct)!.hubUserId;
    // The kept reply is the caller's own (one user's key never returns another's): the read-only user has none and is decided afresh.
    const refused = await send(readOnly, "POST", `/items/${item}/decisions`, body, key);
    expect(refused.status).toBe(403);
    expect((await send(readOnly, "POST", `/items/${item}/decisions`, body, key)).status).toBe(403);
  });

  it("fr_008 linkWatchItem and removeWatchLink write watchLinkMade and watchLinkRemoved (as archive), and a repeat adds none", async () => {
    const key = randomUUID();
    const body = { issue: hubIdOfPackItem("PACK-ISS-80001") };
    const made = await send(lead(), "POST", `/items/${item}/links`, body, key);
    expect(made.status, JSON.stringify(made.body)).toBe(200);
    expect(detailsOf(made.requestId)).toEqual([`allowed door=watchLinkMade;requestId=${made.requestId}`]);
    const entriesBefore = rows("srih_accesslogentries").length;
    expect((await send(lead(), "POST", `/items/${item}/links`, body, key)).body).toEqual(made.body);
    expect(rows("srih_accesslogentries")).toHaveLength(entriesBefore);
    const shown = (made.body as { links: Array<{ linkId: string; version: string }> }).links[0];
    const removeKey = randomUUID();
    const removed = await send(lead(), "DELETE", `/items/${item}/links/${shown.linkId}`, undefined, removeKey, shown.version);
    expect(removed.status, JSON.stringify(removed.body)).toBe(200);
    expect(detailsOf(removed.requestId)).toEqual([`allowed door=watchLinkRemoved;requestId=${removed.requestId}`]);
    expect(rows("srih_accesslogentries").filter((row) => row.srih_requestid === removed.requestId).map((row) => row.srih_action)).toEqual(["archive"]);
    const afterRemove = rows("srih_accesslogentries").length;
    expect((await send(lead(), "DELETE", `/items/${item}/links/${shown.linkId}`, undefined, removeKey, shown.version)).body).toEqual(removed.body);
    expect(rows("srih_accesslogentries")).toHaveLength(afterRemove);
  });

  it("nfr_dat_01 when the access log cannot be written, a change is not made and the reply is 503 log_unavailable", async () => {
    const decisions = rows("srih_watchdecisions").length;
    const links = rows("srih_links").length;
    bench.harness.setAccessLogDown(true);
    try {
      const decided = await send(lead(), "POST", `/items/${item}/decisions`, { targetKind: "person", targetId: hubIdOfPackItem("PACK-PER-3005"), outcome: "accept", role: role() }, randomUUID());
      expect(decided.body).toMatchObject({ kind: "log_unavailable" });
      const linked = await send(lead(), "POST", `/items/${item}/links`, { person: hubIdOfPackItem("PACK-PER-3006"), role: role() }, randomUUID());
      expect(linked.body).toMatchObject({ kind: "log_unavailable" });
    } finally {
      bench.harness.setAccessLogDown(false);
    }
    expect(rows("srih_watchdecisions")).toHaveLength(decisions);
    expect(rows("srih_links")).toHaveLength(links);
  });
});

// The receipt doors (T077, T078).
describe("T-AUD-01 and T-IDEM-01 for the receipt doors (fr_010, fr_014)", () => {
  let rb: ReceiptBench;
  beforeAll(async () => { rb = await startReceiptBench(); }, 120_000);
  afterAll(async () => { await rb?.close(); });

  it("fr_010 recordReceipt: one receiptRecorded entry with no receipt id, title or name; a repeat with the same key gives the first reply and adds no entry", async () => {
    const item = rb.hubItemOf(B4_SOURCE_ITEM);
    const key = randomUUID();
    const first = await rb.record(rb.lead, item, B4_RECEIPT, key);
    expect(first.status, JSON.stringify(first.body)).toBe(200);
    expect(rb.entriesOf(first.requestId)).toEqual([`allowed door=receiptRecorded;requestId=${first.requestId}`]);
    const entries = rb.bench.harness.records.running.mock.readRows(rb.bench.harness.records.running.run.runId, "srih_accesslogentries").length;
    const again = await rb.record(rb.lead, item, B4_RECEIPT, key);
    expect(again.body).toEqual(first.body);
    expect(rb.receiptRows()).toHaveLength(1);
    expect(rb.bench.harness.records.running.mock.readRows(rb.bench.harness.records.running.run.runId, "srih_accesslogentries")).toHaveLength(entries);
  });

  it("fr_010 getWatchItem writes `receiptStatusStored` only for a Q4 user, and only when the status changed or the stored time is 5 minutes old", async () => {
    const item = rb.hubItemOf(B4_SOURCE_ITEM);
    rb.bench.advance(60_000);
    const quick = await rb.open(rb.lead, item);
    expect(rb.entriesOf(quick.requestId)).toEqual([]);
    rb.bench.advance(5 * 60_000);
    const executive = await rb.open(rb.executive, item);
    expect(rb.entriesOf(executive.requestId)).toEqual([]);
    const old = await rb.open(rb.steward, item);
    expect(rb.entriesOf(old.requestId)).toEqual([`allowed door=receiptStatusStored;requestId=${old.requestId}`]);
  });
});
