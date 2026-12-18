// F-045 T018 (FR-001, FR-016, FR-017, FR-018; DEC-F045-16): the harness every policy watch test starts from.
// It starts the records mock (with the watch persona), the feeds mock and the portal mock on free ports from the pack seeds, keeps
// one clock a test sets (the sources' runs follow it), gives the claims of each seeded user, reads the answer key, counts the cases
// a test ran, and checks each reply against the F-045 contract. Test-only: the answer key is read here and never by a mock.
// ASSUMPTION: "a signed-in token" is the verified claims of the user (`oid`, `groups`), as the F-022 door tests do; the identity
// mock needs an identity seed review record that a person writes, so it is not started here.
// Later stories extend this file: `doors` (T020 onward) is the in-process caller of the seven operations.
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createServiceCallContext } from "../../connectors/record-store/port";
import { createPolicyWatchCallContext, type PolicyWatchCallContext } from "../../connectors/record-store/policy-watch-store";
import { adminRouteOf, serveAdminDoor } from "../../services/bff/src/admin/admin-routes";
import { createAccessLog } from "../../services/bff/src/access/access-log";
import { createAccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import { createIdempotentReplies } from "../../services/bff/src/api/idempotent-replies";
import { createCursorKey } from "../../services/bff/src/api/record-cursor";
import type { RegisterDoorOutcome } from "../../services/bff/src/api/register-door-call";
import { createAccessDiagnostics } from "../../services/bff/src/logging/access-diagnostics";
import { createRecordsGateway, type RecordsGateway } from "../../services/bff/src/records/records-gateway";
import { policyWatchRouteOf, servePolicyWatchDoor, type PolicyWatchDoorOutcome, type PolicyWatchDoorServices } from "../../services/bff/src/policy-watch/routes";
import { createRequestContext } from "../../connectors/shared/request-context";
import { seededUsers } from "../../data/synthetic/seeded-users";
import type { VerifiedClaims } from "../../services/bff/src/auth/token-verifier";
import { startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";
import { requestLogOf } from "../support/records-connector-harness";
import type { ConsultationPortalPort } from "../../connectors/public-sources/port";
import { FEEDS_SERVICE_PERSONA_ID, PORTAL_SERVICE_PERSONA_ID, SIMULATION_NOW, startPublicSources, type PublicSourcesHarness, type Reply, type SourceRun } from "./public-sources-harness";
import { connectPortal, PORTAL_SOURCE_ID } from "./public-sources-connectors";
import { validatePolicyWatchReply, type PolicyWatchOperationId } from "./policy-watch-contract";

// Where the generator writes every answer key of the real pack (generate-pack.ts `answerKeyPath`). The task text names a `generated/`
// folder, which the generator never writes answer keys to (recorded in implementation-notes.md).
export const ANSWER_KEY_PATH = "data/synthetic/answer-key/policy-watch-answer-key.json";

/** One entry of the answer key; the shape is `policy-watch-answer-key.schema.json`, read by each test for the part it checks. */
export interface PolicyWatchAnswerKey {
  marker: string;
  packVersion: string;
  entries: Array<{ caseId: string; [property: string]: unknown }>;
}

/** Counts the cases a test ran, so a test that ran none fails instead of passing by doing nothing. */
export interface CaseCounter {
  count: number;
  ran(): void;
  requireSome(): void;
}

/** What one in-process door call gave back, as the server would send it. */
export interface DoorReply {
  status: number;
  /** The reply body of a 200 or 201; for a refusal, the problem kind and its fields (never a sent value). */
  body: unknown;
  /** What is wrong with a 2xx body by the F-045 contract; empty when it fits (a refusal body is not checked here). */
  contractProblems: string[];
  /** The raw outcome of the door, for a test that reads a problem's fields. */
  outcome: PolicyWatchDoorOutcome;
  /** The request id the door ran under: every store request it made carries it (T058 counts them in the records mock's log). */
  requestId: string;
}

export interface DoorCallOptions {
  query?: Record<string, string>;
  body?: unknown;
  headers?: { idempotencyKey?: string; ifMatch?: string };
}

/** The status each refusal kind is sent with (services/bff/src/api/problem.ts). */
const STATUS_OF_PROBLEM: Record<string, number> = {
  bad_request: 400, not_allowed: 403, not_found: 404, refused: 409, conflict: 409, throttled: 429, unavailable: 503, log_unavailable: 503,
};

const OPERATION_OF_ROUTE: Record<string, PolicyWatchOperationId> = {
  listWatchItems: "listWatchItems", getWatchItem: "getWatchItem", decideSuggestion: "decideSuggestion", linkWatchItem: "linkWatchItem",
  removeWatchLink: "removeWatchLink", recordReceipt: "recordReceipt", listLinkedWatchItems: "listLinkedWatchItems",
};

export interface PolicyWatchHarness {
  /** The in-process caller of the seven operations, as a seeded user, over the records mock (T041 onward). */
  callDoor(hubUserId: string, method: string, path: string, options?: DoorCallOptions): Promise<DoorReply>;
  /**
   * The in-process caller of F-034's settings doors, as a seeded user, over the same records mock (T084: the administrator's list of approved
   * sources). A started system needs a person's identity review record (GEN-035), so the settings door is run here instead.
   */
  callAdminDoor(hubUserId: string, method: string, path: string, options?: DoorCallOptions): Promise<{ status: number; body: unknown; requestId: string }>;
  /** The payload-free diagnostic lines the doors wrote (a failed receipt check), oldest first. */
  diagnosticLines: string[];
  /** Takes the access log down (every write fails) or brings it back, so a test can show a change the log cannot record is not made. */
  setAccessLogDown(down: boolean): void;
  /** How many requests the records mock logged for one door call's request id (the store requests of that call). */
  storeRequestsOf(requestId: string): number;
  records: RegisterStoreHarness;
  sources: PublicSourcesHarness;
  feedsRun: SourceRun;
  portalRun: SourceRun;
  /** The portal runs of the engine runs of a showcase (empty in the started system). */
  engineRuns: SourceRun[];
  /** The CON-16 ports the doors read receipts with, the started system's first. */
  receiptPorts(): readonly ConsultationPortalPort[];
  /** The clock a test sets; both source runs follow it. */
  now(): Date;
  setNow(time: Date): void;
  /** The verified claims of a seeded hub user, as the token check would give them. */
  claimsOf(hubUserId: string): VerifiedClaims;
  /** The policy watch read's own call context on the records mock. */
  policyWatchContext(): PolicyWatchCallContext;
  /** One call to a source mock, as its service persona, checked against that mock's contract. */
  callSource(source: "feeds" | "portal", method: string, path: string, body?: unknown): Promise<Reply>;
  /** What is wrong with a reply, by the F-045 contract; empty when it fits. */
  contractProblems(operationId: PolicyWatchOperationId, status: number, body: unknown): string[];
  answerKey(): PolicyWatchAnswerKey;
  caseCounter(): CaseCounter;
  close(): Promise<void>;
}

function harnessClaims(hubUserId: string): VerifiedClaims {
  const user = seededUsers().find((candidate) => candidate.hubUserId === hubUserId);
  if (user === undefined) throw new Error(`No seeded user ${hubUserId}.`);
  return { oid: user.hubUserId, groups: user.groupIds } as VerifiedClaims;
}

export interface PolicyWatchHarnessOptions {
  /** Wraps the records gateway the doors call the store through, so a test can plant a rival write or make one call fail (T055). */
  wrapGateway?: (gateway: RecordsGateway) => RecordsGateway;
  /** Portal runs made by an engine run, as a showcase has (T072, ADR-F045-04): each gets its own CON-16 port, tried after the started system's. */
  engineRunsAtPortal?: number;
  /** Wraps each CON-16 port the doors read receipts with (to count tries or plant a failure). */
  wrapPortal?: (port: ConsultationPortalPort) => ConsultationPortalPort;
}

export async function startPolicyWatchHarness(options: PolicyWatchHarnessOptions = {}): Promise<PolicyWatchHarness> {
  const records = await startRegisterStoreHarness();
  const sources = await startPublicSources();
  const feedsRun = sources.newRun("feeds");
  const portalRun = sources.newRun("portal");
  let current = SIMULATION_NOW;
  const engineRuns = Array.from({ length: options.engineRunsAtPortal ?? 0 }, () => sources.newRun("portal"));
  // One CON-16 port per portal run, the started system's first: this is what `FeedsRunSelector.portalCredentials` gives the doors.
  const portalPorts: ConsultationPortalPort[] = [];
  for (const run of [portalRun, ...engineRuns]) {
    const { port } = await connectPortal(sources, run, { now: () => current });
    portalPorts.push(options.wrapPortal ? options.wrapPortal(port) : port);
  }

  const watchToken = (records.running.run as unknown as { policyWatchToken: string }).policyWatchToken;
  const personaOf = (source: "feeds" | "portal") => (source === "feeds" ? FEEDS_SERVICE_PERSONA_ID : PORTAL_SERVICE_PERSONA_ID);

  // The doors run over the same records mock as the job, as the signed-in user's own mock token (the fake token check of F-006's route tests).
  const run = records.running.run;
  const serviceContext = (requestId: string = randomUUID()) => createServiceCallContext("BFF-SERVICE-IDENTITY", run.serviceToken, { requestIdentifier: requestId });
  // A test can take the access log down (T019: a change the log cannot record is not made, 503 log_unavailable).
  let logDown = false;
  const diagnosticLines: string[] = [];
  const realLog = createAccessLog({ store: records.connector, serviceContext, newId: randomUUID });
  const accessLog: typeof realLog = { ...realLog, write: (entry) => (logDown ? Promise.resolve({ written: false as const, parts: [] }) : realLog.write(entry)) };
  const services: PolicyWatchDoorServices = {
    access: {
      gateway: (options.wrapGateway ?? ((gateway) => gateway))(createRecordsGateway(records.connector)),
      storeTokenFor: (claims) => run.tokens[claims.oid],
      accessLog,
      sendEvents: async () => undefined,
      countRecords: (table, cell) => records.connector.countRecords(serviceContext(), table, cell),
      impactUsers: null,
    },
    cursorKey: createCursorKey(),
    settingsReader: createAccessSettingsReader(),
    diagnostics: createAccessDiagnostics(() => undefined),
    now: () => current,
    receiptPortal: { ports: () => portalPorts, context: { sourceId: PORTAL_SOURCE_ID } },
    writeDiagnosticLine: (line) => { diagnosticLines.push(line); },
    // The kept replies of the write doors, and the groups of a named hub user (who decided a suggestion), as the started server holds them.
    replies: { kept: createIdempotentReplies<RegisterDoorOutcome>(), inFlight: new Map() },
    groupsOfNamedUser: (hubUserId) => seededUsers().find((user) => user.hubUserId === hubUserId)?.groupIds,
  };

  return {
    async callDoor(hubUserId, method, path, options = {}) {
      const route = policyWatchRouteOf(method, `/api/v1/policy-watch${path}`);
      if (route === undefined) throw new Error(`${method} ${path} is not a watch operation.`);
      const claims = harnessClaims(hubUserId);
      const requestId = randomUUID();
      const outcome = await servePolicyWatchDoor(services, {
        claims, requestId, route, query: new URLSearchParams(options.query ?? {}), body: options.body, headers: options.headers,
      });
      if (outcome.kind === "ok") {
        const status = outcome.status ?? 200;
        return { status, body: outcome.body, outcome, requestId, contractProblems: validatePolicyWatchReply(OPERATION_OF_ROUTE[route.operation], status, outcome.body) };
      }
      if (outcome.kind === "problem") return { status: STATUS_OF_PROBLEM[outcome.problem.kind] ?? 500, body: outcome.problem, outcome, requestId, contractProblems: [] };
      return { status: 501, body: undefined, outcome, requestId, contractProblems: [] };
    },
    async callAdminDoor(hubUserId, method, path, options = {}) {
      const route = adminRouteOf(method, `/api/v1${path}`);
      if (route === undefined) throw new Error(`${method} ${path} is not an administration operation.`);
      const requestId = randomUUID();
      const outcome = await serveAdminDoor(services, {
        claims: harnessClaims(hubUserId), requestId, route, query: new URLSearchParams(options.query ?? {}), body: options.body, headers: options.headers,
      });
      if (outcome.kind === "ok") return { status: outcome.status ?? 200, body: outcome.body, requestId };
      if (outcome.kind === "problem") return { status: STATUS_OF_PROBLEM[outcome.problem.kind] ?? 500, body: outcome.problem, requestId };
      return { status: 501, body: undefined, requestId };
    },
    setAccessLogDown(down) { logDown = down; },
    diagnosticLines,
    storeRequestsOf: (requestId) => requestLogOf(records).filter((entry) => entry.requestIdentifier === requestId).length,
    records, sources, feedsRun, portalRun, engineRuns, receiptPorts: () => portalPorts,
    now: () => current,
    setNow(time) {
      if (time.getTime() < current.getTime()) throw new Error("The harness clock does not move backwards.");
      current = time;
      sources.setNow(feedsRun, time);
      sources.setNow(portalRun, time);
      for (const run of engineRuns) sources.setNow(run, time);
    },
    claimsOf: harnessClaims,
    policyWatchContext: () => createPolicyWatchCallContext("policy-watch-read", watchToken, createRequestContext()),
    callSource(source, method, path, body) {
      const run = source === "feeds" ? feedsRun : portalRun;
      return sources.call(run, method, path, run.token(personaOf(source)), { body });
    },
    contractProblems: validatePolicyWatchReply,
    answerKey() {
      if (!existsSync(ANSWER_KEY_PATH)) throw new Error(`The answer key ${ANSWER_KEY_PATH} does not exist yet; T031 writes it.`);
      return JSON.parse(readFileSync(ANSWER_KEY_PATH, "utf8")) as PolicyWatchAnswerKey;
    },
    caseCounter() {
      const counter: CaseCounter = {
        count: 0,
        ran() { counter.count += 1; },
        requireSome() { if (counter.count === 0) throw new Error("The test ran no cases, so it proves nothing."); },
      };
      return counter;
    },
    close: async () => { await sources.close(); await records.close(); },
  };
}
