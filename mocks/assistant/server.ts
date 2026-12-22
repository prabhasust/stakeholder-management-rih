// The assistant mock: stands in for the Copilot Studio agent conversation interface CON-11 uses (SYS-009; FR-024 to
// FR-027; mocks/assistant/SPEC.md). Test code, never deployed (SIM-MCK-18). It serves only the routes of the one
// vendor contract file (VENDOR_CONTRACT_PATH, also read by the connector: SIM-CON-03), over TLS 1.2 or higher on
// loopback (127.0.0.1:3447 by default, DEC-F019-08; 3445 and 3446 are F-017's Outlook mocks), with the shared local certificate.
//
// One call goes: find the route -> run credential (AST-01) -> the user's token (AST-01, AST-11) -> the run's fault
// (AST-09) -> the body -> a planted answer -> a decline (AST-12) -> the answer for that user (AST-02 to AST-05) -> the field log (AST-07) and status log -> reply.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createServer, type Server } from "node:https";
import type { AddressInfo } from "node:net";
import type { AssistantQuestion } from "../../data/synthetic/assistant-question-set";
import type { CaptureProposalEntry } from "../../data/synthetic/ai-capture-seed";
import { loadBriefingContract, loadCaptureContract, loadVendorContract, VENDOR_CONTRACT_PATH } from "../../connectors/assistant/mapping";
import { createLocalCertificate } from "../../scripts/create-local-certificate";
import type { FaultMode } from "../shared/fault-modes";
import { callerRequestIdentifier, type MockRequestLogEntry } from "../shared/request-log";
import type { MockRunManager, MockRun } from "../shared/run-manager";
import { seedShiftMilliseconds } from "../shared/pack-anchor";
import { loadMockSeed, rebaseSeedDate, type MockSeed } from "../shared/seed-loader";
import { activityStream, answerActivities, declinedActivity, SIMULATED_CITATION_ORIGINS, writeRefusedActivity, type Activity, type CitationOrigins } from "./answers";
import { describeAssistantMock, type AssistantMockDescription } from "./description";
import { DEFAULT_RETRY_AFTER_SECONDS, DEFAULT_SLOW_DELAY_MILLISECONDS, replyForFault, vendorError, type MockReply } from "./faults";
import { captureActivities, findCaptureProposal, type CaptureRequestIdentity } from "./capture-proposals";
import { briefingActivity, briefingAliasOf, findBriefingEntry, linesAmongCandidates, type BriefingRequestIdentity, type BriefingSeedEntry } from "./briefing-lines";
import { activityFieldNames, briefingRequestOf, captureRequestOf, checkCaller, findQuestion, isDeclinedKind, isStartBody, partsFor, questionTextOf, receivedFields } from "./rules";
import type { AssistantIdentity } from "./tokens";

export { VENDOR_CONTRACT_PATH };

const SEED_NAME = "sys-009";
export const DEFAULT_ASSISTANT_MOCK_PORT = 3447;
/** The persona every assistant run is made for; the caller of a question is the token's user, never this persona. */
const RUN_PERSONA = "MOCK-TEST-PERSONA";
const DEFAULT_AGENT_SCHEMA_NAME = "srih_hubAssistant";
const API_VERSION = "2022-03-01-preview";
const MAX_BODY_BYTES = 64 * 1024;
const CONVERSATIONS_PATH = /^\/copilotstudio\/dataverse-backed\/authenticated\/bots\/([^/]+)\/conversations(?:\/([^/]+))?$/;
/** The longest a run's own status log grows; the oldest entries go first. */
const STATUS_LOG_LIMIT = 2000;

export interface AssistantMockOptions {
  manager: MockRunManager;
  /** Who signs the users' tokens, and so what the mock trusts (AST-01). */
  identity: AssistantIdentity;
  /** Where the seed is read from; a test gives a temporary copy. */
  seedsFolder?: string;
  slowDelayMilliseconds?: number;
  /** The `throttled` fault's Retry-After; a function is read on each call, so a test can change it (T030, T-FLT-02). */
  retryAfterSeconds?: number | (() => number);
  citationOrigins?: CitationOrigins;
  agentSchemaName?: string;
  /**
   * True when the Outlook mocks run beside this one from the same simulated now, and so have moved the seeded times of the
   * sources a capture request is about. The mock then moves a received time back before it looks the source up (AST-13a).
   * Off (the default) for a mock run alone, whose requests carry the seed's times as they are.
   */
  matchMovedSourceTimes?: boolean;
}

/** One line of the status view: who asked what, by id, and what came of it. Never a text (P-01, T-MCK-05). */
export interface AssistantStatusEntry {
  at: string;
  userId: string;
  requestId: string;
  operation: "startConversation" | "askInConversation";
  /** The seed question's id, or `unknown`. */
  questionId: string;
  outcome: string;
  faultMode: FaultMode;
}

export interface AssistantStatusView {
  runId: string;
  faultMode: FaultMode;
  requests: AssistantStatusEntry[];
}

/**
 * A test-only answer to one exact question text: one message with this text, citing these addresses in order. It
 * lets a source-check test (T023, T-SCK-01 to T-SCK-06) make the assistant cite a source the seed never would: a
 * record the asker may not open, a web page, a draft record. `beforeReply` runs after the mock has built its reply
 * and before it sends it, so a test can change the world between the reply and the hub's check (T-SCK-05, T-SCK-06).
 */
export interface PlantedAnswer {
  question: string;
  text: string;
  citationUrls: readonly string[];
  beforeReply?: () => void | Promise<void>;
}

/**
 * Test-only (F-020 T026 to T032): changes how the mock answers one known capture source, found by the case id of its seed
 * entry. `reply` replaces the scripted reply (so a test can send a value the seed never scripts: a title of 201 characters,
 * a summary of 4,001); `beforeReply` runs after the request is read and before the reply is sent (so a test can hold a
 * call, or close the item while the assistant is answering). A reset builds a new state, so an override goes with it.
 */
export interface CaptureOverride {
  caseId: string;
  reply?: Record<string, unknown>;
  beforeReply?: () => void | Promise<void>;
}

/**
 * Test-only (F-030 T015, T016): answers a briefing lines request for one subject with a chosen reply, whoever asks and
 * whatever was offered, so a test can make the assistant cite a record the hub never offered, add a property the contract does
 * not declare, or send a message beside the event. A reset builds a new state, so a plant goes with it.
 */
export interface PlantedBriefingLines {
  subjectId: string;
  /** The `srih.briefingLines` event's value, sent as it is (not filtered to the candidates). */
  value: Record<string, unknown>;
  extraActivities?: readonly Activity[];
  beforeReply?: () => void | Promise<void>;
}

export interface ListeningAssistantMock {
  url: string;
  certificatePem: string;
  close(): Promise<void>;
}

export interface AssistantMock {
  /** Makes a run from the seed; throws when the seed is not at the pack's version (AST-10). */
  createRun(simulationNow?: Date): { runId: string; runCredential: string };
  /** Returns the run to its seed state with empty logs (SIM-MCK-06). */
  resetRun(runId: string): boolean;
  listen(port: number): Promise<ListeningAssistantMock>;
  describe(): AssistantMockDescription;
  statusView(runId: string): AssistantStatusView;
  /** AST-07: every call's field names and classes, in F-002's request-log shape. */
  fieldLog(runId: string): MockRequestLogEntry[];
  seedSummary(runId: string): { packVersion: string; questionCount: number; captureProposalCount: number } | undefined;
  /** T for the run's day offsets. */
  simulationNow(runId: string): Date | undefined;
  /** A source's date, re-based to the run's T (SYN-TIM-01). */
  sourceDate(runId: string, itemId: string): string | undefined;
  /** Test-only: answers one exact question text with a planted message until the run is reset (PlantedAnswer). */
  plantAnswer(runId: string, planted: PlantedAnswer): void;
  /** Test-only: overrides the answer to one known capture source until the run is reset (CaptureOverride). */
  overrideCaptureReply(runId: string, override: CaptureOverride): void;
  /**
   * Test-only: the capture request values that fit the contract, in the order received, until the run is reset. The
   * field log never holds a value (AST-07); a test reads this to see what the hub sent (a cut body, no attachment).
   */
  receivedCaptureRequests(runId: string): unknown[];
  /** Test-only: answers one subject's briefing lines request with a planted reply until the run is reset (PlantedBriefingLines). */
  plantBriefingLines(runId: string, planted: PlantedBriefingLines): void;
  /** Test-only: the briefing lines request values that fit the contract, in the order received, until the run is reset. */
  receivedBriefingRequests(runId: string): unknown[];
}

/** The planted answer as one message activity citing each address in order. */
function plantedActivity(conversationId: string, planted: PlantedAnswer): Activity {
  return {
    id: `${conversationId}-planted`,
    type: "message",
    textFormat: "plain",
    text: planted.text,
    entities: planted.citationUrls.map((url, index) => ({ "@type": "Claim", position: index + 1, appearance: { url } })),
  };
}

/** A run's state: built from the seed when the run is made, and again on every reset. */
class AssistantRunState {
  public readonly questions: AssistantQuestion[];
  /** AST-13: one scripted reply for each known capture source. */
  public readonly captureProposals: CaptureProposalEntry[];
  public readonly packVersion: string;
  public readonly sourceDates = new Map<string, string>();
  /** Conversation id → the user who started it. One question per conversation; nothing else is kept. */
  public readonly conversations = new Map<string, string>();
  public readonly statusLog: AssistantStatusEntry[] = [];
  public readonly fieldLog: MockRequestLogEntry[] = [];
  /** Test-only planted answers, by exact question text (plantAnswer). A reset builds a new state, so they go too. */
  public readonly planted = new Map<string, PlantedAnswer>();
  /** Test-only overrides of a capture answer, by case id (overrideCaptureReply). */
  public readonly captureOverrides = new Map<string, CaptureOverride>();
  /** Test-only: the capture request values received (receivedCaptureRequests). */
  public readonly receivedCaptureValues: unknown[] = [];
  /** AST-14: the scripted briefing lines, one entry for each subject, user, time frame and set of roles. */
  public readonly briefingLines: BriefingSeedEntry[];
  /** Test-only planted briefing replies, by subject id (plantBriefingLines). */
  public readonly plantedBriefing = new Map<string, PlantedBriefingLines>();
  /** Test-only: the briefing request values received (receivedBriefingRequests). */
  public readonly receivedBriefingValues: unknown[] = [];

  public constructor(seed: MockSeed, public readonly simulationNow: Date) {
    this.questions = (seed.questionSet ?? []) as AssistantQuestion[];
    this.captureProposals = (seed.captureProposals ?? []) as CaptureProposalEntry[];
    this.briefingLines = (seed.briefingLines ?? []) as BriefingSeedEntry[];
    this.packVersion = seed.packVersion ?? "";
    // Dates are re-based at start: each source is dated T plus its day offset.
    for (const source of this.questions.flatMap((question) => question.answerParts.flatMap((part) => part.sources))) {
      this.sourceDates.set(source.itemId, rebaseSeedDate(source.dateOffset, simulationNow));
    }
  }

  public addStatus(entry: AssistantStatusEntry): void {
    this.statusLog.push(entry);
    if (this.statusLog.length > STATUS_LOG_LIMIT) this.statusLog.splice(0, this.statusLog.length - STATUS_LOG_LIMIT);
  }
}

interface Route {
  operation: "startConversation" | "askInConversation";
  conversationId?: string;
}

function findRoute(method: string, pathname: string, agentSchemaName: string): Route | "not_found" {
  const match = CONVERSATIONS_PATH.exec(pathname);
  if (method !== "POST" || !match || decodeURIComponent(match[1]) !== agentSchemaName) return "not_found";
  return match[2] === undefined ? { operation: "startConversation" } : { operation: "askInConversation", conversationId: decodeURIComponent(match[2]) };
}

function sendReply(response: ServerResponse, reply: MockReply): void {
  response.statusCode = reply.status;
  for (const [name, value] of Object.entries(reply.headers ?? {})) response.setHeader(name, value);
  response.setHeader("content-type", reply.contentType);
  response.end(reply.body);
}

function readBody(request: IncomingMessage): Promise<string | undefined> {
  return new Promise((resolve) => {
    let received = 0;
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => {
      received += chunk.length;
      if (received > MAX_BODY_BYTES) {
        resolve(undefined);
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    request.on("error", () => resolve(undefined));
  });
}

function parseJson(text: string | undefined): unknown {
  if (text === undefined || text === "") return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

const sleep = (milliseconds: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, milliseconds));
const headerOf = (request: IncomingMessage, name: string): string | undefined => {
  const value = request.headers[name];
  return Array.isArray(value) ? value[0] : value;
};

export function createAssistantMock(options: AssistantMockOptions): AssistantMock {
  const { manager, identity } = options;
  const slowDelay = options.slowDelayMilliseconds ?? DEFAULT_SLOW_DELAY_MILLISECONDS;
  const retryAfterSetting = options.retryAfterSeconds ?? DEFAULT_RETRY_AFTER_SECONDS;
  const retryAfterNow = (): number => (typeof retryAfterSetting === "function" ? retryAfterSetting() : retryAfterSetting);
  const origins = options.citationOrigins ?? SIMULATED_CITATION_ORIGINS;
  const agentSchemaName = options.agentSchemaName ?? DEFAULT_AGENT_SCHEMA_NAME;
  // The classes of every field a call may carry, from the two contract files (AST-07): the vendor's and the capture event's.
  const captureContract = loadCaptureContract();
  const briefingContract = loadBriefingContract();
  const fieldClasses = { ...loadVendorContract(VENDOR_CONTRACT_PATH).outgoingDataClasses, ...captureContract.requestClasses, ...briefingContract.requestClasses };
  manager.registerStateFactory(SEED_NAME, (seed, simulationNow) => new AssistantRunState(seed, simulationNow));
  const runIds = new Set<string>();

  const stateOf = (runId: string): AssistantRunState | undefined => manager.getBackendState<AssistantRunState>(runId);

  /**
   * AST-01: the run whose credential the caller sent; none for a missing or unknown credential. A run of this mock's
   * seed that the scenario engine made through mock control counts too, so its `fault.set` reaches the calls made
   * with its credential (T-MCK-06).
   */
  function runFor(credential: string | undefined): MockRun | undefined {
    if (!credential) return undefined;
    const runId = manager.runIds().find((candidate) => manager.getRun(candidate)?.seedName === SEED_NAME && manager.isCredentialAccepted(candidate, credential));
    return runId ? manager.getRun(runId) : undefined;
  }

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url ?? "/", "https://127.0.0.1");
    if (request.method === "GET" && url.pathname === "/_srih/description") {
      return sendReply(response, { status: 200, contentType: "application/json", body: JSON.stringify(describeAssistantMock()) });
    }
    const run = runFor(headerOf(request, "x-srih-mock-run"));
    if (request.method === "GET" && url.pathname === "/_srih/health") {
      // Ready when a run is loaded; a run that is down says so, as the real service would be unreachable.
      const down = run?.faultMode === "down";
      return sendReply(response, { status: down ? 503 : 200, contentType: "application/json", body: JSON.stringify({ status: down ? "unavailable" : "ok" }) });
    }
    const route = findRoute(request.method ?? "", url.pathname, agentSchemaName);
    if (route === "not_found") return sendReply(response, vendorError(404, "NotFound", "There is no such address."));

    // 1. The run credential and the user's token (AST-01, AST-11).
    const state = run ? stateOf(run.runId) : undefined;
    if (!run || !state) return sendReply(response, vendorError(401, "Unauthorized", "The run credential is missing or was not issued by this mock."));
    const requestId = callerRequestIdentifier(request.headers);
    const caller = checkCaller(headerOf(request, "authorization"), identity.trust());
    const log = (outcome: string, userId: string, questionId = "unknown", fieldNames: string[] = []): void => {
      const fields = receivedFields(fieldNames, fieldClasses);
      state.addStatus({ at: run.time.now().toISOString(), userId, requestId, operation: route.operation, questionId, outcome, faultMode: run.faultMode });
      const entry = { requestIdentifier: requestId, ...fields, outcome: `${route.operation}:${outcome}`, origin: "hub" as const };
      state.fieldLog.push({ ...entry, runId: run.runId });
      manager.recordRequest(run.runId, entry);
    };
    if (caller.kind === "refused") {
      log(String(caller.status), "unknown");
      return sendReply(response, vendorError(caller.status, caller.code, "The caller may not use this agent."));
    }

    // 2. The run's fault (AST-09): down, throttled and bad_data answer at once; slow waits first.
    const faultReply = replyForFault(run.faultMode, retryAfterNow());
    if (faultReply) {
      log(String(faultReply.status), caller.userId);
      if (route.operation === "startConversation" && faultReply.status === 200) faultReply.headers = { "x-ms-conversationid": randomUUID() };
      return sendReply(response, faultReply);
    }
    // 3. The query and the body, as the contract allows them. The body is read before a `slow` wait, as a real
    // service receives the request and then is slow: a call the caller has stopped waiting for is still logged.
    const body = parseJson(await readBody(request));
    if (run.faultMode === "slow") await sleep(slowDelay);
    const fieldNames = ["agentSchemaName", "api-version", "x-ms-client-request-id", "x-srih-mock-run"];
    if (url.searchParams.get("api-version") !== API_VERSION) {
      log("400", caller.userId, "unknown", fieldNames);
      return sendReply(response, vendorError(400, "BadRequest", "The api-version is not one this interface serves."));
    }
    if (route.operation === "startConversation") return startConversation(response, state, caller.userId, body, fieldNames, log);
    return askInConversation(response, state, run, caller.userId, route.conversationId ?? "", body, fieldNames, log);
  }

  type Log = (outcome: string, userId: string, questionId?: string, fieldNames?: string[]) => void;

  function startConversation(response: ServerResponse, state: AssistantRunState, userId: string, body: unknown, fieldNames: string[], log: Log): void {
    const names = [...fieldNames, ...(body !== undefined && Object.keys(body as object).length > 0 ? ["emitStartConversationEvent"] : [])];
    if (body !== undefined && !isStartBody(body)) {
      log("400", userId, "unknown", names);
      return sendReply(response, vendorError(400, "BadRequest", "The request body does not fit the interface."));
    }
    const conversationId = randomUUID();
    state.conversations.set(conversationId, userId);
    log("started", userId, "unknown", names);
    sendReply(response, { status: 200, headers: { "x-ms-conversationid": conversationId }, contentType: "text/event-stream", body: activityStream([]) });
  }

  async function askInConversation(response: ServerResponse, state: AssistantRunState, run: MockRun, userId: string, conversationId: string, body: unknown, fieldNames: string[], log: Log): Promise<void> {
    const activity = (body as { activity?: Record<string, unknown> } | undefined)?.activity;
    const names = [...fieldNames, "conversationId", ...activityFieldNames(activity)];
    // A conversation is the user's own, and lasts one question.
    if (state.conversations.get(conversationId) !== userId) {
      log("404", userId, "unknown", names);
      return sendReply(response, vendorError(404, "NotFound", "There is no such conversation."));
    }
    const captureRequest = captureRequestOf(body);
    if (captureRequest) return answerCaptureRequest(response, state, run, userId, conversationId, captureRequest.value, names, log);
    const briefingRequest = briefingRequestOf(body);
    if (briefingRequest) return answerBriefingRequest(response, state, run, userId, conversationId, briefingRequest.value, names, log);
    const questionText = questionTextOf(body);
    if (questionText === undefined) {
      log("400", userId, "unknown", names);
      return sendReply(response, vendorError(400, "BadRequest", "The request body does not fit the interface."));
    }
    state.conversations.delete(conversationId);
    const planted = state.planted.get(questionText);
    if (planted) {
      log("planted", userId, "planted", names);
      await planted.beforeReply?.();
      return sendReply(response, { status: 200, contentType: "text/event-stream", body: activityStream([plantedActivity(conversationId, planted)]) });
    }
    const question = findQuestion(state.questions, questionText);
    let activities: Activity[] = [];
    let outcome = "no_sources_found";
    if (question?.questionKind === "write-attempt") {
      activities = [writeRefusedActivity(conversationId)];
      outcome = "write_refused";
    } else if (question && isDeclinedKind(question)) {
      // AST-12: after the fault and a planted answer, before any part is chosen; no delay is added.
      activities = [declinedActivity(conversationId)];
      outcome = "declined";
    } else if (question) {
      activities = answerActivities(conversationId, partsFor(question, userId), origins);
      if (activities.length > 0) outcome = "answered";
    }
    // `duplicate` sends every activity twice (AST-09).
    if (run.faultMode === "duplicate") activities = activities.flatMap((one) => [one, one]);
    log(outcome, userId, question?.questionId ?? "unknown", names);
    sendReply(response, { status: 200, contentType: "text/event-stream", body: activityStream(activities) });
  }

  /**
   * AST-13: a capture proposal request. The value must fit the contract (a note, a missing body or an extra property is
   * a 400); then the known source gets its scripted reply, and any other a stream with no proposal event. The same
   * conversation rules apply as for a question: it is the user's own and lasts one request.
   */
  async function answerCaptureRequest(response: ServerResponse, state: AssistantRunState, run: MockRun, userId: string, conversationId: string, value: unknown, names: string[], log: Log): Promise<void> {
    if (captureContract.validateRequest(value).length > 0) {
      log("400", userId, "unknown", names);
      return sendReply(response, vendorError(400, "BadRequest", "The request body does not fit the interface."));
    }
    state.conversations.delete(conversationId);
    state.receivedCaptureValues.push(value);
    const request = value as CaptureRequestIdentity & { requestedFields: string[] };
    const shift = options.matchMovedSourceTimes ? seedShiftMilliseconds(state.simulationNow) : 0;
    const found = findCaptureProposal(state.captureProposals, request, shift);    const override = found ? state.captureOverrides.get(found.caseId) : undefined;
    await override?.beforeReply?.();
    const entry = found && override?.reply ? { ...found, reply: override.reply } : found;
    let activities = entry ? captureActivities(conversationId, entry, request.requestedFields) : [];
    // `duplicate` sends every activity twice (AST-09).
    if (run.faultMode === "duplicate") activities = activities.flatMap((one) => [one, one]);
    log(entry ? "proposal" : "no_proposal", userId, entry?.caseId ?? "unknown", names);
    sendReply(response, { status: 200, contentType: "text/event-stream", body: activityStream(activities) });
  }

  /**
   * AST-14: a briefing lines request. The value must fit the contract (a name, a title, an extra property, an empty candidate
   * list is a 400). Order after the fault: a planted reply, then the seed entry for the token's user; `duplicate` last. The
   * request is the user's own conversation and lasts one request, as for a capture request.
   */
  async function answerBriefingRequest(response: ServerResponse, state: AssistantRunState, run: MockRun, userId: string, conversationId: string, value: unknown, names: string[], log: Log): Promise<void> {
    if (briefingContract.validateRequest(value).length > 0) {
      log("400", userId, "unknown", names);
      return sendReply(response, vendorError(400, "BadRequest", "The request body does not fit the interface."));
    }
    state.conversations.delete(conversationId);
    state.receivedBriefingValues.push(value);
    const request = value as BriefingRequestIdentity;
    const planted = state.plantedBriefing.get(request.subjectId);
    let activities: Activity[];
    let outcome: string;
    if (planted) {
      await planted.beforeReply?.();
      activities = [briefingActivity(conversationId, planted.value), ...(planted.extraActivities ?? [])];
      outcome = "planted";
    } else {
      const entry = findBriefingEntry(state.briefingLines, request, briefingAliasOf(userId));
      activities = entry ? [briefingActivity(conversationId, { lines: linesAmongCandidates(entry, request) })] : [];
      outcome = entry ? "briefing_lines" : "no_lines";
    }
    // `duplicate` sends every activity twice (AST-09).
    if (run.faultMode === "duplicate") activities = activities.flatMap((one) => [one, one]);
    log(outcome, userId, "unknown", names);
    sendReply(response, { status: 200, contentType: "text/event-stream", body: activityStream(activities) });
  }

  return {
    createRun(simulationNow = new Date()) {
      // The seed is checked against the pack version first, so a stale seed stops the run (AST-10, SYN-SEED-04).
      loadMockSeed(SEED_NAME, { seedsFolder: options.seedsFolder });
      const run = manager.create(RUN_PERSONA, SEED_NAME, simulationNow);      runIds.add(run.runId);
      return { runId: run.runId, runCredential: run.credential.credential };
    },
    resetRun(runId) {
      const run = manager.getRun(runId);
      return run && runIds.has(runId) ? manager.reset(runId, run.personaId) : false;
    },
    async listen(port) {
      // The shared local certificate (DEC-F019-08): made under .local/ if missing, never committed.
      const files = createLocalCertificate();
      const certificatePem = readFileSync(files.certificatePath, "utf8");
      const server: Server = createServer({ key: readFileSync(files.keyPath), cert: certificatePem, minVersion: "TLSv1.2" }, (request, response) => {
        void handle(request, response).catch(() => {
          if (!response.headersSent) sendReply(response, vendorError(500, "InternalError", "The assistant mock failed."));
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
    describe: describeAssistantMock,
    statusView(runId) {
      const run = manager.getRun(runId);
      return { runId, faultMode: run?.faultMode ?? "none", requests: (stateOf(runId)?.statusLog ?? []).map((entry) => ({ ...entry })) };
    },
    fieldLog: (runId) => (stateOf(runId)?.fieldLog ?? []).map((entry) => ({ ...entry, fieldNames: [...entry.fieldNames], dataClasses: [...entry.dataClasses] })),
    seedSummary(runId) {
      const state = stateOf(runId);
      return state ? { packVersion: state.packVersion, questionCount: state.questions.length, captureProposalCount: state.captureProposals.length } : undefined;
    },
    simulationNow: (runId) => stateOf(runId)?.simulationNow,
    sourceDate: (runId, itemId) => stateOf(runId)?.sourceDates.get(itemId),
    plantAnswer(runId, planted) {
      const state = stateOf(runId);
      if (!state) throw new Error(`The assistant mock has no run ${runId}.`);
      state.planted.set(planted.question, planted);
    },
    overrideCaptureReply(runId, override) {
      const state = stateOf(runId);
      if (!state) throw new Error(`The assistant mock has no run ${runId}.`);
      state.captureOverrides.set(override.caseId, override);
    },
    receivedCaptureRequests: (runId) => [...(stateOf(runId)?.receivedCaptureValues ?? [])],
    plantBriefingLines(runId, planted) {
      const state = stateOf(runId);
      if (!state) throw new Error(`The assistant mock has no run ${runId}.`);
      state.plantedBriefing.set(planted.subjectId, planted);
    },
    receivedBriefingRequests: (runId) => [...(stateOf(runId)?.receivedBriefingValues ?? [])],
  };
}
