// The reporting mock (SYS-026, CON-26): stands in for the dataset-push and report-status interface of SIM v1.5 section 5.12.
// Test code, never deployed (T-SEC-01). Over TLS 1.2 or higher on loopback, 127.0.0.1:3457 by default. Rules WM-01 to WM-04
// and WM-06; the listener, WM-01 and the request log are shared with the other wider-backend mocks.
import { loadContractChecks } from "../shared/contract-checks";
import type { MockRunManager } from "../shared/run-manager";
import { TARGET_AUDIENCES } from "../shared/person-token";
import { createWiderMock, problem, type WiderMock, type WiderReply } from "../shared/wider-backend-core";
import type { WiderIdentity } from "../shared/wider-identity";
import { describeReportingMock, REPORTING_CONTRACT_PATH } from "./description";
import { receivedFromPush } from "./rules";
import { ReportingState, SEED_NAME, type HeldReportRow, type ReportingRunSettings } from "./store";

export const DEFAULT_REPORTING_MOCK_PORT = 3457;
const MAX_BODY_BYTES = 8 * 1024 * 1024;
const PUSH_PATH = "/reporting/datasets/{datasetId}/rows";

export interface ReportingMockOptions {
  manager: MockRunManager;
  identity: WiderIdentity;
  /** Where the seed is read from; a test gives a temporary copy. */
  seedsFolder?: string;
  slowDelayMilliseconds?: number;
  retryAfterSeconds?: number;
}

export interface ReportingMock extends WiderMock<ReportingState> {
  /** Changes a run's test-only settings. A reset restores the defaults. */
  setRunSettings(runId: string, settings: Partial<ReportingRunSettings>): void;
}

const notFound = (detail: string, requestIdentifier: string): WiderReply => problem("reporting", "not_found", 404, "Not found", detail, requestIdentifier);

export function createReportingMock(options: ReportingMockOptions): ReportingMock {
  const checks = loadContractChecks(REPORTING_CONTRACT_PATH);
  const core = createWiderMock<ReportingState>({
    name: "reporting",
    seedName: SEED_NAME,
    audience: TARGET_AUDIENCES.reporting,
    maxBodyBytes: MAX_BODY_BYTES,
    routes: [
      { method: "POST", pattern: /^\/reporting\/datasets\/(?<datasetId>[^/]+)\/rows$/, operationId: "pushDatasetRows" },
      { method: "GET", pattern: /^\/reporting\/reports\/(?<reportId>[^/]+)$/, operationId: "readReportStatus" },
    ],
    makeState: () => new ReportingState(options.seedsFolder),
    // WM-02 to WM-04: before the body is checked, so a row the contract then refuses is still recorded and flagged.
    observe: (call, state) => (call.route.operationId === "pushDatasetRows"
      ? receivedFromPush(call.body, state.mustExclude, state.settings.approvedDataClasses, state.settings.ringFencedScopes)
      : { rowIds: [], fields: [], flags: [] }),
    whyMalformed(call) {
      if (call.route.operationId === "readReportStatus") return /^RPT-[A-Z0-9-]{1,40}$/.test(call.params.reportId) ? undefined : "reportId does not match the contract";
      if (!/^DS-[A-Z0-9-]{1,40}$/.test(call.params.datasetId)) return "datasetId does not match the contract";
      if (call.bodyProblem === "not_json") return "the body is not JSON";
      const key = call.headers["idempotency-key"];
      if (typeof key !== "string") return "Idempotency-Key is missing";
      const body = checks.refusalOfBody(PUSH_PATH, "post", call.body);
      if (body) return body;
      return key === (call.body as { pushId: string }).pushId ? undefined : "Idempotency-Key differs from pushId";
    },
    answer(call, state, run): WiderReply {
      if (call.route.operationId === "readReportStatus") {
        if (call.params.reportId !== state.reportId) return notFound("There is no such report.", call.requestIdentifier);
        return { status: 200, body: { reportId: state.reportId, status: state.status, link: `https://127.0.0.1:3457/reports/${state.reportId}` } };
      }
      if (call.params.datasetId !== state.datasetId) return notFound("There is no such dataset.", call.requestIdentifier);
      const { pushId, rows } = call.body as { pushId: string; rows: HeldReportRow[] };
      // `duplicate`: the last row is delivered twice; WM-06 keeps one row per rowId.
      const delivered = run.faultMode === "duplicate" && rows.length > 0 ? [...rows, rows[rows.length - 1]] : rows;
      state.replaceRows(delivered, delivered.length);
      return { status: 200, body: { datasetId: state.datasetId, pushId, rowCount: state.rows.size } };
    },
    describe: describeReportingMock,
    statusOf: (state) => ({
      mockVersion: describeReportingMock().mockVersion, packVersion: state.packVersion, settings: structuredClone(state.settings),
      report: { reportId: state.reportId, datasetId: state.datasetId, status: state.status, rowCount: state.rows.size, delivered: state.lastDelivered },
    }),
  }, options);

  return {
    ...core,
    setRunSettings(runId, settings) {
      const state = core.stateOf(runId);
      if (!state) throw new Error("There is no such run.");
      Object.assign(state.settings, settings);
    },
  };
}
