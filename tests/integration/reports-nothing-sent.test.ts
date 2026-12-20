// F-027 T047 (T-EXP-04; FR-019, FR-035, NFR-INT-13, BI-019, threat X-04): after views, drill-throughs, every export and
// a board pack, the hub has sent nothing to anyone: no mail, no calendar item, no send to the SaaS product, no document,
// and no connection off this computer.
import { Socket } from "node:net";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { FIXED_VIEWERS } from "../../data/synthetic/reports-answer-key";
import { boardPack, EXPORT_FORMATS, exportView, fileOf } from "../helpers/reports-export";
import { figuresOfReply, rowsPath, startReportsSystem, viewPath, type ReportsSystem } from "../helpers/reports-system";

const LOOPBACK = new Set(["127.0.0.1", "::1", "localhost"]);

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

/** Everything a mock holds that could leave the client, and everything the other services were asked. */
async function outbound() {
  const { outlook, saas, documents, assistant } = hub.system;
  const userIds = Object.keys(outlook.mail.tokens);
  return {
    mail: userIds.map((userId) => outlook.mail.mock.mailbox(outlook.mail.runId, userId)),
    calendar: userIds.map((userId) => outlook.calendar.mock.calendar(outlook.calendar.runId, userId)),
    sendRequests: await saas.requests(),
    saasView: saas.mock.statusView(saas.runId),
    documents: documents.requestLog(),
    assistant: assistant.mock.statusView(assistant.runId),
  };
}

const reportCalls = () => hub.system.reports.mock.statusView(hub.system.reports.runId).requests.length;

describe("T-EXP-04 a report goes only to the person who asked", () => {
  it("leaves every mock as it was, asks only the reports mock and connects only to this computer", async () => {
    const before = await outbound();
    const callsBefore = reportCalls();
    expect(before.mail.length).toBeGreaterThan(0);
    const connect = vi.spyOn(Socket.prototype, "connect");

    const view = await hub.get("V4-EXEC-RES", viewPath("executive"));
    const [figure] = Object.entries(figuresOfReply(view.body)).find(([, count]) => count > 0)!;
    await hub.get("V4-EXEC-RES", rowsPath("executive", figure));
    for (const format of EXPORT_FORMATS) fileOf(await exportView(hub, "V4-EXEC-RES", "executive", format));
    fileOf(await boardPack(hub, "V4-EXEC-RES"));

    const hosts = connect.mock.calls.flatMap((call) => {
      const [first, second] = call as unknown[];
      // net passes its own normalised array, an options object or a port and host.
      const options = (Array.isArray(first) ? first[0] : first) as { host?: string } | number;
      return [typeof options === "object" ? options.host ?? "localhost" : String(second ?? "localhost")];
    });
    connect.mockRestore();
    expect(await outbound()).toEqual(before);
    expect(reportCalls()).toBeGreaterThan(callsBefore);
    expect(hosts.filter((host) => !LOOPBACK.has(host))).toEqual([]);
    expect(Object.values(FIXED_VIEWERS)).toContain(hub.system.reports.mock.statusView(hub.system.reports.runId).requests.at(-1)!.viewerId);
  }, 120_000);
});
