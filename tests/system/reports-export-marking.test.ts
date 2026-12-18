// F-027 T046 (T-EXP-03; FR-018, SIM-DAT-09, threat X-03): every file is marked with the highest sensitivity of the
// records it counts, on every page, sheet and slide and as a document property, and says its data is simulated.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ViewerKey, ViewId } from "../../data/synthetic/reports-answer-key";
import { exportContentOf, type ShownView } from "../../services/bff/src/reports/export-content";
import { customProperty, headersAndFooters } from "../helpers/ooxml-package";
import { EXPORT_FORMATS, exportView, fileOf } from "../helpers/reports-export";
import { caseQuery, everythingShown, startReportsSystem, type Query, type ReportsSystem } from "../helpers/reports-system";
import { seededReportRecords } from "../support/reports-key-records";

const records = seededReportRecords();
const WORDS = { general: "Sensitivity: General", sensitive: "Sensitivity: Sensitive" };
const CASES: Array<[string, ViewerKey, ViewId, Query]> = [
  ["a viewer cleared to Sensitive", "V4-EXEC-RES", "executive", {}],
  ["a viewer cleared to General only", "V1-NET-ENG-GEN", "engager", { owner: "any" }],
  ["a view that counts nothing", "V4-EXEC-RES", "executive", caseQuery("FC-NONE-MATCH")],
];

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

/** The highest level of any record behind the view, from the records seed. */
async function expectedMarking(viewer: ViewerKey, view: ViewId, filters: Query): Promise<"general" | "sensitive"> {
  const shown = await everythingShown(hub, viewer, view, filters);
  const organisations = [...shown.view.text.matchAll(/key-relationships\/org:([0-9a-f-]{36}):/g)].map((match) => match[1]);
  const ids = [...shown.rows.map((row) => row.id), ...organisations];
  return ids.some((id) => records.get(id)!.sensitivity === "sensitive") ? "sensitive" : "general";
}

describe("T-EXP-03 the marking on every file", () => {
  it.each(CASES)("%s", async (_what, viewer, view, filters) => {
    const marking = await expectedMarking(viewer, view, filters);

    for (const format of EXPORT_FORMATS) {
      const reply = await exportView(hub, viewer, view, format, filters);
      const file = fileOf(reply);
      const marked = headersAndFooters(file, format);

      expect(reply.headers["x-srih-sensitivity"], format).toBe(marking);
      expect(customProperty(file, "srih.sensitivity"), format).toBe(marking);
      expect(marked.length, format).toBeGreaterThan(0);
      for (const { where, header, footer } of marked) {
        expect(header, `${format} ${where}`).toContain(WORDS[marking]);
        expect(footer, `${format} ${where}`).toContain(WORDS[marking]);
        expect(footer, `${format} ${where}`).toContain("SIMULATED DATA");
      }
    }
  }, 300_000);

  // No sandbox reporting service can be started here, so the file's content is made from a real view reply as it would be
  // with each connector mode, and with the screen's "Simulated data" label off.
  it.each([["simulated", true], ["sandbox", true], ["live", false]] as const)(
    "fr_018 with the connector in %s mode the footer says the data is simulated: %s", async (connectorMode, isSaid) => {
      const reply = await hub.get("V4-EXEC-RES", "/api/v1/dashboards/executive");

      const { footer } = exportContentOf({ ...(reply.body as ShownView), simulated: false },
        { title: "Dashboards", sensitivity: "general", connectorMode });

      expect(footer.includes("SIMULATED DATA")).toBe(isSaid);
    }, 300_000);

  it("expects both levels among the cases, so a fixed marking would fail", async () => {
    const found = new Set<string>();
    for (const [, viewer, view, filters] of CASES) found.add(await expectedMarking(viewer, view, filters));
    expect(found).toEqual(new Set(["general", "sensitive"]));
  }, 300_000);
});
