// F-027 T031 (T-LOG-01; FR-014, FR-016, FS-ACC-08, NFR-SEC-L01): one access-log entry for each view and drill-through
// request, holding ids and filter keys and no content; when it cannot be written, no view is given.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FIXED_VIEWERS } from "../../data/synthetic/reports-answer-key";
import {
  caseQuery, figuresOfReply, rowsPath, startReportsSystem, viewPath, WIDEST_QUERY, type ReportsSystem,
} from "../helpers/reports-system";
import { seededReportRecords } from "../support/reports-key-records";

const records = seededReportRecords();
let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

/** The entry rows of one request, and their detail as key and value. A long record list is split into parts. */
function entryOf(requestId: string) {
  const parts = hub.system.records.accessLogRows().filter((row) => row.srih_requestid === requestId);
  const detail = Object.fromEntries(String(parts[0]?.srih_detail).split(";").map((pair) => pair.split("=")));
  return { parts, detail, recordIds: parts.flatMap((part) => String(part.srih_recordids ?? "").match(/[0-9a-f-]{36}/g) ?? []) };
}

describe("T-LOG-01 the access log", () => {
  it("has one entry for a view, with the door, the view, leftOut, the filter keys and the request id", async () => {
    const requestId = randomUUID();
    const query = caseQuery("FC-ALL");

    const reply = await hub.get("V4-EXEC-RES", viewPath("executive", query), requestId);

    expect(reply.status).toBe(200);
    const { parts, detail } = entryOf(requestId);
    expect(new Set(parts.map((part) => part.srih_requestid))).toEqual(new Set([requestId]));
    expect(parts.filter((part) => !/(^|;)part=([2-9]|\d\d)/.test(String(part.srih_detail)))).toHaveLength(1);
    expect(detail).toMatchObject({
      door: "dashboard-view", view: "executive", filterRole: query.role, filterTopic: query.topic,
      filterOrganisation: query.organisation, filterOwner: "me", filterFrom: query.from, filterTo: query.to, requestId,
    });
    expect(detail.leftOut).toMatch(/^\d+$/);
  });

  it("names the counted ring-fenced records by id only, never restricted ones and never their words", async () => {
    const requestId = randomUUID();
    await hub.get("V4-EXEC-RES", viewPath("executive", WIDEST_QUERY), requestId);

    const { parts, recordIds } = entryOf(requestId);

    expect(recordIds.length).toBeGreaterThan(0);
    for (const id of recordIds) expect(records.get(id)?.sensitivity, id).not.toBe("restricted");
    const words = [...records.values()].flatMap((record) => [record.form.srih_subject, record.form.srih_title, record.form.name])
      .filter((value): value is string => typeof value === "string" && value.length > 10);
    const logged = JSON.stringify(parts);
    expect(words.filter((value) => logged.includes(value))).toEqual([]);
  });

  it("has one entry for a drill-through, under its own door", async () => {
    const view = await hub.get("V4-EXEC-RES", viewPath("executive", WIDEST_QUERY));
    const figure = Object.entries(figuresOfReply(view.body)).find(([id, count]) => id.startsWith("outstanding-commitments/") && count > 0)![0];
    const requestId = randomUUID();

    await hub.get("V4-EXEC-RES", rowsPath("executive", figure, WIDEST_QUERY), requestId);

    expect(entryOf(requestId).detail).toMatchObject({ door: "dashboard-drill", view: "executive", requestId });
    expect(entryOf(requestId).parts.length).toBeGreaterThan(0);
  });

  it("logs an empty view too", async () => {
    const requestId = randomUUID();
    await hub.get("V4-EXEC-RES", viewPath("executive", caseQuery("FC-NONE-MATCH")), requestId);
    expect(entryOf(requestId).detail).toMatchObject({ door: "dashboard-view" });
  });

  it("answers 503 log_unavailable and no view when the entry cannot be written", async () => {
    expect(FIXED_VIEWERS["V4-EXEC-RES"]).toBeDefined();
    hub.system.records.setAccessLogWritable(false);
    try {
      for (const path of [viewPath("executive"), viewPath("executive", caseQuery("FC-NONE-MATCH"))]) {
        const reply = await hub.get("V4-EXEC-RES", path);
        expect(reply.status).toBe(503);
        expect(reply.body.type).toBe("urn:srih:problem:log_unavailable");
        expect(reply.body).not.toHaveProperty("areas");
      }
    } finally {
      hub.system.records.setAccessLogWritable(true);
    }
  }, 60_000);
});
