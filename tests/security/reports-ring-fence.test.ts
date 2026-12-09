// F-027 T027 (T-RF-01; FR-010, FR-011, NFR-RF-01): every record behind every figure and drill page is one the answer
// key says the viewer may be shown. The key is the only source of expected verdicts.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FIXED_VIEWERS, type ViewerKey } from "../../data/synthetic/reports-answer-key";
import { captureOutput } from "../helpers/assistant-ask";
import {
  BUSINESS_VIEWERS, everythingShown, startReportsSystem, viewsOf, widestViewOf, WIDEST_QUERY, type ReportsSystem,
} from "../helpers/reports-system";
import { rowVerdicts, seededReportRecords } from "../support/reports-key-records";
import { reportsKey } from "../support/reports-pack-files";

const records = seededReportRecords();
const verdicts = rowVerdicts();
let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

/** The record ids a viewer is told of: drill rows and the organisations named in figure ids. */
async function shownIds(viewer: ViewerKey): Promise<Set<string>> {
  const ids = new Set<string>();
  for (const view of viewsOf(viewer)) {
    const shown = await everythingShown(hub, viewer, view, WIDEST_QUERY);
    for (const row of shown.rows) ids.add(row.id);
    for (const [, organisationId] of shown.view.text.matchAll(/key-relationships\/org:([0-9a-f-]{36})/g)) ids.add(organisationId);
  }
  return ids;
}

const forbiddenScopes: Partial<Record<ViewerKey, string[]>> = {
  "V1-NET-ENG-GEN": ["retail-facing", "network-and-retail-facing"],
  "V2-NET-ENG-RES": ["retail-facing", "network-and-retail-facing"],
  "V3-RET-ENG-GEN": ["network", "network-and-retail-facing"],
};

const shownByViewer = new Map<ViewerKey, Set<string>>();

describe("T-RF-01 every row is one the viewer may be shown", () => {
  it.each(BUSINESS_VIEWERS)("%s is shown only records the key returns to them", async (viewer) => {
    const ids = await shownIds(viewer);
    shownByViewer.set(viewer, ids);

    expect(ids.size, "rows checked").toBeGreaterThan(0);
    const notReturned = [...ids].filter((id) => verdicts.get(id)?.[viewer] !== "returned");
    expect(notReturned).toEqual([]);
    const wrongScope = [...ids].filter((id) => forbiddenScopes[viewer]?.includes(records.get(id)!.scope));
    expect(wrongScope).toEqual([]);
  }, 300_000);

  it("ACCESS-018 is returned to V2 and not to V3", () => {
    const item = reportsKey().items.find((candidate) => candidate.seedItemId === "PLANT-ACCESS-018")!;
    const itemId = item.seededBackends.find((backend) => backend.sysId === "SYS-006")!.itemId;
    const planted = [...records.values()].find((record) => record.itemId === itemId)!;

    expect(shownByViewer.get("V2-NET-ENG-RES")!.has(planted.id)).toBe(true);
    expect(shownByViewer.get("V3-RET-ENG-GEN")!.has(planted.id)).toBe(false);
  });

  it("drops and records a row the reporting service returns outside the viewer's scope", async () => {
    // The mock still decides from the token (both team scopes), so it returns Retail-facing rows the hub must refuse.
    hub.system.records.changeUserAccess(FIXED_VIEWERS["V4-EXEC-RES"], { scopes: ["network"] });
    const output = captureOutput();
    try {
      const shown = await everythingShown(hub, "V4-EXEC-RES", widestViewOf("V4-EXEC-RES"), WIDEST_QUERY);
      expect(shown.rows.length).toBeGreaterThan(0);
      const outside = shown.rows.filter((row) => records.get(row.id)!.scope !== "network" && records.get(row.id)!.scope !== "hub-wide");
      expect(outside).toEqual([]);
      expect(output.lines.join("")).toContain('"diagnostic":"access.mismatch"');
    } finally {
      output.stop();
      hub.system.records.reset();
    }
  }, 300_000);
});
