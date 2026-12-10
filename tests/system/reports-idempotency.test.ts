// F-027 T071 (T-NOC-01 repeat part; FR-015, FS-ACC-08, BE-13, API-08): a repeat with the same Idempotency-Key gets the
// first reply's status and request identifier, is not logged again, and no file is kept to send twice.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { boardPack, exportView } from "../helpers/reports-export";
import { startReportsSystem, type ReportsSystem } from "../helpers/reports-system";

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

const entriesOf = (requestId: string) => hub.system.records.accessLogRows().filter((row) => row.srih_requestid === requestId);
const entryCount = () => hub.system.records.accessLogRows().length;
const mockCalls = () => hub.system.reports.mock.statusView(hub.system.reports.runId).requests.length;

describe("T-NOC-01 a repeated export", () => {
  it("gives a refused caller the first 403 and one log entry", async () => {
    const key = randomUUID();
    const first = randomUUID();
    const refused = await boardPack(hub, "V1-NET-ENG-GEN", {}, { key, requestId: first });
    const logged = entryCount();

    const repeat = await boardPack(hub, "V1-NET-ENG-GEN", {}, { key });

    expect([refused.status, repeat.status]).toEqual([403, 403]);
    expect(repeat.json()).toEqual(refused.json());
    expect(repeat.headers["x-request-id"]).toBe(first);
    expect(entriesOf(first)).toHaveLength(1);
    expect(entryCount()).toBe(logged);
  });

  it("gives an allowed caller the first status and request id, no file, no entry and no new read", async () => {
    const key = randomUUID();
    const first = randomUUID();
    const exported = await exportView(hub, "V4-EXEC-RES", "executive", "xlsx", {}, { key, requestId: first });
    const logged = entryCount();
    const asked = mockCalls();

    const repeat = await exportView(hub, "V4-EXEC-RES", "executive", "xlsx", {}, { key });

    expect([exported.status, repeat.status]).toEqual([200, 200]);
    expect(exported.bytes.length).toBeGreaterThan(0);
    expect(repeat.bytes.length).toBe(0);
    expect(repeat.headers["x-request-id"]).toBe(first);
    expect(repeat.headers["content-disposition"]).toBeUndefined();
    expect(entryCount()).toBe(logged);
    expect(mockCalls()).toBe(asked);
  });

  it("serves a double press once", async () => {
    const key = randomUUID();
    const logged = entryCount();

    const replies = await Promise.all([1, 2].map(() => boardPack(hub, "V4-EXEC-RES", {}, { key })));

    expect(replies.map((reply) => reply.status)).toEqual([200, 200]);
    expect(replies.filter((reply) => reply.bytes.length > 0)).toHaveLength(1);
    expect(new Set(replies.map((reply) => reply.headers["x-request-id"])).size).toBe(1);
    expect(entryCount()).toBeGreaterThan(logged);
    // One entry: a long list of record ids is split into numbered parts, and there is only one part 1.
    expect(entriesOf(String(replies[0].headers["x-request-id"])).filter((row) => row.srih_partnumber === 1)).toHaveLength(1);
  });

  it("keeps one user's key apart from another's and one route's from another's", async () => {
    const key = randomUUID();
    await exportView(hub, "V4-EXEC-RES", "executive", "xlsx", {}, { key });

    const otherUser = await exportView(hub, "V6-SEL-RES", "executive", "xlsx", {}, { key });
    const otherRoute = await boardPack(hub, "V4-EXEC-RES", {}, { key });

    expect(otherUser.bytes.length).toBeGreaterThan(0);
    expect(otherRoute.bytes.length).toBeGreaterThan(0);
  });

  it("really tries again after a failure that said to try again", async () => {
    const key = randomUUID();
    hub.system.records.setAccessLogWritable(false);
    const failed = await exportView(hub, "V4-EXEC-RES", "board", "docx", {}, { key });
    hub.system.records.setAccessLogWritable(true);

    const again = await exportView(hub, "V4-EXEC-RES", "board", "docx", {}, { key });

    expect(failed.status).toBe(503);
    expect(again.status).toBe(200);
    expect(again.bytes.length).toBeGreaterThan(0);
  });
});
