// The app client mock: stands in for a Power App calling the hub (SYS-024; FR-004, FR-019 to FR-022, FR-025). It is a
// caller, not a service (A-03): it runs the scripted calls of `sys-024` against the BFF's app-action door as named users
// and keeps what came back as names and classes. Test code, never deployed (SIM-MCK-18). Its own control routes are over
// TLS 1.2 or higher on loopback and need the run's mock credential.
import type { IncomingMessage, ServerResponse } from "node:http";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { listenOnLoopback, type ListeningOutlookMock } from "../outlook-mail/server";
import { sendJson } from "../shared/http-helpers";
import type { MockRunManager } from "../shared/run-manager";
import { loadMockSeed } from "../shared/seed-loader";
import { describeAppClientMock, type AppClientMockDescription } from "./description";
import { runScript, type BffTarget, type CallOutcome, type ScriptedCall } from "./script-runner";

const SEED_NAME = "sys-024";
export const DEFAULT_APP_CLIENT_MOCK_PORT = 3466;
export const APP_CLIENT_RUN_PERSONA = "MOCK-TEST-PERSONA";
const CONTRACT_PATH = "specs/039-dynamics-365-power-apps/contracts/f039-bff.openapi.yaml";
const RUN_ROUTE = /^\/_srih\/runs\/([^/]+)\/(script|log)$/;

export interface AppClientMockOptions {
  manager: MockRunManager;
  /** A Power App user token of the named user (APC-01): from the identity mock's test-token route. */
  tokenFor(userAlias: string): Promise<string>;
  /** Where the BFF is, asked at each run because the BFF starts after the mock. */
  bff(): BffTarget;
  /** The class of a returned field, for the received-fields record (APC-03). */
  classOf(fieldName: string): string;
  /** Where the seed is read from; a test gives a temporary copy. */
  seedsFolder?: string;
}

export interface AppClientStatusView {
  runId: string;
  faultMode: string;
  scriptRuns: number;
  callsSent: number;
}

export interface AppClientMock {
  /** Makes a run; throws when the seed is not at the pack's version. */
  createRun(settings?: { simulationNow?: Date }): { runId: string };
  resetRun(runId: string): boolean;
  listen(port: number): Promise<ListeningOutlookMock>;
  describe(): AppClientMockDescription;
  hasRun(runId: string): boolean;
  /** APC-02: runs the scripted calls in order and returns what each got. */
  runScript(runId: string): Promise<CallOutcome[]>;
  /** APC-03: every call sent since the start or the last reset. */
  log(runId: string): CallOutcome[];
  statusView(runId: string): AppClientStatusView;
}

/** One run's state: the scripted calls from the seed, and what has happened since. */
class AppClientState {
  public readonly calls: ScriptedCall[] = [];
  public duplicateCallId = "";
  public outcomes: CallOutcome[] = [];
  public scriptRuns = 0;

  public constructor(seed: ReturnType<typeof loadMockSeed>) {
    for (const item of (seed.records ?? []) as Array<{ mockSeedForm: Record<string, unknown> }>) {
      const form = item.mockSeedForm;
      if (form.fault === "duplicate") this.duplicateCallId = String(form.callId);
      else if (form.fault === undefined) {
        this.calls.push({ callId: String(form.callId), actionId: String(form.actionId), userAlias: String(form.userAlias), query: form.query as ScriptedCall["query"] });
      }
    }
  }
}

export function createAppClientMock(options: AppClientMockOptions): AppClientMock {
  const { manager } = options;
  const contract = loadOpenApiContract(CONTRACT_PATH);
  // The loader refuses a seed built from another pack version (SYN-SEED-04).
  const loadSeed = () => loadMockSeed(SEED_NAME, { seedsFolder: options.seedsFolder });
  manager.registerStateFactory(SEED_NAME, () => new AppClientState(loadSeed()));

  const stateOf = (runId: string): AppClientState => {
    const state = manager.getBackendState<AppClientState>(runId);
    if (!state) throw new Error(`The app client mock has no run ${runId}`);
    return state;
  };

  const mock: AppClientMock = {
    createRun(settings = {}) {
      loadSeed();
      return { runId: manager.create(APP_CLIENT_RUN_PERSONA, SEED_NAME, settings.simulationNow ?? new Date()).runId };
    },
    resetRun(runId) {
      const run = manager.getRun(runId);
      return run ? manager.reset(runId, run.personaId) : false;
    },
    listen: (port) => listenOnLoopback(port, handle, { status: 503, body: { category: "unavailable", retryable: true } }),
    describe: describeAppClientMock,
    hasRun: (runId) => manager.getBackendState(runId) instanceof AppClientState,
    async runScript(runId) {
      const state = stateOf(runId);
      const sent = await runScript(state.calls, {
        // A caller has no service to take down or slow (A-03): only these two modes change what is sent.
        faultMode: manager.getRun(runId)?.faultMode ?? "none",
        tokenFor: options.tokenFor,
        bff: options.bff(),
        contract,
        classOf: options.classOf,
        duplicateCallId: state.duplicateCallId,
      });
      state.outcomes.push(...sent);
      state.scriptRuns += 1;
      return structuredClone(sent);
    },
    log: (runId) => structuredClone(stateOf(runId).outcomes),
    statusView(runId) {
      const state = stateOf(runId);
      return { runId, faultMode: manager.getRun(runId)?.faultMode ?? "none", scriptRuns: state.scriptRuns, callsSent: state.outcomes.length };
    },
  };

  /** The run of this seed whose credential the caller sent; none for a missing or unknown one. */
  function runFor(request: IncomingMessage): string | undefined {
    const sent = request.headers["x-srih-mock-run"];
    const credential = Array.isArray(sent) ? sent[0] : sent;
    return manager.runIds().find((id) => manager.getRun(id)?.seedName === SEED_NAME && manager.isCredentialAccepted(id, credential));
  }

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const runId = runFor(request);
    if (runId === undefined) return sendJson(response, 401, { category: "not_signed_in", retryable: false });
    const path = new URL(request.url ?? "/", "https://127.0.0.1").pathname;
    if (request.method === "GET" && path === "/_srih/status") return sendJson(response, 200, mock.statusView(runId));
    const route = RUN_ROUTE.exec(path);
    // A credential opens its own run only.
    if (!route || route[1] !== runId) return sendJson(response, 404, { category: "not_found", retryable: false });
    if (request.method === "POST" && route[2] === "script") return sendJson(response, 200, await mock.runScript(runId));
    if (request.method === "GET" && route[2] === "log") return sendJson(response, 200, mock.log(runId));
    sendJson(response, 404, { category: "not_found", retryable: false });
  }

  return mock;
}
