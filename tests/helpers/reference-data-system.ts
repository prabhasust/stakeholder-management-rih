// F-042 T023: what the tests of the reference-data routes share. A system is started with the database connector given the
// test-only approved list `["general"]` and location `Australia` (T-BLK-03: the system definition never passes them). The
// connector is made after the start, because it needs the database mock's address, and is handed to the backend through a
// delegate that reads it on every call. Synthetic data only.
import { randomUUID } from "node:crypto";
import { createReferenceDatabaseConnector, type ReferenceDatabaseDiagnostic } from "../../connectors/reference-database";
import type { ReferenceDatabasePort } from "../../connectors/reference-database/port";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import type { TargetRecord } from "../../connectors/shared/wider-backend";
import type { SecurityEvent } from "../../packages/security-domain/src/ports/records";
import type { ReferenceGatewayLogEntry } from "../../services/bff/src/reference-data/reference-data-gateway";
import { requesterId } from "./export-expectations";
import { sendRequest } from "./identity-mock-harness";
import { startSystem, type StartedSystem, type SystemOptions } from "./started-system";
import { TEST_CATALOGUE } from "./wider-backend-harness";

export const referenceBffContract = loadOpenApiContract("specs/042-data-warehouse-database-and/contracts/reference-data-bff.openapi.yaml");

export interface ReferenceRowOut { rowId: string; table: string; name: string; storyline: string; retired: boolean; projectId?: string; locality: string }
export interface ReferenceAnswerOut {
  status: "available" | "not_available" | "incomplete";
  requestId: string;
  rows?: ReferenceRowOut[];
  nextCursor?: string | null;
  reason?: { code: string; text: string };
}

/** What the backend's gateway and the connector reported while a test ran. Nothing in these holds a row value. */
export interface ReferenceCaptured {
  logs: ReferenceGatewayLogEntry[];
  diagnostics: ReferenceDatabaseDiagnostic[];
  events: SecurityEvent[];
}

export interface ReferenceSystem {
  system: StartedSystem;
  captured: ReferenceCaptured;
  stop(): Promise<void>;
}

/** A port that reads its connector on every call, so the backend can be started before the mock's address is known. */
function delegatingTo(connector: () => ReferenceDatabasePort): ReferenceDatabasePort {
  return {
    readReferencePage: (...args) => connector().readReferencePage(...args),
    runNamedQuery: (...args) => connector().runNamedQuery(...args),
    health: (...args) => connector().health(...args),
    capabilities: () => connector().capabilities(),
    readiness: () => connector().readiness(),
  };
}

/**
 * Starts the system with the reference-data route using a connector over the started database mock, given `catalogue` (default:
 * the test-only list). `options.slowDelayMilliseconds` is not needed: a test sets the mock's fault mode on the run.
 */
export async function startReferenceSystem(options: { catalogue?: TargetRecord; systemOptions?: SystemOptions } = {}): Promise<ReferenceSystem> {
  const captured: ReferenceCaptured = { logs: [], diagnostics: [], events: [] };
  let system: StartedSystem | undefined;
  let connector: ReferenceDatabasePort | undefined;
  system = await startSystem({
    write: () => undefined,
    ...options.systemOptions,
    backendExtras: {
      ...options.systemOptions?.backendExtras,
      referenceData: {
        database: delegatingTo(() => connector as ReferenceDatabasePort),
        tokenFor: (claims: { oid: string }) => { try { return system!.wider.database.tokenFor(claims.oid); } catch { return undefined; } },
        sendSecurityEvent: (event: SecurityEvent) => { captured.events.push(event); },
        log: (entry: ReferenceGatewayLogEntry) => { captured.logs.push(entry); },
      },
    },
  });
  const mock = system.wider.database;
  connector = createReferenceDatabaseConnector({
    variables: { CON25_MODE: "simulated", CON25_ADDRESS: mock.url },
    trustedCertificatePem: mock.certificatePem,
    mockRunCredential: mock.runCredential,
    catalogueRecordForTest: options.catalogue ?? TEST_CATALOGUE,
    onDiagnostic: (diagnostic) => captured.diagnostics.push(diagnostic),
  });
  return { system, captured, stop: () => system!.stop() };
}

export function referenceCalls(system: StartedSystem) {
  const call = (path: string, token: string | undefined, init: { method?: string; headers?: Record<string, string>; body?: string } = {}) =>
    sendRequest(system.certificate, `${system.addresses.backend}${path}`, {
      method: init.method,
      headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...init.headers },
      body: init.body,
    });
  return {
    call,
    page: (token: string | undefined, table: string, after?: string, requestId?: string) =>
      call(`/api/v1/reference-data/${table}${after === undefined ? "" : `?after=${after}`}`, token, { headers: requestId ? { "x-request-id": requestId } : {} }),
    query: (token: string | undefined, name: string, body: unknown) =>
      call(`/api/v1/reference-data/queries/${name}`, token, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
  };
}

/** Signs in as an answer-key requester (`net-G`, `retail-G`, …) and returns the hub bearer token. */
export const tokenOfRequester = (system: StartedSystem, requester: string): Promise<string> => system.tokenFor(requesterId(requester));

/** Follows `nextCursor` to the end as one person and returns every answer, in order. */
export async function readAllPages(system: StartedSystem, requester: string, table: "projects" | "sites"): Promise<ReferenceAnswerOut[]> {
  const token = await tokenOfRequester(system, requester);
  const { page } = referenceCalls(system);
  const answers: ReferenceAnswerOut[] = [];
  let after: string | undefined;
  do {
    const reply = await page(token, table, after, randomUUID());
    if (reply.status !== 200) throw new Error(`The reference read answered ${reply.status}.`);
    const answer = reply.json() as ReferenceAnswerOut;
    answers.push(answer);
    after = answer.status === "available" && typeof answer.nextCursor === "string" ? answer.nextCursor : undefined;
  } while (after);
  return answers;
}
