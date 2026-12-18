// The warehouse mock (SYS-016, CON-24): stands in for the batch-load interface of SIM v1.5 section 5.10. Test code, never
// deployed (T-SEC-01). Over TLS 1.2 or higher on loopback, 127.0.0.1:3455 by default, with the shared local certificate.
// Rules WM-01 to WM-05 are in `rules.ts` and `store.ts`; the faults are in `faults.ts`; the listener, WM-01 and the request
// log are shared with the other two wider-backend mocks (`mocks/shared/wider-backend-core.ts`).
import { loadContractChecks } from "../shared/contract-checks";
import type { MockRunManager } from "../shared/run-manager";
import { createWiderMock, type WiderCall, type WiderMock, type WiderMockOptions, type WiderReply } from "../shared/wider-backend-core";
import type { WiderIdentity } from "../shared/wider-identity";
import { TARGET_AUDIENCES } from "../shared/person-token";
import { describeWarehouseMock, WAREHOUSE_CONTRACT_PATH } from "./description";
import { deliveredRows, reportedCountAndChecksum, rowsKept } from "./faults";
import { receivedFromLoad } from "./rules";
import { SEED_NAME, WarehouseState, type HeldRow, type WarehouseRunSettings } from "./store";

export const DEFAULT_WAREHOUSE_MOCK_PORT = 3455;
// 5,000 rows of a few hundred bytes each; a little more than that is read so a larger body is answered 400.
const MAX_BODY_BYTES = 8 * 1024 * 1024;
const LOAD_ID = /^LOAD-[A-Za-z0-9-]{1,60}$/;

export interface WarehouseMockOptions {
  manager: MockRunManager;
  identity: WiderIdentity;
  /** Where the seed is read from; a test gives a temporary copy. */
  seedsFolder?: string;
  slowDelayMilliseconds?: number;
  retryAfterSeconds?: number;
}

export interface WarehouseMock extends WiderMock<WarehouseState> {
  /** Changes a run's test-only settings (mock specification section 3). A reset restores the defaults. */
  setRunSettings(runId: string, settings: Partial<WarehouseRunSettings>): void;
}

function statusOf(loadId: string, state: WarehouseState): WiderReply | undefined {
  const load = state.loads.get(loadId);
  if (!load) return undefined;
  const { rowCount, checksum } = reportedCountAndChecksum([...load.rows.values()], state.settings);
  return { status: 200, body: { loadId, status: load.status, rowCount, checksum } };
}

export function createWarehouseMock(options: WarehouseMockOptions): WarehouseMock {
  const checks = loadContractChecks(WAREHOUSE_CONTRACT_PATH);
  const base: WiderMockOptions = options;
  const core = createWiderMock<WarehouseState>({
    name: "warehouse",
    seedName: SEED_NAME,
    audience: TARGET_AUDIENCES.warehouse,
    maxBodyBytes: MAX_BODY_BYTES,
    routes: [
      { method: "POST", pattern: /^\/warehouse\/loads$/, operationId: "submitLoad" },
      { method: "GET", pattern: /^\/warehouse\/loads\/(?<loadId>[^/]+)$/, operationId: "readLoadStatus" },
    ],
    makeState: (simulationNow) => new WarehouseState(simulationNow, options.seedsFolder),
    // WM-02 to WM-04: before the body is checked, so a row the contract then refuses is still recorded and flagged.
    observe: (call, state) => (call.route.operationId === "submitLoad"
      ? receivedFromLoad(call.body, state.marks, state.settings.approvedDataClasses, state.settings.ringFencedScopes)
      : { rowIds: [], fields: [], flags: [] }),
    whyMalformed(call: WiderCall) {
      if (call.route.operationId === "readLoadStatus") return LOAD_ID.test(call.params.loadId) ? undefined : "loadId does not match the contract";
      if (call.bodyProblem === "not_json") return "the body is not JSON";
      const key = call.headers["idempotency-key"];
      if (typeof key !== "string") return "Idempotency-Key is missing";
      const body = checks.refusalOfBody("/warehouse/loads", "post", call.body);
      if (body) return body;
      return key === (call.body as { loadId: string }).loadId ? undefined : "Idempotency-Key differs from loadId";
    },
    answer(call, state, run): WiderReply {
      if (call.route.operationId === "readLoadStatus") {
        return statusOf(call.params.loadId, state)
          ?? { status: 404, headers: { "content-type": "application/problem+json" }, body: { type: "urn:srih:mock:warehouse:not_found", title: "Not found", status: 404, detail: "There is no such load in this run.", correlationId: call.requestIdentifier } };
      }
      const { loadId, rows } = call.body as { loadId: string; rows: HeldRow[] };
      // WM-05: the same loadId replaces that load's rows; a repeated last row (`duplicate`) collapses to one.
      const { kept, failed } = rowsKept(deliveredRows(rows, run.faultMode), state.settings);
      state.hold(loadId, failed ? "failed" : "complete", kept);
      if (failed) {
        return { status: 503, headers: { "content-type": "application/problem+json" }, body: { type: "urn:srih:mock:warehouse:unavailable", title: "Unavailable", status: 503, detail: "The load stopped part way.", correlationId: call.requestIdentifier } };
      }
      const accepted = statusOf(loadId, state) as WiderReply;
      return { ...accepted, status: 202 };
    },
    describe: describeWarehouseMock,
    statusOf: (state) => ({
      mockVersion: describeWarehouseMock().mockVersion, packVersion: state.packVersion, settings: structuredClone(state.settings),
      loads: [...state.loads.entries()].map(([loadId, load]) => ({ loadId, status: load.status, rowCount: load.rows.size, delivered: load.delivered })),
    }),
  }, base);

  return {
    ...core,
    setRunSettings(runId, settings) {
      const state = core.stateOf(runId);
      if (!state) throw new Error("There is no such run.");
      Object.assign(state.settings, settings);
    },
  };
}
