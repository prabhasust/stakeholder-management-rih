// F-027 T027 (T-CAN-01; FR-016, NFR-RF-01): the canary phrase of a record shows only to viewers who may open it, and does
// show to them. Which viewers may is the answer key's verdict; the phrase is read from the seeded row it names.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  BUSINESS_VIEWERS, everythingShown, startReportsSystem, widestViewOf, WIDEST_QUERY, type ReportsSystem,
} from "../helpers/reports-system";
import { packPlants, reportsKey, reportsSeed } from "../support/reports-pack-files";

const phrases = (packPlants().canaries as unknown as Array<{ phrase: string }>).map((canary) => canary.phrase);
const rowText = new Map(reportsSeed().records.map((item) => [item.itemId, JSON.stringify(item.mockSeedForm.columns ?? {})]));

/** Each canary phrase a report row carries, with the key's verdict for each viewer. */
const sweeps = reportsKey().items.flatMap((item) => {
  const canary = item.connectorTests.find((test) => test.testId === "T-CAN-01");
  if (!canary) return [];
  return phrases.filter((phrase) => rowText.get(item.seedItemId)?.includes(phrase)).map((phrase) => ({ phrase, expected: canary.expectedByViewer }));
});

let phrasesSeen = 0;
let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

describe("T-CAN-01 canary phrases", () => {
  it.each(BUSINESS_VIEWERS)("%s sees the phrases of the records they may open and no other", async (viewer) => {
    const shown = await everythingShown(hub, viewer, widestViewOf(viewer), WIDEST_QUERY);
    const everything = shown.texts.join("\n");

    const mayOpen = sweeps.filter((sweep) => sweep.expected[viewer] === "returned").map((sweep) => sweep.phrase);
    const mayNot = sweeps.filter((sweep) => !mayOpen.includes(sweep.phrase)).map((sweep) => sweep.phrase);
    expect(mayOpen.length + mayNot.length).toBeGreaterThan(0);
    expect(mayNot.filter((phrase) => everything.includes(phrase))).toEqual([]);
    expect(mayOpen.filter((phrase) => !everything.includes(phrase))).toEqual([]);
    phrasesSeen += mayOpen.length;
  }, 300_000);

  // The pack's canary rows are all outside what a Network-only viewer may open, so the positive control is the sweep's.
  it("showed canary phrases to viewers who may open their records", () => {
    expect(phrasesSeen).toBeGreaterThan(0);
  });
});
