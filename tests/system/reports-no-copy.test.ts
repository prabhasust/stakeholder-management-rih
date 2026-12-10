// F-027 T031 (T-NOC-01, views part; FR-015, D12): the hub keeps no report row between requests. A viewer who moves out of
// a team sees none of its rows on the next view, and the reports module has nowhere to keep one.
import { readdirSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FIXED_VIEWERS } from "../../data/synthetic/reports-answer-key";
import {
  everythingShown, startReportsSystem, WIDEST_QUERY, type ReportsSystem,
} from "../helpers/reports-system";
import { seededReportRecords } from "../support/reports-key-records";

const records = seededReportRecords();
const MODULE = "services/bff/src/reports";
let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

describe("T-NOC-01 nothing is kept", () => {
  it("shows no Network row once the viewer has left Network, and asks the reporting service again", async () => {
    const calls = () => hub.system.reports.mock.statusView(hub.system.reports.runId).requests.length;
    const scopesShown = async () => {
      const shown = await everythingShown(hub, "V4-EXEC-RES", "executive", WIDEST_QUERY);
      return new Set(shown.rows.map((row) => records.get(row.id)!.scope));
    };
    expect(await scopesShown()).toContain("network");
    const callsBefore = calls();
    // The mover: the next request is decided on the access the viewer holds then (F-009).
    hub.system.records.changeUserAccess(FIXED_VIEWERS["V4-EXEC-RES"], { scopes: ["retail-facing"] });

    const after = await scopesShown();
    hub.system.records.reset();

    expect(after.size).toBeGreaterThan(0);
    expect(after).not.toContain("network");
    expect(calls()).toBeGreaterThan(callsBefore);
  }, 240_000);

  it("holds no store, file or memory cache in the reports module", () => {
    // Every file of the module, those of its folders too (the Office writers).
    const files = readdirSync(MODULE, { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".ts"));
    const sources = files.map((file) => readFileSync(`${MODULE}/${file}`, "utf8"));

    expect(sources.length).toBeGreaterThan(5);
    for (const source of sources) {
      expect(source).not.toMatch(/node:fs|node:sqlite|\bredis\b/);
      // A module-level collection or a mutable module-level binding would outlive the request.
      expect(source).not.toMatch(/^(export )?(let|var) /m);
      expect(source).not.toMatch(/^(export )?const \w+[^=]*= new (Map|Set|WeakMap)(<[^()]*>)?\(\)/m);
    }
  });
});
