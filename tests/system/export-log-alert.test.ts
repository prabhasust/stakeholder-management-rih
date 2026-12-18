// F-033 T069 (TS-22; FR-032, NFR-SEC-L01, NFR-SEC-L03, NFR-SEC-D05, US4-s4, US4-s5): the log and the alert. Each export and
// each refresh writes one access-log entry (user, time, list, record ids) and one `record.export` event with `rows`; 501 rows
// raise the mass-export alert, 500 do not; more than 10,000 rows is a 409 `too_many_rows` and writes nothing.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildAccessEvents } from "../../services/bff/src/access/security-events";
import { isMassExport } from "../../mocks/sys-011-security-monitoring/rules/mass-export";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { exportList, keyExports, refreshList, resetExports, tableOf } from "../support/export-calls";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: profileWithBackendRateLimit(9_000), outputFolder: undefined, write: () => undefined }); }, 320_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const entry = () => keyExports.find((candidate) => candidate.allowed)!;
const exportEntries = () => system.records.accessLogRows().filter((row) => row.srih_action === "export" && row.srih_outcome === "allowed");

/** The record.export events of the exports made since `from` entries of the backend's event facts: built as F-006 sends them. */
const exportEventsSince = (from: number) => system.saas.accessEvents().slice(from)
  .filter((facts) => facts.action === "export" && facts.outcome === "allowed")
  .flatMap((facts) => buildAccessEvents(facts, new Date().toISOString()).map((built) => built.event));

/** Adds `count` more external people in the network scope at general level, as stored rows, copied from a seeded one. */
function addPeople(count: number): void {
  const template = system.records.readRows("contacts").find((row) => entry().expectedRowKeys.includes(String(row.contactid)));
  if (!template) throw new Error("No seeded exportable person to copy.");
  const rows = Array.from({ length: count }, (_, position) => ({ ...template, fullname: `Volume Person ${String(position).padStart(5, "0")}`, lastname: `Volume${String(position).padStart(5, "0")}` }));
  system.records.addRows("contacts", rows, (_row, position) => `5eed0003-0000-4000-8000-${String(position).padStart(12, "0")}`);
}

describe("TS-22 every export is logged, and a large one raises the alert", () => {
  it("fr_032 an export writes one access-log entry for the request and one record.export event carrying the row count", async () => {
    resetExports(system);
    const logBefore = exportEntries().length;
    const eventsBefore = system.saas.accessEvents().length;
    const reply = await exportList(system, entry().userId, { listId: "stakeholders" });
    expect(reply.status, reply.text).toBe(200);
    expect(exportEntries().length - logBefore, "one entry for the export").toBe(1);
    const events = exportEventsSince(eventsBefore);
    expect(events.length, "one record.export event for the one scope the rows are in").toBe(1);
    expect(events[0].detail).toContain(`rows=${entry().expectedRowKeys.length}`);
    const logged = JSON.stringify(exportEntries().at(-1));
    expect(logged).toContain(entry().userId);
    expect(logged).toContain(entry().expectedRowKeys[0]);
  });

  it("fr_033 a refresh is logged as an export as well", async () => {
    resetExports(system);
    await exportList(system, entry().userId, { listId: "stakeholders" });
    const logBefore = exportEntries().length;
    const reply = await refreshList(system, entry().userId, { listId: "stakeholders", confirmReplace: true });
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.refreshed).toBe(true);
    expect(exportEntries().length - logBefore).toBe(1);
  });

  it("nfr_sec_d05 501 rows raise the mass-export alert and 500 raise none", async () => {
    resetExports(system);
    const have = entry().expectedRowKeys.length;
    addPeople(500 - have);
    const before500 = system.saas.accessEvents().length;
    const at500 = await exportList(system, entry().userId, { listId: "stakeholders" });
    expect(at500.status, at500.text).toBe(200);
    expect(at500.body.rowCount).toBe(500);
    const events500 = exportEventsSince(before500);
    expect(events500.some((event) => event.detail?.includes("rows=500"))).toBe(true);
    expect(events500.some((event) => isMassExport(event, 500))).toBe(false);

    system.records.addRows("contacts", [{ ...system.records.readRows("contacts").find((row) => String(row.contactid).startsWith("5eed0003"))!, fullname: "Volume Person extra", lastname: "Volumeextra" }], () => "5eed0003-0000-4000-8000-0000000fffff");
    const before501 = system.saas.accessEvents().length;
    const at501 = await exportList(system, entry().userId, { listId: "stakeholders", confirmReplace: true });
    expect(at501.status, at501.text).toBe(200);
    expect(at501.body.rowCount).toBe(501);
    const events501 = exportEventsSince(before501);
    expect(events501.some((event) => isMassExport(event, 500))).toBe(true);
    resetExports(system);
  }, 120_000);

  it("fr_030 10,001 rows is a 409 too_many_rows and nothing is written", async () => {
    resetExports(system);
    addPeople(10_001 - entry().expectedRowKeys.length);
    const reply = await exportList(system, entry().userId, { listId: "stakeholders" });
    expect(reply.status, reply.text).toBe(409);
    expect(JSON.stringify(reply.body)).toContain("too_many_rows");
    expect(tableOf(system, entry().userId, "stakeholders", "SRIHList")).toBeUndefined();
    resetExports(system);
  }, 240_000);

  it("fr_030 exactly 10,000 rows is written", async () => {
    resetExports(system);
    addPeople(10_000 - entry().expectedRowKeys.length);
    const reply = await exportList(system, entry().userId, { listId: "stakeholders" });
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.rowCount).toBe(10_000);
    resetExports(system);
  }, 240_000);
});
