// F-027 T071 and T073 (T-NOC-01 repeat part; FR-014, FR-015, FR-020, FS-ACC-08, BE-13, API-08; constitution P7): a
// repeat with the same Idempotency-Key is decided first. A refused repeat is refused and logged; an allowed repeat of a
// successful export gets the first status and request identifier, is not logged again, and no file is kept to send twice.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { boardPack, exportView, type PostOptions } from "../helpers/reports-export";
import { withRolesRemoved } from "../helpers/reports-rights";
import { startReportsSystem, type ReportsSystem } from "../helpers/reports-system";

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

const entriesOf = (requestId: string) => hub.system.records.accessLogRows().filter((row) => row.srih_requestid === requestId);
const entryCount = () => hub.system.records.accessLogRows().length;
const mockCalls = () => hub.system.reports.mock.statusView(hub.system.reports.runId).requests.length;

describe("T-NOC-01 a repeated export", () => {
  it("fr_014 refuses and logs a refused repeat as it did the first call", async () => {
    const key = randomUUID();
    const [first, second] = [randomUUID(), randomUUID()];

    const refused = await boardPack(hub, "V1-NET-ENG-GEN", {}, { key, requestId: first });
    const repeat = await boardPack(hub, "V1-NET-ENG-GEN", {}, { key, requestId: second });

    expect([refused.status, repeat.status]).toEqual([403, 403]);
    expect(repeat.headers["x-request-id"]).toBe(second);
    expect(entriesOf(first)).toHaveLength(1);
    expect(entriesOf(second)).toHaveLength(1);
  });

  it.each([
    ["an export", (options: PostOptions) => exportView(hub, "V4-EXEC-RES", "executive", "xlsx", {}, options)],
    ["a board pack", (options: PostOptions) => boardPack(hub, "V4-EXEC-RES", {}, options)],
  ])("fr_020 a repeat of %s after the right was removed is 403, logged", async (_what, ask) => {
    const key = randomUUID();
    const repeatId = randomUUID();
    expect((await ask({ key })).status).toBe(200);

    await withRolesRemoved(hub, "V4-EXEC-RES", async () => {
      const repeat = await ask({ key, requestId: repeatId });

      expect(repeat.status, repeat.text).toBe(403);
      expect(repeat.headers["x-request-id"]).toBe(repeatId);
      expect(entriesOf(repeatId)).toHaveLength(1);
    });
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
