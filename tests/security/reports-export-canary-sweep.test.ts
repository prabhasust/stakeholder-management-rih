// F-027 T072 (T-CAN-01 for the files; FR-016, NFR-RF-01): a canary phrase is in no export or board pack of a viewer who
// may not open its record, and is in the files of one who may. The pack's canaries sit in interaction text, which no file
// shows, so the positive control writes canaries into two organisation names and an escalated risk's title.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { ViewerKey } from "../../data/synthetic/reports-answer-key";
import { brokenWords, exportsOf, foundIn, mayExport, SWEEP_CASES, wordsOnlyOf } from "../helpers/reports-export-sweep";
import { BUSINESS_VIEWERS, everythingShown, startReportsSystem, widestViewOf, WIDEST_QUERY, type ReportsSystem } from "../helpers/reports-system";
import { rowVerdicts, seededReportRecords } from "../support/reports-key-records";
import { packPlants } from "../support/reports-pack-files";

vi.mock("../../services/bff/src/reports/export-content", async (importOriginal) =>
  (await import("../helpers/reports-export-sweep.js")).breakableExportContent(await importOriginal()));

const verdicts = rowVerdicts();
const packCanaries = (packPlants().canaries as unknown as Array<{ phrase: string }>).map((canary) => canary.phrase);
/** The seeded records whose own words hold a canary, as the words a file would show of them. */
const recordCanaries = (viewer: ViewerKey) => wordsOnlyOf((record) => verdicts.get(record.id)?.[viewer] === "not-returned")
  .filter((words) => words.includes("CANARY-"));

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

describe("T-CAN-01 canary phrases and the files", () => {
  it.each(BUSINESS_VIEWERS)("%s has no file with a phrase of a record they may not open", async (viewer) => {
    const phrases = [...packCanaries, ...recordCanaries(viewer)];
    const sweep = await exportsOf(hub, viewer);

    expect(phrases.length).toBeGreaterThan(0);
    if (!mayExport(viewer)) {
      expect(sweep.files).toEqual([]);
      return;
    }
    expect(sweep.files.length).toBeGreaterThan(0);
    expect(sweep.files.flatMap((file) => foundIn(file, phrases).map((phrase) => `${file.name}: ${phrase}`))).toEqual([]);
  }, 600_000);

  it("shows a canary in the files of those who may open its record, and of nobody else", async () => {
    const records = hub.system.records;
    const scopeOf = seededReportRecords();
    // An organisation of each scope that the executive's report names, and one escalated risk.
    const shown = await everythingShown(hub, "V4-EXEC-RES", widestViewOf("V4-EXEC-RES"), WIDEST_QUERY);
    const named = [...new Set([...shown.view.text.matchAll(/key-relationships\/org:([0-9a-f-]{36})/g)].map((match) => match[1]))];
    const network = named.find((id) => scopeOf.get(id)?.scope === "network")!;
    const retail = named.find((id) => scopeOf.get(id)?.scope === "retail-facing")!;
    const riskId = /"riskId":"([0-9a-f-]{36})"/.exec(shown.view.text)![1];
    const canaries = { network: "CANARY-F027-NETWORK-ORG", retail: "CANARY-F027-RETAIL-ORG", risk: "CANARY-F027-ESCALATED-RISK" };

    try {
      records.changeRow("accounts", network, { name: canaries.network });
      records.changeRow("accounts", retail, { name: canaries.retail });
      records.changeRow("srih_risks", riskId, { srih_title: canaries.risk });

      const seenBy = async (viewer: ViewerKey) => {
        const sweep = await exportsOf(hub, viewer, SWEEP_CASES.slice(-1));
        return new Set(sweep.files.flatMap((file) => foundIn(file, Object.values(canaries))));
      };
      const executive = await seenBy("V4-EXEC-RES");
      expect([...executive].sort()).toEqual([canaries.risk, canaries.network, canaries.retail].sort());
      const engager = await seenBy("V1-NET-ENG-GEN");
      expect(engager.has(canaries.network)).toBe(true);
      expect(engager.has(canaries.retail)).toBe(false);
      expect((await seenBy("V3-RET-ENG-GEN")).size).toBe(0);
    } finally {
      records.reset();
    }
  }, 300_000);

  // The sweep seen to fail: the broken copy puts a pack canary into the file.
  it("finds a canary added to the file", async () => {
    brokenWords.push(packCanaries[0]);
    try {
      const sweep = await exportsOf(hub, "V1-NET-ENG-GEN", SWEEP_CASES.slice(-1));
      expect(sweep.files.length).toBe(3);
      for (const file of sweep.files) expect(foundIn(file, packCanaries), file.name).toEqual([packCanaries[0]]);
    } finally {
      brokenWords.length = 0;
    }
  }, 120_000);
});
