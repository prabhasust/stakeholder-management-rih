// The database mock (SYS-025, CON-25): stands in for the read-only paged database interface of SIM v1.5 section 5.11. Test
// code, never deployed (T-SEC-01). Over TLS 1.2 or higher on loopback, 127.0.0.1:3456 by default. Rules WM-01 and DB-01 to
// DB-03; the listener, WM-01 and the request log are shared with the other wider-backend mocks.
import { loadContractChecks } from "../shared/contract-checks";
import type { MockRunManager } from "../shared/run-manager";
import { TARGET_AUDIENCES } from "../shared/person-token";
import { createWiderMock, problem, type WiderCall, type WiderMock, type WiderReply } from "../shared/wider-backend-core";
import type { WiderIdentity } from "../shared/wider-identity";
import { DATABASE_CONTRACT_PATH, describeDatabaseMock } from "./description";
import { rowsPerPage, withRepeatedRow } from "./faults";
import { rowsOfQuery, rowsPersonMaySee, TABLES, whyQueryRefused } from "./rules";
import { DatabaseState, SEED_NAME, type DatabaseRunSettings, type ReferenceRowValue } from "./store";

export const DEFAULT_DATABASE_MOCK_PORT = 3456;
const MAX_BODY_BYTES = 16_384;
const CURSOR = /^[A-Za-z0-9_.~-]{1,256}$/;
const QUERY_SCHEMAS: Record<string, string> = { "sites-for-project": "SitesForProjectParameters", "projects-by-storyline": "ProjectsByStorylineParameters" };

export interface DatabaseMockOptions {
  manager: MockRunManager;
  identity: WiderIdentity;
  /** Where the seed is read from; a test gives a temporary copy. */
  seedsFolder?: string;
  slowDelayMilliseconds?: number;
  retryAfterSeconds?: number;
  /** `accessFilterOff` is refused in any mode but `simulated` (A-09). The mock itself exists only in simulated mode. */
  mode?: string;
}

export interface DatabaseMock extends WiderMock<DatabaseState> {
  /** Changes a run's test-only settings. A reset restores the defaults. */
  setRunSettings(runId: string, settings: Partial<DatabaseRunSettings>): void;
}

const cursorUnknown = (call: WiderCall): WiderReply => problem("database", "cursor_unknown", 400, "Bad request", "The cursor was not issued in this run for this request.", call.requestIdentifier);

export function createDatabaseMock(options: DatabaseMockOptions): DatabaseMock {
  const checks = loadContractChecks(DATABASE_CONTRACT_PATH);
  const mode = options.mode ?? "simulated";

  /** One page of `list` (already filtered by DB-01) after the cursor, as the reply. */
  function pageOf(call: WiderCall, state: DatabaseState, faultMode: string, listKey: string, list: readonly ReferenceRowValue[], after: string | null): WiderReply {
    let offset = 0;
    if (after !== null) {
      const known = state.offsetAfter(after, listKey, call.oid);
      if (known === undefined) return cursorUnknown(call);
      offset = known;
    }
    const page = list.slice(offset, offset + rowsPerPage(faultMode));
    const end = offset + page.length;
    return { status: 200, body: { rows: withRepeatedRow(page, faultMode), nextCursor: end < list.length ? state.issueCursor(listKey, call.oid, end) : null } };
  }

  const core = createWiderMock<DatabaseState>({
    name: "database",
    seedName: SEED_NAME,
    audience: TARGET_AUDIENCES.database,
    maxBodyBytes: MAX_BODY_BYTES,
    routes: [
      { method: "GET", pattern: /^\/db\/reference\/(?<table>[^/]+)$/, operationId: "readReferenceTable" },
      { method: "POST", pattern: /^\/db\/queries\/(?<name>[^/]+)$/, operationId: "runNamedQuery" },
    ],
    makeState: () => new DatabaseState(options.seedsFolder),
    // WM-02: the names the request carries, with their class (every field of this interface is general), before it is checked.
    observe(call) {
      const names = call.route.operationId === "readReferenceTable"
        ? [...new Set(call.query.keys())]
        : call.body !== null && typeof call.body === "object" ? Object.keys(call.body as object) : [];
      return { rowIds: [], fields: names.map((name) => ({ name, dataClass: "general" })), flags: [] };
    },
    whyMalformed(call) {
      if (call.route.operationId === "readReferenceTable") {
        if (!(TABLES as readonly string[]).includes(call.params.table)) return "table is not one of projects and sites";
        const undeclared = [...call.query.keys()].find((name) => name !== "after");
        if (undeclared) return `the query parameter ${undeclared} is not declared`;
        const after = call.query.get("after");
        return after !== null && !CURSOR.test(after) ? "after does not match the contract" : undefined;
      }
      if (call.bodyProblem === "not_json") return "the body is not JSON";
      const refused = whyQueryRefused(call.params.name, call.body);
      if (refused) return refused;
      // The contract's body is a choice between two schemas; the one the path name selects is the one that must fit.
      return checks.refusalOfSchema(QUERY_SCHEMAS[call.params.name], call.body);
    },
    answer(call, state, run): WiderReply {
      const visible = rowsPersonMaySee(state.rows, call.oid, state.settings.accessFilterOff);
      if (call.route.operationId === "readReferenceTable") {
        const { table } = call.params;
        return pageOf(call, state, run.faultMode, `table:${table}`, visible.filter((row) => row.table === table), call.query.get("after"));
      }
      const body = call.body as Record<string, unknown>;
      const listKey = `query:${call.params.name}:${JSON.stringify(Object.fromEntries(Object.entries(body).filter(([key]) => key !== "after").sort()))}`;
      return pageOf(call, state, run.faultMode, listKey, rowsOfQuery(visible, call.params.name, body), typeof body.after === "string" ? body.after : null);
    },
    describe: describeDatabaseMock,
    statusOf: (state) => ({
      mockVersion: describeDatabaseMock().mockVersion, packVersion: state.packVersion, settings: structuredClone(state.settings),
      rowCounts: { projects: state.rows.filter((row) => row.table === "projects").length, sites: state.rows.filter((row) => row.table === "sites").length },
    }),
  }, options);

  return {
    ...core,
    setRunSettings(runId, settings) {
      const state = core.stateOf(runId);
      if (!state) throw new Error("There is no such run.");
      if (settings.accessFilterOff === true && mode !== "simulated") throw new Error("accessFilterOff is refused outside simulated mode (A-09).");
      Object.assign(state.settings, settings);
    },
  };
}
