// F-027 T027 (T-RF-02; FR-012, FR-014, FR-049): no restricted row reaches any viewer, every reply says so, and the number
// left out is written to the access log (never to the reply) and equals the answer key's.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  BUSINESS_VIEWERS, everythingShown, keyFigures, queryOf, startReportsSystem, viewPath, viewsOf, widestViewOf,
  WIDEST_QUERY, type ReportsSystem,
} from "../helpers/reports-system";
import { seededReportRecords } from "../support/reports-key-records";
import { reportsKey } from "../support/reports-pack-files";

const NOTE = "Restricted records are not included in reports";
const restrictedIds = [...seededReportRecords().values()].filter((record) => record.sensitivity === "restricted").map((record) => record.id);

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

/** `leftOut` of the one entry a request wrote. */
function leftOutLogged(requestId: string): number {
  const entry = hub.system.records.accessLogRows().find((row) => row.srih_requestid === requestId);
  const logged = /(?:^|;)leftOut=(\d+)/.exec(String(entry?.srih_detail));
  if (!logged) throw new Error(`No access-log entry with leftOut for request ${requestId}.`);
  return Number(logged[1]);
}

describe("T-RF-02 restricted records are in no report", () => {
  it.each(BUSINESS_VIEWERS)("%s gets no restricted record, and every reply says they are left out", async (viewer) => {
    const shown = await everythingShown(hub, viewer, widestViewOf(viewer), WIDEST_QUERY);

    expect(restrictedIds.length).toBeGreaterThan(0);
    expect(shown.rows.length).toBeGreaterThan(0);
    for (const text of shown.texts) {
      expect(text).toContain(NOTE);
      expect(text).not.toContain("leftOut");
      for (const id of restrictedIds) expect(text).not.toContain(id);
    }
  }, 300_000);

  it("logs the key's leftOut for each view, viewer and filter case", async () => {
    let checked = 0;
    let aboveZero = 0;
    for (const viewer of BUSINESS_VIEWERS) {
      for (const view of viewsOf(viewer)) {
        for (const filterCase of reportsKey().filterCases) {
          const requestId = randomUUID();
          const reply = await hub.get(viewer, viewPath(view, queryOf(filterCase)), requestId);
          expect(reply.status, `${viewer} ${view} ${filterCase.filterCaseId}`).toBe(200);
          const expected = keyFigures(view, viewer, filterCase.filterCaseId).leftOut;
          expect(leftOutLogged(requestId), `${viewer} ${view} ${filterCase.filterCaseId}`).toBe(expected);
          checked += 1;
          if (expected! > 0) aboveZero += 1;
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
    expect(aboveZero).toBeGreaterThan(0);
  }, 300_000);
});
