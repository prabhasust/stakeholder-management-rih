// The messaging mock: stands in for the part of Azure integration services CON-22 uses (SYS-020; F-040 FR-018 to
// FR-022; mocks/azure-integration/SPEC.md). Test code, never deployed (SIM-MCK-18). It serves only the operations of
// the one vendor contract file, over TLS 1.2 or higher on loopback (127.0.0.1:3451; DEC-F040-08 chose 3448, which F-041 now holds).
//
// One call goes: find the operation -> CON-22's token for that interface (MSG-01) -> a reply a test forced -> the run's
// fault mode -> the body -> the operation and its rules -> the request log (MSG-09) -> a `slow` wait (MSG-11) -> reply.
import { readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createServer, type Server } from "node:https";
import type { AddressInfo } from "node:net";
import { createLocalCertificate } from "../../scripts/create-local-certificate";
import type { FaultMode } from "../shared/fault-modes";
import { verifyMockToken, type MockTrust } from "../shared/mock-token-verifier";
import { callerRequestIdentifier } from "../shared/request-log";
import type { MockRun, MockRunManager } from "../shared/run-manager";
import { loadMockSeed, type MockSeed } from "../shared/seed-loader";
import { CONTRACT_PATH, findRoute, readMockContract, type ContractRoute } from "./contract";
import { describeMessagingMock, type MessagingMockDescription } from "./description";
import {
  DEFAULT_MAXIMUM_DELIVERIES, HELD_ASIDE_QUEUE_NAME, MessagingEntities, QUEUE_NAME, SUBSCRIPTION_NAME, TOPIC_NAME,
  loadSeedIntoEntities, type MaximumDeliveries, type StoredMessage, type StoreName,
} from "./entities";
import { SLOW_DELAY_MILLISECONDS, errorReply, faultReply, type MockReply } from "./faults";
import { performOperation, type OperationResult } from "./operations";
import { MessagingRequestLog, type MessagingLogEntry } from "./request-log";
import { MAXIMUM_BODY_BYTES, TOO_MANY_DELIVERIES_REASON, assertMessagingSeed } from "./rules";
import { ForcedReplies, type ForcedReply } from "./test-controls";
import { WorkflowRuns } from "./workflows";

const SEED_NAME = "sys-020";
export const DEFAULT_MESSAGING_MOCK_PORT = 3451;
export const MESSAGING_CLIENT_ID = "srih-sim-messaging";
const SERVICE_BUS_AUDIENCE = "https://servicebus.azure.net";
const LOGIC_APPS_AUDIENCE = "https://logic.azure.com";
const RUN_PERSONA = "MOCK-TEST-PERSONA";

export interface MessagingMockOptions {
  manager: MockRunManager;
  /** Whose tokens the mock accepts: the identity mock's keys, read on each call so a reset of it counts (MSG-01). */
  trust: () => MockTrust;
  clientId?: string;
  /** Where the seed is read from; a test gives a temporary copy. */
  seedsFolder?: string;
  contractPath?: string;
  maximumDeliveries?: Partial<MaximumDeliveries>;
  slowDelayMilliseconds?: number;
  /** The time locks and duplicate detection are judged by. */
  now?: () => Date;
}

export interface MessagingStatusView {
  marker: "SIMULATED DATA";
  runId: string;
  faultMode: FaultMode;
  /** Ids, event kinds and held-aside reasons only: no scope, sensitivity or person (MSG-12). */
  entities: Array<{ entity: string; count: number; messages: Array<{ messageId?: string; eventKind?: string; heldAsideReason?: string }> }>;
  workflowRuns: number;
}

export interface ListeningMessagingMock {
  url: string;
  certificatePem: string;
  close(): Promise<void>;
}

export interface MessagingMock {
  /** Makes a run from the seed and serves it from now on; throws when the seed is refused (MSG-10). */
  createRun(simulationNow?: Date): { runId: string; runCredential: string };
  /** Returns the run to its seed state with an empty log (SIM-MCK-06). */
  resetRun(runId: string): boolean;
  listen(port: number): Promise<ListeningMessagingMock>;
  describe(): MessagingMockDescription;
  statusView(runId: string): MessagingStatusView;
  /** Test only: no messages and no memory of what was sent. */
  emptyRun(runId: string): void;
  /** Test only: a chosen status for a chosen operation, without acting. */
  forceReply(runId: string, forced: ForcedReply): void;
  /** Test only: every vendor call of the run (MSG-09). */
  requestLog(runId: string): MessagingLogEntry[];
}

/** A run's state: built from the seed when the run is made, and again on every reset. */
interface RunState {
  entities: MessagingEntities;
  workflows: WorkflowRuns;
  log: MessagingRequestLog;
  forced: ForcedReplies;
}

const STORE_LABELS: Record<StoreName, string> = {
  queue: QUEUE_NAME,
  subscription: `${TOPIC_NAME}/subscriptions/${SUBSCRIPTION_NAME}`,
  held_aside_queue: HELD_ASIDE_QUEUE_NAME,
  queue_dead_letter: `${QUEUE_NAME}/$DeadLetterQueue`,
  subscription_dead_letter: `${TOPIC_NAME}/subscriptions/${SUBSCRIPTION_NAME}/$DeadLetterQueue`,
  held_aside_dead_letter: `${HELD_ASIDE_QUEUE_NAME}/$DeadLetterQueue`,
};

function statusOfMessage(message: StoredMessage): MessagingStatusView["entities"][number]["messages"][number] {
  let eventKind: unknown;
  try {
    eventKind = (JSON.parse(message.body.toString("utf8")) as { eventKind?: unknown }).eventKind;
  } catch {
    eventKind = undefined;
  }
  const reason = message.heldReason ?? (message.deadLetterReason === TOO_MANY_DELIVERIES_REASON ? "too_many_deliveries" : undefined);
  return {
    messageId: message.messageId,
    ...(typeof eventKind === "string" ? { eventKind } : {}),
    ...(reason ? { heldAsideReason: reason } : {}),
  };
}

/** Reads the whole body; undefined when it is over the limit. The rest is still read, so the 413 can be sent. */
function readBody(request: IncomingMessage): Promise<Buffer | undefined> {
  return new Promise((resolve) => {
    let received = 0;
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => {
      received += chunk.length;
      if (received <= MAXIMUM_BODY_BYTES) chunks.push(chunk);
    });
    request.on("end", () => resolve(received > MAXIMUM_BODY_BYTES ? undefined : Buffer.concat(chunks)));
    request.on("error", () => resolve(undefined));
  });
}

function sendReply(response: ServerResponse, reply: MockReply): void {
  response.statusCode = reply.status;
  for (const [name, value] of Object.entries(reply.headers ?? {})) response.setHeader(name, value);
  response.end(reply.body);
}

const sendJson = (response: ServerResponse, status: number, value: unknown): void =>
  sendReply(response, { status, headers: { "content-type": "application/json" }, body: JSON.stringify(value) });

const sleep = (milliseconds: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, milliseconds));

function headersOf(request: IncomingMessage): Record<string, string | undefined> {
  return Object.fromEntries(Object.entries(request.headers).map(([name, value]) => [name, Array.isArray(value) ? value[0] : value]));
}

/** The entity or workflow part of an address, as the log names it. */
function entityOf(values: Record<string, string>, pathname: string): string {
  return values.workflowName ?? decodeURIComponent(pathname.slice(1).split("/messages")[0]);
}

export function createMessagingMock(options: MessagingMockOptions): MessagingMock {
  const { manager, trust } = options;
  const clientId = options.clientId ?? MESSAGING_CLIENT_ID;
  const now = options.now ?? (() => new Date());
  const slowDelay = options.slowDelayMilliseconds ?? SLOW_DELAY_MILLISECONDS;
  const maximumDeliveries: MaximumDeliveries = { ...DEFAULT_MAXIMUM_DELIVERIES, ...options.maximumDeliveries };
  // Read here, so a contract the code does not match stops the start (T-CTR-02).
  const contract = readMockContract(options.contractPath ?? CONTRACT_PATH);
  let servedRunId: string | undefined;

  const readSeed = (): MockSeed => loadMockSeed(SEED_NAME, { seedsFolder: options.seedsFolder });

  function buildState(seed: MockSeed, simulationNow: Date): RunState {
    const source = options.seedsFolder ? readSeed() : seed;
    assertMessagingSeed(source);
    const entities = new MessagingEntities(maximumDeliveries, now);
    loadSeedIntoEntities(entities, source.records, simulationNow);
    return { entities, workflows: new WorkflowRuns(), log: new MessagingRequestLog(), forced: new ForcedReplies() };
  }
  manager.registerStateFactory(SEED_NAME, buildState);

  function stateOf(runId: string): RunState {
    const state = manager.getBackendState<RunState>(runId);
    if (!state) throw new Error(`The messaging mock has no run ${runId}.`);
    return state;
  }

  /** MSG-01: the caller's claims only when it is CON-22's own application token for this audience. */
  function isMessagingConnector(authorization: string | undefined, audience: string): boolean {
    if (!authorization?.startsWith("Bearer ")) return false;
    try {
      const claims = verifyMockToken(authorization.slice("Bearer ".length), trust());
      return claims.idtyp === "app" && claims.appid === clientId && claims.aud === audience;
    } catch {
      return false;
    }
  }

  async function handleOperation(request: IncomingMessage, response: ServerResponse, run: MockRun, found: { route: ContractRoute; values: Record<string, string> }, pathname: string): Promise<void> {
    const state = stateOf(run.runId);
    const { operationId } = found.route;
    const isWorkflow = operationId === "invokeWorkflowTrigger";
    const audience = isWorkflow ? LOGIC_APPS_AUDIENCE : SERVICE_BUS_AUDIENCE;
    const headers = headersOf(request);
    const body = await readBody(request);

    const record = (result: OperationResult, callerClientId: string): void => {
      const fields = result.fields ?? [];
      state.log.add({
        at: now().toISOString(), requestId: headers["x-ms-client-request-id"] ?? "", callerClientId, audience,
        operationId, entity: entityOf(found.values, pathname), messageId: result.messageId, fields, outcome: result.outcome,
      });
      // The shared status view keeps its own short, payload-free line for each call.
      manager.recordRequest(run.runId, {
        requestIdentifier: callerRequestIdentifier(request.headers), fieldNames: fields.map((field) => field.name),
        dataClasses: [...new Set(fields.map((field) => field.dataClass))], outcome: `${operationId}:${result.outcome}`, origin: "hub",
      });
    };
    const answer = (reply: MockReply, callerClientId = clientId): void => {
      record({ reply, outcome: String(reply.status) }, callerClientId);
      sendReply(response, reply);
    };

    if (!isMessagingConnector(headers.authorization, audience)) return answer(errorReply(401, isWorkflow), "unknown");
    const forced = state.forced.take(operationId);
    if (forced !== undefined) return answer(errorReply(forced, isWorkflow));
    const faulted = faultReply(run.faultMode, operationId);
    if (faulted) return answer(faulted);
    if (body === undefined) return answer(errorReply(413, isWorkflow));

    // MSG-11: the work is done first, so a caller that stops waiting has still sent its message.
    const result = performOperation(
      { entities: state.entities, workflows: state.workflows, fieldClasses: contract.fieldClasses, duplicateFault: run.faultMode === "duplicate" },
      { operationId, values: found.values, headers, body },
    );
    record(result, clientId);
    if (run.faultMode === "slow") await sleep(slowDelay);
    sendReply(response, result.reply);
  }

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const pathname = new URL(request.url ?? "/", "https://127.0.0.1").pathname;
    const method = request.method ?? "";
    const run = servedRunId ? manager.getRun(servedRunId) : undefined;
    if (method === "GET" && pathname === "/_srih/description") return sendJson(response, 200, describeMessagingMock(contract, maximumDeliveries));
    if (method === "GET" && pathname === "/_srih/health") {
      const ready = run !== undefined && run.faultMode !== "down";
      return sendJson(response, ready ? 200 : 503, { status: ready ? "ok" : "unavailable" });
    }
    const found = findRoute(contract, method, pathname);
    if (!found) return sendReply(response, errorReply(404, false));
    if (!run) return sendReply(response, errorReply(503, false));
    await handleOperation(request, response, run, found, pathname);
  }

  return {
    createRun(simulationNow = now()) {
      // The seed is checked before the run is made, so a refused seed leaves no run behind.
      assertMessagingSeed(readSeed());
      const run = manager.create(RUN_PERSONA, SEED_NAME, simulationNow);
      servedRunId = run.runId;
      return { runId: run.runId, runCredential: run.credential.credential };
    },
    resetRun(runId) {
      const run = manager.getRun(runId);
      return run?.seedName === SEED_NAME ? manager.reset(runId, run.personaId) : false;
    },
    async listen(port) {
      const files = createLocalCertificate();
      const certificatePem = readFileSync(files.certificatePath, "utf8");
      const server: Server = createServer({ key: readFileSync(files.keyPath), cert: certificatePem, minVersion: "TLSv1.2" }, (request, response) => {
        void handle(request, response).catch(() => {
          if (!response.headersSent) sendReply(response, errorReply(500, false));
        });
      });
      // A client that offers only an old TLS version, or plain HTTP, fails the handshake; that is the refusal.
      server.on("tlsClientError", () => undefined);
      await new Promise<void>((resolve, reject) => {
        server.once("error", reject);
        server.listen(port, "127.0.0.1", resolve);
      });
      const { port: boundPort } = server.address() as AddressInfo;
      return {
        url: `https://127.0.0.1:${boundPort}`,
        certificatePem,
        close: () => new Promise<void>((resolve) => {
          server.closeAllConnections();
          server.close(() => resolve());
        }),
      };
    },
    describe: () => describeMessagingMock(contract, maximumDeliveries),
    statusView(runId) {
      const state = stateOf(runId);
      const entities = (Object.keys(STORE_LABELS) as StoreName[]).map((store) => {
        const messages = state.entities.stores[store].map(statusOfMessage);
        return { entity: STORE_LABELS[store], count: messages.length, messages };
      });
      return { marker: "SIMULATED DATA", runId, faultMode: manager.getRun(runId)?.faultMode ?? "none", entities, workflowRuns: state.workflows.count() };
    },
    emptyRun(runId) {
      const state = stateOf(runId);
      state.entities.empty();
      state.workflows.clear();
    },
    forceReply: (runId, forced) => stateOf(runId).forced.add(forced),
    requestLog: (runId) => stateOf(runId).log.read(),
  };
}
