// Helpers the three conformance tests share: start a mock server with one target mounted, start a run,
// switch a fault, and read the mock's status page, received fields and request log.
import { BackendRouter } from "../../mocks/shared/backend-router";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { MockRunManager } from "../../mocks/shared/run-manager";
import type { RunningMockServer } from "./start-mock-server";
import { startMockServer } from "./start-mock-server";
import type {
  ConformanceConnectorOptions,
  ConformanceLimits,
  ConformanceTarget,
  TargetFacts,
} from "./conformance-targets";
import { createFakeClock } from "./fake-clock";

const PERSONA_ID = "MOCK-TEST-PERSONA";
// Any MOCK-TOKEN- value may start a run; the run then issues its own credential.
const RUN_STARTING_BEARER = "MOCK-TOKEN-conformance-test";

export interface ConformanceRun {
  runId: string;
  /** The run's own mock credential. */
  bearer: string;
  /** `<server>/v1/mock-runs/<runId>`: the mock run address. */
  runAddress: string;
  /** The connector's address setting for this target. */
  connectorAddress: string;
}

export const quickLimits: ConformanceLimits = {
  timeoutMilliseconds: 5000,
  retryLimit: 0, // one call is one request, so a test can count requests exactly
  backOffMilliseconds: 10,
  circuitBreakerOpenMilliseconds: 30000,
  processingLocation: "Australia",
};

export async function startServerFor(target: ConformanceTarget): Promise<RunningMockServer & { baseUrl: string }> {
  const backendRouter = new BackendRouter();
  const manager = new MockRunManager();
  target.mountMock(backendRouter, manager);
  return startMockServer({ backendRouter, manager });
}

/** Starts a run on a server that has the target's mock mounted. Needs only the facts, so a mock's own tests can use it too. */
export async function startRun(target: TargetFacts, baseUrl: string, personaId = PERSONA_ID): Promise<ConformanceRun> {
  const seeded = target.seedName !== undefined;
  const response = await fetch(`${baseUrl}${seeded ? "/v1/mock-runs" : "/v1/seedless-mock-runs"}`, {
    method: "POST",
    headers: { authorization: `Bearer ${RUN_STARTING_BEARER}`, "content-type": "application/json" },
    body: JSON.stringify(seeded
      ? { personaId, seedName: target.seedName }
      : { personaId, backend: target.mockBackend }),
  });
  if (response.status !== 201) throw new Error(`The mock server refused to start a run: ${response.status}`);
  const created = await response.json() as { runId: string; credential: string };
  const runAddress = `${baseUrl}/v1/mock-runs/${created.runId}`;
  return {
    runId: created.runId,
    bearer: created.credential,
    runAddress,
    connectorAddress: `${runAddress}${target.addressSuffix}`,
  };
}

/** The settings a connector gets in a normal simulated run. A test changes the one thing it is about. */
export function simulatedOptions(run: ConformanceRun, overrides: Partial<ConformanceConnectorOptions> = {}): ConformanceConnectorOptions {
  return {
    address: run.connectorAddress,
    bearer: run.bearer,
    environment: "simulation",
    mode: "simulated",
    limits: quickLimits,
    clock: createFakeClock(new Date("2026-12-01T09:00:00.000Z")),
    ...overrides,
  };
}

export async function setFault(baseUrl: string, run: ConformanceRun, mode: FaultMode): Promise<void> {
  const response = await fetch(`${baseUrl}/v1/mock-runs/${run.runId}/fault`, {
    method: "PUT",
    headers: { authorization: `Bearer ${run.bearer}`, "content-type": "application/json" },
    body: JSON.stringify({ mode }),
  });
  if (response.status !== 204) throw new Error(`The fault mode was refused: ${response.status}`);
}

export interface MockReply {
  status: number;
  body: unknown;
}

/** One call to the mock with a chosen credential, so a test can send a real-looking one. */
export async function getFromMock(run: ConformanceRun, path: string, bearer: string): Promise<MockReply> {
  const response = await fetch(`${run.runAddress}${path}`, { headers: { authorization: `Bearer ${bearer}` } });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : undefined };
}

export async function readStatusPage(target: TargetFacts, run: ConformanceRun): Promise<Record<string, unknown>> {
  const reply = await getFromMock(run, target.statusPath, run.bearer);
  if (reply.status !== 200) throw new Error(`The status page answered ${reply.status}`);
  return reply.body as Record<string, unknown>;
}

export interface ReceivedField {
  field: string;
  dataClass: string;
  approved: boolean;
}

export async function readReceivedFields(target: TargetFacts, run: ConformanceRun): Promise<ReceivedField[]> {
  const reply = await getFromMock(run, target.receivedFieldsPath, run.bearer);
  if (reply.status !== 200) throw new Error(`The received-fields list answered ${reply.status}`);
  return (reply.body as { fields: ReceivedField[] }).fields;
}

export interface RequestLogEntry {
  requestIdentifier: string;
  outcome: string;
}

/** The run's request log from the mock server's control status (SIM-MCK-06). */
export async function readRequestLog(baseUrl: string, run: ConformanceRun): Promise<RequestLogEntry[]> {
  const response = await fetch(`${baseUrl}/v1/mock-runs/${run.runId}/status`, {
    headers: { authorization: `Bearer ${run.bearer}` },
  });
  if (response.status !== 200) throw new Error(`The control status answered ${response.status}`);
  return (await response.json() as { requestLog: RequestLogEntry[] }).requestLog;
}

/**
 * The number of log entries, not counting the status reads this helper itself makes. Compare two counts taken
 * either side of a connector call, with no fault switch or reset between them, to see how many requests it made.
 */
export async function countLoggedRequests(baseUrl: string, run: ConformanceRun): Promise<number> {
  const log = await readRequestLog(baseUrl, run);
  return log.filter((entry) => entry.outcome !== "status").length;
}

/** Runs a call that must fail, and returns what it threw. */
export async function failureOf(call: Promise<unknown>): Promise<{ category?: string; retryAfterMilliseconds?: number }> {
  try {
    await call;
  } catch (thrown) {
    return thrown as { category?: string; retryAfterMilliseconds?: number };
  }
  throw new Error("The call was expected to fail and it did not");
}
