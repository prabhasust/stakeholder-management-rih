// F-027 T027 (T-HID-01; FR-006, NFR-PRV-04, FS-INT-06): no hidden field, no opinion marker and no person's name is in any
// reply, with or without the column profile, nor in anything the reporting service received.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BUSINESS_VIEWERS, everythingShown, startReportsSystem, widestViewOf, WIDEST_QUERY, type ReportsSystem } from "../helpers/reports-system";
import { packPlants, recordsSeed } from "../support/reports-pack-files";

// The columns of the records seed no report may carry (data-model section 3), and the columns that name a person.
const HIDDEN_COLUMNS = [
  "srih_notes", "srih_stakeholderviews", "srih_summary", "srih_decisions", "srih_outcomes", "srih_actions", "srih_description",
  "srih_comment", "srih_note", "fullname", "emailaddress1",
];
// Titles and subjects are report text; a hidden value that merely repeats one cannot be told apart from it.
const SHOWN_COLUMNS = ["srih_title", "srih_subject", "name", "srih_name"];
// Shorter values are ordinary words that a label may hold by chance.
const SHORTEST_TELLING_VALUE = 14;

const forms = recordsSeed().records.map((item) => item.mockSeedForm as Record<string, unknown>);
const valuesOf = (columns: string[]) => forms.flatMap((form) => columns.flatMap((column) => (typeof form[column] === "string" ? [form[column] as string] : [])));
const shownValues = new Set(valuesOf(SHOWN_COLUMNS));
const marker = packPlants().filterPlants.find((plant) => plant.plantId === "FILTER-014") as unknown as { marker: string };
const hiddenValues = [...new Set([...valuesOf(HIDDEN_COLUMNS), marker.marker])]
  .filter((value) => value.length >= SHORTEST_TELLING_VALUE && ![...shownValues].some((shown) => shown.includes(value)));

/** The hidden values found in a text, JSON escaping included. */
const found = (text: string) => hiddenValues.filter((value) => text.includes(JSON.stringify(value).slice(1, -1)));

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

describe("T-HID-01 no hidden field and no person's name", () => {
  it.each(BUSINESS_VIEWERS)("%s: no reply holds one", async (viewer) => {
    const shown = await everythingShown(hub, viewer, widestViewOf(viewer), WIDEST_QUERY);

    expect(hiddenValues.length).toBeGreaterThan(50);
    expect(shown.rows.some((row) => row.kind === "stakeholder")).toBe(true);
    expect(shown.texts.flatMap(found)).toEqual([]);
  }, 300_000);

  it("the reporting service was sent none of them", () => {
    const received = JSON.stringify(hub.system.reports.mock.statusView(hub.system.reports.runId));
    expect(hub.system.reports.mock.statusView(hub.system.reports.runId).requests.length).toBeGreaterThan(0);
    expect(found(received)).toEqual([]);
  });
});
