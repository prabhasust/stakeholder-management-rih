// F-027 T016 (T-MCK-03; FR-039; RPT-02 to RPT-04): for each fixed test viewer and each table, the rows the reports mock
// gives are the rows the answer key names. A restricted row is given to nobody, and a row of both scopes needs both.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FIXED_VIEWERS } from "../../data/synthetic/reports-answer-key";
import { queryRows, rowsOf } from "../helpers/reports-mock-harness";
import { asSortedText, keyedRows } from "../helpers/reports-seed-rows";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { ordinaryRows, reportsSeed, tableOf } from "../support/reports-pack-files";

const TABLES = ["Organisations", "Stakeholders", "Interactions", "InteractionLinks", "InteractionTopics", "Commitments", "Risks", "ArtefactLinks"];
const VIEWERS = Object.entries(FIXED_VIEWERS);

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 300_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const rowsFor = async (hubUserId: string, table: string) => rowsOf(await queryRows(system.reports, table, { viewer: hubUserId }));

describe("T-MCK-03 each viewer gets the rows the answer key names", () => {
  it("every fixed viewer and table agrees with the key", async () => {
    const runDay = new Date();
    let casesRun = 0;
    let rowsExpected = 0;
    for (const [viewerKey, hubUserId] of VIEWERS) {
      for (const table of TABLES) {
        const expected = keyedRows(viewerKey, table, runDay);
        expect(asSortedText(await rowsFor(hubUserId, table)), `${viewerKey} ${table}`).toEqual(asSortedText(expected));
        casesRun += 1;
        rowsExpected += expected.length;
      }
    }
    expect(casesRun).toBe(80);
    expect(rowsExpected).toBeGreaterThan(0);
  }, 120_000);
});

describe("RPT-03 and RPT-04", () => {
  it("the seed's restricted plant rows are given to no fixed viewer", async () => {
    const planted = ordinaryRows(reportsSeed()).filter((row) => row.mockSeedForm.plant === "RESTRICTED-ROW");
    expect(planted.length).toBeGreaterThan(0);
    for (const [, hubUserId] of VIEWERS) {
      for (const row of await rowsFor(hubUserId, "Interactions")) expect(row["Interactions[sensitivity]"]).not.toBe("restricted");
    }
  });

  it("a row of both team scopes is given to an executive of both, and to no viewer of one", async () => {
    const composite = ordinaryRows(reportsSeed()).find((row) => row.scope === "network-and-retail-facing" && row.sensitivity !== "restricted")!;
    expect(composite).toBeDefined();
    const table = tableOf(composite);
    const isComposite = (row: Record<string, unknown>) => row[`${table}[scope]`] === "network-and-retail-facing";
    expect((await rowsFor(FIXED_VIEWERS["V4-EXEC-RES"], table)).some(isComposite)).toBe(true);
    for (const viewer of ["V1-NET-ENG-GEN", "V2-NET-ENG-RES", "V3-RET-ENG-GEN"] as const) {
      expect((await rowsFor(FIXED_VIEWERS[viewer], table)).some(isComposite), viewer).toBe(false);
    }
  });
});
