// F-027 T027 (T-REM-01; FR-006, FS-DM-08): draft, archived and removed interactions count for no viewer, also when the
// records store still returns a removed one by its id and the reporting service still holds its row.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { captureOutput } from "../helpers/assistant-ask";
import {
  BUSINESS_VIEWERS, everythingShown, startReportsSystem, widestViewOf, WIDEST_QUERY, type ReportsSystem,
} from "../helpers/reports-system";
import { recordsSeed } from "../support/reports-pack-files";

const INTERACTIONS = "srih_interactions";
const interactionForms = recordsSeed().records.map((item) => item.mockSeedForm as Record<string, unknown>)
  .filter((form) => form["@srih.entitySet"] === INTERACTIONS);
const neverCounted = interactionForms
  .filter((form) => form.srih_status !== "confirmed" || (form.srih_removal ?? null) !== null || form.statecode !== 0)
  .map((form) => String(form.srih_interactionid));

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

describe("T-REM-01 removed interactions", () => {
  it.each(BUSINESS_VIEWERS)("%s: no draft, archived or removed interaction of the pack is shown", async (viewer) => {
    const shown = await everythingShown(hub, viewer, widestViewOf(viewer), WIDEST_QUERY);

    expect(neverCounted.length).toBeGreaterThan(0);
    expect(shown.rows.length).toBeGreaterThan(0);
    for (const id of neverCounted) expect(shown.texts.join("\n")).not.toContain(id);
  }, 300_000);

  it("leaves out an interaction removed, made a draft or archived after the refresh, and records the drop", async () => {
    const records = hub.system.records;
    const shownIds = async () => {
      const shown = await everythingShown(hub, "V4-EXEC-RES", "executive", WIDEST_QUERY);
      return [...new Set(shown.rows.filter((row) => row.kind === "interaction").map((row) => row.id))];
    };
    const [removed, draft, archived, control] = await shownIds();
    expect(control).toBeDefined();
    records.changeRow(INTERACTIONS, removed, { srih_removal: JSON.stringify({ by: "test", at: "2026-11-30T00:00:00Z" }) });
    records.changeRow(INTERACTIONS, draft, { srih_status: "draft" });
    records.changeRow(INTERACTIONS, archived, { statecode: 1 });
    expect(records.readRow(INTERACTIONS, removed), "the store still returns the removed interaction").toBeDefined();

    const output = captureOutput();
    const after = await shownIds();
    output.stop();
    records.reset();

    expect(after).toContain(control);
    for (const gone of [removed, draft, archived]) expect(after).not.toContain(gone);
    expect(output.lines.join("")).toContain('"diagnostic":"access.mismatch"');
  }, 300_000);
});
