// F-027 T046 (T-LOG-02; FR-014, FS-ACC-08, story 4 scenario 3): each export and board pack is one access-log entry with
// action export, the format, the view, the filters and the id of every record the file counts, and a record.export event.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildAccessEvents } from "../../services/bff/src/access/security-events";
import { boardPack, exportView, fileOf } from "../helpers/reports-export";
import { caseQuery, everythingShown, startReportsSystem, type Query, type ReportsSystem } from "../helpers/reports-system";

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

function entryOf(requestId: string) {
  const parts = hub.system.records.accessLogRows().filter((row) => row.srih_requestid === requestId);
  const detail = Object.fromEntries(String(parts[0]?.srih_detail).split(";").map((pair) => pair.split("=")));
  return { parts, detail, recordIds: new Set(parts.flatMap((part) => String(part.srih_recordids ?? "").match(/[0-9a-f-]{36}/g) ?? [])) };
}

const eventTypesOf = (requestId: string) => hub.system.saas.accessEvents()
  .filter((facts) => facts.requestId === requestId)
  .flatMap((facts) => buildAccessEvents(facts, new Date().toISOString()).map((built) => built.event.type));

/** The ids of every record the view counts, by its own drill-through and its organisation figures. */
async function countedIds(filters: Query): Promise<Set<string>> {
  const shown = await everythingShown(hub, "V4-EXEC-RES", "board", filters);
  const organisations = [...shown.view.text.matchAll(/key-relationships\/org:([0-9a-f-]{36}):/g)].map((match) => match[1]);
  return new Set([...shown.rows.map((row) => row.id), ...organisations]);
}

describe("T-LOG-02 the export entry", () => {
  const filters = caseQuery("FC-DATE");

  it.each(["xlsx", "docx", "pptx"] as const)("is written once for a %s export, with every counted record", async (format) => {
    const counted = await countedIds(filters);
    const requestId = randomUUID();

    fileOf(await exportView(hub, "V4-EXEC-RES", "board", format, filters, { requestId }));

    const entry = entryOf(requestId);
    expect(counted.size).toBeGreaterThan(0);
    // One entry: a long list of record ids is split into numbered parts, and there is only one part 1.
    expect(entry.parts.filter((part) => part.srih_partnumber === 1)).toHaveLength(1);
    expect(entry.recordIds).toEqual(counted);
    expect(entry.detail).toMatchObject({
      door: "dashboard-export", format, view: "board", filterFrom: filters.from, filterTo: filters.to, requestId,
    });
    expect(entry.detail.leftOut).toMatch(/^\d+$/);
    expect(eventTypesOf(requestId)).toContain("record.export");
  }, 120_000);

  it("is written once for a board pack, under its own door", async () => {
    const counted = await countedIds(filters);
    const requestId = randomUUID();

    fileOf(await boardPack(hub, "V4-EXEC-RES", filters, { requestId }));

    const entry = entryOf(requestId);
    expect(entry.recordIds).toEqual(counted);
    expect(entry.detail).toMatchObject({ door: "board-pack", format: "pptx", view: "board" });
    expect(eventTypesOf(requestId)).toContain("record.export");
  }, 120_000);

  it("gives no file when the entry cannot be written", async () => {
    hub.system.records.setAccessLogWritable(false);
    try {
      const reply = await exportView(hub, "V4-EXEC-RES", "board", "xlsx", filters);
      expect(reply.status).toBe(503);
      expect(reply.json().type).toBe("urn:srih:problem:log_unavailable");
    } finally {
      hub.system.records.setAccessLogWritable(true);
    }
  }, 60_000);
});
