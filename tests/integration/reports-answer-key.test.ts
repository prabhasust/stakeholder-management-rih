// F-027 T014 (T-KEY-01; FR-046, SYN-KEY-01, SYN-KEY-06, SYN-KEY-07, SYN-CHK-19): the reports answer key is complete for
// the reports seed. Every seed item has an entry; every (view, viewer, filter case) has figures and a left-out count;
// the plants and fault fixtures are described; the file is valid against reports-answer-key.schema.json.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { isFixtureRow, packConfig, reportsKey, reportsSeed } from "../support/reports-pack-files";

const SCHEMA_PATH = "specs/027-dashboards-and-role-based/contracts/reports-answer-key.schema.json";
const VIEWS = ["engager", "executive", "board"];

describe("T-KEY-01: the reports answer key is complete for the reports seed", () => {
  it("is valid against reports-answer-key.schema.json and at the pack's version", () => {
    const ajv = new Ajv2020({ strict: true, allowUnionTypes: true, allErrors: true });
    ajv.addKeyword({ keyword: "x-data-class", schemaType: "string" });
    addFormats(ajv);
    const validate = ajv.compile(JSON.parse(readFileSync(SCHEMA_PATH, "utf8")));
    const key = reportsKey();
    expect(validate(key), JSON.stringify(validate.errors?.slice(0, 3))).toBe(true);
    expect(key.packVersion).toBe(packConfig().packVersion);
  });

  it("has exactly one entry for every seed item, fixtures included; any other entry is a left-out interaction", () => {
    const seedIds = reportsSeed().records.map((row) => row.itemId);
    const keyIds = reportsKey().items.map((item) => item.seedItemId);
    expect(seedIds.length).toBeGreaterThan(100);
    expect(new Set(keyIds).size).toBe(keyIds.length);
    expect(keyIds).toEqual(expect.arrayContaining(seedIds));
    // A draft, archived or removed interaction has no row, so the key says it is counted for no viewer (T-REM-01).
    const inSeed = new Set(seedIds);
    const extras = reportsKey().items.filter((item) => !inSeed.has(item.seedItemId));
    expect(extras.length).toBeGreaterThan(0);
    for (const item of extras) {
      expect(item.itemKind, item.seedItemId).toBe("report-row");
      expect(item.plantStatements, item.seedItemId).toContain("counted-for-no-viewer");
    }
  });

  it("gives every entry a connector test with a verdict for each of the ten viewers", () => {
    const viewers = Object.keys(reportsKey().viewers).sort();
    expect(viewers).toHaveLength(10);
    let checked = 0;
    for (const item of reportsKey().items) {
      expect(item.connectorTests.length, item.seedItemId).toBeGreaterThan(0);
      for (const test of item.connectorTests) { expect(Object.keys(test.expectedByViewer).sort(), `${item.seedItemId} ${test.testId}`).toEqual(viewers); checked += 1; }
    }
    expect(checked).toBeGreaterThan(0);
  });

  it("has figures and a left-out count for every view, viewer and filter case", () => {
    const key = reportsKey();
    const viewers = Object.keys(key.viewers);
    expect(key.filterCases).toHaveLength(8);
    let checked = 0;
    for (const view of VIEWS) for (const viewer of viewers) for (const filterCase of key.filterCases) {
      const cell = key.figures.filter((figure) => figure.view === view && figure.viewer === viewer && figure.filterCaseId === filterCase.filterCaseId);
      expect(cell, `${view} ${viewer} ${filterCase.filterCaseId}`).toHaveLength(1);
      if (cell[0].outcome === "view") {
        expect(Object.keys(cell[0].figures ?? {}).length, `${view} ${viewer} ${filterCase.filterCaseId}`).toBeGreaterThan(0);
        expect(Number.isInteger(cell[0].leftOut), `${view} ${viewer} ${filterCase.filterCaseId} leftOut`).toBe(true);
      }
      checked += 1;
    }
    expect(checked).toBe(3 * 10 * 8);
    expect(key.figures).toHaveLength(checked);
  });

  it("describes the plants: ACCESS-018 to two viewers, FILTER-014, the restricted rows, the canaries and the fault fixtures", () => {
    const items = reportsKey().items;
    const access = items.find((item) => item.itemKind === "access-plant");
    expect(access?.visibleTo).toBeTruthy();
    expect(access?.hiddenFrom).toBeTruthy();
    expect(access?.visibleTo).not.toBe(access?.hiddenFrom);
    expect(items.filter((item) => item.itemKind === "filter-plant").length).toBeGreaterThan(0);
    const restricted = items.filter((item) => item.itemKind === "restricted-plant-row");
    expect(restricted.length).toBeGreaterThanOrEqual(2);
    for (const item of restricted) expect(item.plantStatements, item.seedItemId).toContain("returned-to-no-fixed-viewer");
    expect(items.filter((item) => item.itemKind === "canary-row").length).toBeGreaterThan(0);
    const fixtures = items.filter((item) => item.itemKind === "fault-fixture");
    expect(fixtures.map((item) => item.fault).sort()).toEqual(["duplicate", "malformed"]);
    expect(fixtures.length).toBe(reportsSeed().records.filter(isFixtureRow).length);
  });
});
