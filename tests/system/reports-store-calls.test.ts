// F-027 T063 (T-PERF-01, counting part; NFR-PERF-04; data-model section 4.3 "Store calls"): the second check of a view
// reads each of the five record kinds in batches, never one record at a time. For each view, the calls made for a kind
// are at most ceil(distinct ids / 100). Counted at the record store connector, which sends one request per call.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { RecordStoreConnector } from "../../connectors/record-store/record-store-connector";
import type { ViewerKey } from "../../data/synthetic/reports-answer-key";
import { startReportsSystem, viewPath, viewsOf, type ReportsSystem } from "../helpers/reports-system";

const KINDS = ["organisation", "person", "interaction", "commitment", "risk"] as const;
const CASES = (["V4-EXEC-RES", "V1-NET-ENG-GEN"] as const).flatMap((viewer: ViewerKey) => viewsOf(viewer).map((view) => [viewer, view] as const));

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

describe("T-PERF-01 store calls of a view", () => {
  it.each(CASES)("nfr_perf_04 %s %s reads each kind in batches of 100", async (viewer, view) => {
    const spy = vi.spyOn(RecordStoreConnector.prototype, "listRecords");

    const reply = await hub.get(viewer, viewPath(view));

    expect(reply.status, reply.text).toBe(200);
    // The second check is the read that asks for named records with their current level and state.
    const reads = spy.mock.calls.filter(([, , query]) => query.whereIn?.field === "id" && query.fields?.includes("sensitivity"));
    spy.mockRestore();
    expect(reads.length, "the second check was seen").toBeGreaterThan(0);
    for (const kind of KINDS) {
      const ofKind = reads.filter(([, table]) => table === kind);
      const asked = ofKind.flatMap(([, , query]) => query.whereIn!.values);
      expect(new Set(asked).size, `${kind}: no id is asked for twice`).toBe(asked.length);
      expect(ofKind.length, `${kind}: ${asked.length} ids`).toBeLessThanOrEqual(Math.ceil(asked.length / 100));
    }
  }, 120_000);
});
