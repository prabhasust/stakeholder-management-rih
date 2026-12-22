// The Teams mock (F-032, SYS-003): stands in for the one Microsoft Graph operation CON-04 uses, `sendActivityNotification`
// (FR-030, FR-031). Test code, never deployed to a client (SIM-MCK-18). It lives apart from `connectors/teams/` on purpose.
// It answers only the one address of contracts/teams-activity-graph.openapi.yaml, over TLS 1.2 or higher on loopback
// (127.0.0.1:3458 by default), to mock tokens it issued for a live run. What it applies and leaves out: description.ts and
// S/mock-specifications/teams-mock.md.
//
// One call goes: find the route -> check the token and its kind (TM-01) -> the request limit (TM-04) -> the run's fault ->
// the recipient (TM-03) -> the body against the contract -> hold the message under its recipient (TM-02) -> the log -> the reply.
import { readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { bearerToken, listenOnLoopback, requestIdOf, type ListeningOutlookMock } from "../outlook-mail/server";
import { issueMockCredential } from "../shared/persona";
import type { MockRun, MockRunManager } from "../shared/run-manager";
import { assertSeedPackVersion, loadMockSeed, type MockSeed } from "../shared/seed-loader";
import { isServiceKind, standingOf } from "./access-rules";
import { describeTeamsMock, type TeamsMockDescription } from "./description";
import { takeInMeeting } from "./engine-intake";
import {
  DEFAULT_RETRY_AFTER_SECONDS, DEFAULT_SLOW_DELAY_MILLISECONDS, graphError, notFound, replyForFault, sendReply, sleep, type MockReply,
} from "./faults";
import { TeamsStore, type ActivityNotificationBody, type HeldMeeting, type HeldMessage } from "./notification-store";
import { DEFAULT_REQUEST_LIMIT, RequestLimiter, type RequestLimit } from "./self-throttle";

const SEED_NAME = "sys-003";
const SYSTEM_ID = "SYS-003";
/** F-032's records, held beside the base's `sys-003.json` (data/synthetic/teams-items.ts says why). */
const NOTIFICATIONS_PATH = "data/synthetic/generated/teams-notifications.json";

/**
 * What a run holds: the base seed's records, then F-032's. The base seed's two generic fixtures are left out, because F-032's
 * own two fixtures have the same ids and feed the fault modes (duplicate, malformed). A file of another pack version stops the run.
 */
function withNotifications(base: MockSeed): MockSeed {
  const own = JSON.parse(readFileSync(NOTIFICATIONS_PATH, "utf8")) as MockSeed;
  if (own.marker !== "SIMULATED DATA" || !Array.isArray(own.records)) throw new Error("The Teams notification records are invalid");
  assertSeedPackVersion(SEED_NAME, own.packVersion);
  const baseRecords = (base.records ?? []).filter((record) => !String((record as { itemId?: unknown }).itemId).startsWith("FAULT-"));
  return { ...base, records: [...baseRecords, ...own.records] };
}
const CONTRACT_PATH = "specs/032-notifications/contracts/teams-activity-graph.openapi.yaml";
/** 3458, not 3455: F-042's warehouse mock took 3455 first, and the start command fails if two parts share a port (CR-F032-10). */
export const DEFAULT_TEAMS_MOCK_PORT = 3458;
/** The fixed persona a Teams mock run is made for: the hub's notification service identity, as far as the mock can tell. */
export const TEAMS_RUN_PERSONA = "MOCK-TEST-PERSONA";
/** A body larger than this is not read: no notification the contract allows comes near it. */
const MAX_BODY_BYTES = 16 * 1024;
const SEND_PATH = /^\/v1\.0\/users\/([^/]+)\/teamwork\/sendActivityNotification$/;

export interface TeamsMockOptions {
  manager: MockRunManager;
  /** Where the seed is read from; a test gives a temporary copy. */
  seedsFolder?: string;
  slowDelayMilliseconds?: number;
  retryAfterSeconds?: number;
  /** TM-04, the mock's own request limit; a test gives a smaller one. Defaults to 30 requests per 1,000 ms, Retry-After 1. */
  requestLimit?: RequestLimit;
}

export interface TeamsRun {
  runId: string;
  /** The one service token of the run (TM-01). */
  token: string;
}

/** A type alias, not an interface, so a test may read an entry as a plain record of fields. */
export type TeamsRequestLogEntry = {
  requestId: string;
  operation: "sendActivityNotification";
  method: string;
  path: string;
  /** The user the request was addressed to; a message is shown for its recipient only (TM-02). */
  recipientId: string;
  outcome: string;
  /** What was delivered: set only for a message the mock held, and then only the kind in words and the fixed link. */
  body?: ActivityNotificationBody;
  origin: "hub";
  at: number;
};

/** Counts only: never a message's text or its recipient (P-04, T-MCK-17). */
export interface TeamsStatusView {
  runId: string;
  faultMode: string;
  marker: "SIMULATED DATA";
  /** Messages the hub sent in this run (the seed's own are not counted). */
  messagesReceived: number;
  messagesByOrigin: Record<string, number>;
  meetingCount: number;
  /** Requests by `operation:status`. */
  requestCounts: Record<string, number>;
  faultsServed: number;
  resets: number;
}

export interface TeamsSeedSummary {
  packVersion: string;
  messageCount: number;
  meetingCount: number;
  plantCount: number;
}

export interface TeamsMock {
  createRun(settings?: { simulationNow?: Date }): TeamsRun;
  endRun(runId: string): boolean;
  /** Returns the run to its seed (SIM-MCK-06). */
  resetRun(runId: string): boolean;
  listen(port: number): Promise<ListeningOutlookMock>;
  describe(): TeamsMockDescription;
  requestLog(runId: string): TeamsRequestLogEntry[];
  statusView(runId: string): TeamsStatusView;
  seedSummary(runId: string): TeamsSeedSummary | undefined;
  /** Copies of what one recipient holds, for tests. Nobody else's messages are returned (TM-02). */
  messagesOf(runId: string, userId: string): HeldMessage[];
  /** Copies of the meetings the run holds, for tests; no route serves them (TM-07). */
  meetings(runId: string): HeldMeeting[];
}

interface RunCounters {
  faultsServed: number;
  resets: number;
}

/** The text of a request body, or undefined when it is larger than the mock reads. */
function readBody(request: IncomingMessage): Promise<string | undefined> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let size = 0;
    request.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size <= MAX_BODY_BYTES) chunks.push(chunk);
    });
    request.on("end", () => resolve(size <= MAX_BODY_BYTES ? Buffer.concat(chunks).toString("utf8") : undefined));
    request.on("error", () => resolve(undefined));
  });
}

function parseJson(text: string | undefined): unknown {
  try {
    return text === undefined ? undefined : JSON.parse(text);
  } catch {
    return undefined;
  }
}

export function createTeamsMock(options: TeamsMockOptions): TeamsMock {
  const { manager } = options;
  const slowDelay = options.slowDelayMilliseconds ?? DEFAULT_SLOW_DELAY_MILLISECONDS;
  const retryAfter = options.retryAfterSeconds ?? DEFAULT_RETRY_AFTER_SECONDS;
  const limit = options.requestLimit ?? DEFAULT_REQUEST_LIMIT;
  const contract = loadOpenApiContract(CONTRACT_PATH);
  manager.registerStateFactory(SEED_NAME, (seed, simulationNow) => new TeamsStore(withNotifications(seed), simulationNow));
  // The engine reaches every run of this mock through one registration (F-043 FR-011).
  manager.intakeRegistry.register(SYSTEM_ID, "teams.meeting", (event, context) => {
    const store = manager.getBackendState<TeamsStore>(context.runId);
    return store ? takeInMeeting(event, store) : { outcome: "refused", reason: "unknown-recipient" };
  });

  const tokens = new Map<string, string>();
  const logs = new Map<string, TeamsRequestLogEntry[]>();
  const counters = new Map<string, RunCounters>();
  const limiter = new RequestLimiter(limit);
  const storeOf = (runId: string): TeamsStore | undefined => manager.getBackendState<TeamsStore>(runId);
  manager.onReset((runId) => {
    // A reset also reaches runs this mock does not own (the engine's); only this mock's own runs have a log.
    const own = counters.get(runId);
    if (!own) return;
    logs.set(runId, []);
    limiter.clearRun(runId);
    counters.set(runId, { faultsServed: 0, resets: own.resets + 1 });
  });

  function log(run: MockRun, entry: Omit<TeamsRequestLogEntry, "at" | "origin" | "operation">): void {
    logs.get(run.runId)?.push({ ...entry, operation: "sendActivityNotification", origin: "hub", at: run.time.now().getTime() });
    // F-002's shared log keeps names and outcomes only, never a value (P-04).
    manager.recordRequest(run.runId, { requestIdentifier: entry.requestId, fieldNames: [], dataClasses: [], outcome: `sendActivityNotification:${entry.outcome}`, origin: "hub" });
  }

  const noteFault = (runId: string): void => {
    const own = counters.get(runId);
    if (own) own.faultsServed += 1;
  };

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url ?? "/", "https://127.0.0.1");
    const route = request.method === "POST" ? SEND_PATH.exec(url.pathname) : null;
    const bodyText = await readBody(request);
    if (!route) return sendReply(response, notFound());

    // TM-01: only a token this mock issued for a live run is accepted; a real token is not.
    const token = bearerToken(request);
    const run = token ? manager.getRun(tokens.get(token) ?? "") : undefined;
    const store = run ? storeOf(run.runId) : undefined;
    if (!run || !store) {
      return sendReply(response, graphError(401, "InvalidAuthenticationToken", "The access token is missing or was not issued by this mock."));
    }
    const recipientId = decodeURIComponent(route[1]);
    const requestId = requestIdOf(request);
    const finish = (reply: MockReply, delivered?: ActivityNotificationBody): void => {
      log(run, { requestId, method: "POST", path: url.pathname, recipientId, outcome: String(reply.status), ...(delivered ? { body: delivered } : {}) });
      sendReply(response, reply);
    };
    if (!isServiceKind(request.headers["x-mock-token-kind"])) {
      return finish(graphError(403, "Forbidden", "The token kind is not the notification service's."));
    }
    // TM-04: the mock's own limit, per run, on the run's own clock so a test that moves the run's time moves the window too.
    if (!limiter.allow(run.runId, run.time.now().getTime())) {
      return finish(graphError(429, "TooManyRequests", "Too many requests.", { "Retry-After": String(limit.retryAfterSeconds) }));
    }

    // The run's fault: down and throttled answer at once; slow waits, then goes on.
    if (run.faultMode !== "none" && run.faultMode !== "duplicate") noteFault(run.runId);
    const faultReply = replyForFault(run.faultMode, retryAfter);
    if (faultReply) return finish(faultReply);
    if (run.faultMode === "slow") await sleep(slowDelay);

    // TM-03: the recipient must be a tenant user; a guest is refused, anyone else is not found.
    const standing = standingOf(recipientId);
    if (standing === "guest") return finish(graphError(403, "Forbidden", "The recipient may not be sent this notification."));
    if (standing === "not-in-tenant") return finish(notFound());

    const body = parseJson(bodyText);
    if (body === undefined || contract.validate("ActivityNotification", body).length > 0) {
      return finish(graphError(400, "BadRequest", "The request body does not match the contract."));
    }
    // TM-05: nothing is de-duplicated; duplicate mode holds a second copy and logs both, and removes neither.
    const copies = run.faultMode === "duplicate" ? 2 : 1;
    const delivered = body as ActivityNotificationBody;
    for (let copy = 0; copy < copies; copy += 1) {
      store.addMessage(recipientId, delivered, "hub", run.time.now().toISOString());
      if (copy < copies - 1) log(run, { requestId, method: "POST", path: url.pathname, recipientId, outcome: "204", body: delivered });
    }
    if (run.faultMode === "duplicate") noteFault(run.runId);
    // bad_data: the 204 is replaced by a 200 with a body that fails the contract. The message was taken; the reply is wrong.
    if (run.faultMode === "bad_data") return finish({ status: 200, bytes: Buffer.from(store.malformedPayload, "utf8") }, delivered);
    return finish({ status: 204 }, delivered);
  }

  return {
    createRun(settings = {}) {
      // The seed is checked against the pack version first, so a stale seed stops the run (SYN-SEED-04, TM-06).
      loadMockSeed(SEED_NAME, { seedsFolder: options.seedsFolder });
      const run = manager.create(TEAMS_RUN_PERSONA, SEED_NAME, settings.simulationNow ?? new Date());
      logs.set(run.runId, []);
      counters.set(run.runId, { faultsServed: 0, resets: 0 });
      const { credential } = issueMockCredential(TEAMS_RUN_PERSONA, run.runId);
      tokens.set(credential, run.runId);
      return { runId: run.runId, token: credential };
    },
    endRun(runId) {
      for (const [token, ownerRun] of tokens) if (ownerRun === runId) tokens.delete(token);
      logs.delete(runId);
      counters.delete(runId);
      limiter.clearRun(runId);
      return manager.end(runId);
    },
    resetRun(runId) {
      const run = manager.getRun(runId);
      return run ? manager.reset(runId, run.personaId) : false;
    },
    listen: (port) => listenOnLoopback(port, handle, graphError(503, "ServiceUnavailable", "The Teams mock failed.")),
    describe: () => describeTeamsMock(contract.version, limit),
    requestLog: (runId) => structuredClone(logs.get(runId) ?? []),
    statusView(runId) {
      const counts = storeOf(runId)?.counts();
      const requestCounts: Record<string, number> = {};
      for (const entry of logs.get(runId) ?? []) {
        const key = `${entry.operation}:${entry.outcome}`;
        requestCounts[key] = (requestCounts[key] ?? 0) + 1;
      }
      return {
        runId,
        faultMode: manager.getRun(runId)?.faultMode ?? "none",
        marker: "SIMULATED DATA",
        messagesReceived: counts?.messagesByOrigin.hub ?? 0,
        messagesByOrigin: { ...(counts?.messagesByOrigin ?? {}) },
        meetingCount: counts?.meetingCount ?? 0,
        requestCounts,
        faultsServed: counters.get(runId)?.faultsServed ?? 0,
        resets: counters.get(runId)?.resets ?? 0,
      };
    },
    seedSummary(runId) {
      const store = storeOf(runId);
      if (!store) return undefined;
      const { messageCount, meetingCount, plantCount } = store.counts();
      return { packVersion: store.seedPackVersion, messageCount, meetingCount, plantCount };
    },
    messagesOf: (runId, userId) => storeOf(runId)?.messagesOf(userId) ?? [],
    meetings: (runId) => storeOf(runId)?.meetings() ?? [],
  };
}
