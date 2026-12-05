// The mail mock: stands in for the Microsoft Graph v1.0 mail slice CON-02 uses (SYS-002; FR-027 to FR-030). Test code,
// never deployed to a client (FR-030, SIM-MCK-18). It answers only the two read routes of
// contracts/outlook-mail-graph.openapi.yaml, over TLS 1.2 or higher on loopback (127.0.0.1:3445 by default), to mock
// tokens it issued for a live run. What it applies and leaves out: description.ts and S/mock-specifications/mail-mock.md.
//
// One call goes: find the route -> check the token and its kind (OM-02) -> the self-throttle (OM-06) -> the required
// query and headers -> the run's fault -> the read, from the caller's own mailbox only (OM-01) -> the log -> the reply.
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:https";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { randomUUID } from "node:crypto";
import { createLocalCertificate } from "../../scripts/create-local-certificate";
import { issueMockCredential } from "../shared/persona";
import type { MockRun, MockRunManager } from "../shared/run-manager";
import { loadMockSeed } from "../shared/seed-loader";
import { isDelegatedKind, seededUserIds } from "./access-rules";
import { describeMailMock, type OutlookMockDescription } from "./description";
import { takeInMail } from "./engine-intake";
import {
  DEFAULT_RETRY_AFTER_SECONDS, DEFAULT_SLOW_DELAY_MILLISECONDS, graphError, notFound, replyForFault, sendReply, sleep, type MockReply,
} from "./faults";
import { MailboxStore, type GraphMessage } from "./mailbox-store";
import { SELF_THROTTLE, SelfThrottle } from "./self-throttle";

const SEED_NAME = "sys-002";
const SYSTEM_ID = "SYS-002";
export const DEFAULT_OUTLOOK_MAIL_MOCK_PORT = 3445;
/** The fixed persona a mock run is made for; the seeded users act through their own tokens. */
export const OUTLOOK_RUN_PERSONA = "MOCK-TEST-PERSONA";
const CLIENT_REQUEST_ID = /^[A-Za-z0-9-]{1,64}$/;
const MESSAGE_SELECT = "id,internetMessageId,conversationId,subject,sentDateTime,receivedDateTime,from,toRecipients,ccRecipients,body";
const MESSAGE_EXPAND = "attachments($select=id,name,contentType,size,isInline)";
const IMMUTABLE_ID = "IdType=\"ImmutableId\"";

export interface OutlookMockOptions {
  manager: MockRunManager;
  /** Where the seed is read from; a test gives a temporary copy. */
  seedsFolder?: string;
  slowDelayMilliseconds?: number;
  retryAfterSeconds?: number;
}

export interface OutlookRun {
  runId: string;
  /** One delegated token per seeded hub user, by hub user id. */
  tokens: Record<string, string>;
}

// A type alias, not an interface, so a test may read an entry as a plain record of fields.
export type OutlookRequestLogEntry = {
  requestId: string;
  operation: string;
  userId: string;
  outcome: string;
  origin: "hub";
  messageId?: string;
  at: number;
};

export interface MailStatusView {
  runId: string;
  faultMode: string;
  /** Requests by `operation:status`; counts only, never a value (P-04). */
  requestCounts: Record<string, number>;
  mailboxCount: number;
  messageCount: number;
  messagesByOrigin: Record<string, number>;
}

export interface ListeningOutlookMock {
  url: string;
  certificatePem: string;
  close(): Promise<void>;
}

export interface OutlookMailMock {
  createRun(settings?: { simulationNow?: Date }): OutlookRun;
  endRun(runId: string): boolean;
  /** Returns the run to its seed (SIM-MCK-06). */
  resetRun(runId: string): boolean;
  listen(port: number): Promise<ListeningOutlookMock>;
  describe(): OutlookMockDescription;
  requestLog(runId: string): OutlookRequestLogEntry[];
  statusView(runId: string): MailStatusView;
  seedSummary(runId: string): { packVersion: string; mailboxCount: number; messageCount: number } | undefined;
  /** Copies of one user's messages, for tests. */
  mailbox(runId: string, userId: string): GraphMessage[];
}

interface IssuedToken {
  runId: string;
  userId: string;
}

interface Route {
  operation: "getMessage" | "getAttachment";
  messageId: string;
  attachmentId?: string;
}

const MESSAGE_PATH = /^\/v1\.0\/me\/messages\/([^/]+)$/;
const ATTACHMENT_PATH = /^\/v1\.0\/me\/messages\/([^/]+)\/attachments\/([^/]+)$/;

/** The two read routes; nothing else is served (no list, search, send, change or `/users/`, OM-03). */
function findRoute(method: string, pathname: string): Route | undefined {
  if (method !== "GET") return undefined;
  const attachment = ATTACHMENT_PATH.exec(pathname);
  if (attachment) return { operation: "getAttachment", messageId: decodeURIComponent(attachment[1]), attachmentId: decodeURIComponent(attachment[2]) };
  const message = MESSAGE_PATH.exec(pathname);
  if (message) return { operation: "getMessage", messageId: decodeURIComponent(message[1]) };
  return undefined;
}

export function bearerToken(request: IncomingMessage): string | undefined {
  const authorization = request.headers.authorization;
  return authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : undefined;
}

/** The caller's `client-request-id` when it fits the contract; a new one otherwise. */
export function requestIdOf(request: IncomingMessage): string {
  const sent = request.headers["client-request-id"];
  return typeof sent === "string" && CLIENT_REQUEST_ID.test(sent) ? sent : randomUUID();
}

/** A message as getMessage returns it: the attachment list without any content bytes. */
function messageReply(message: GraphMessage): GraphMessage {
  return {
    ...structuredClone(message),
    attachments: message.attachments.map(({ contentBytes: _bytes, ...summary }) => summary),
  };
}

/**
 * Serves one request handler over TLS 1.2 or higher on loopback, with the shared local certificate (DEC-F007-12).
 * Both Outlook mocks use it.
 */
export async function listenOnLoopback(port: number, handle: (request: IncomingMessage, response: ServerResponse) => Promise<void>, failure: MockReply): Promise<ListeningOutlookMock> {
  const files = createLocalCertificate();
  const certificatePem = readFileSync(files.certificatePath, "utf8");
  const server: Server = createServer({ key: readFileSync(files.keyPath), cert: certificatePem, minVersion: "TLSv1.2" }, (request, response) => {
    void handle(request, response).catch(() => {
      if (!response.headersSent) sendReply(response, failure);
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
}

export function createOutlookMailMock(options: OutlookMockOptions): OutlookMailMock {
  const { manager } = options;
  const slowDelay = options.slowDelayMilliseconds ?? DEFAULT_SLOW_DELAY_MILLISECONDS;
  const retryAfter = options.retryAfterSeconds ?? DEFAULT_RETRY_AFTER_SECONDS;
  manager.registerStateFactory(SEED_NAME, (seed, simulationNow) => new MailboxStore(seed, simulationNow));
  // The engine reaches every run of this mock through one registration (F-043 FR-011).
  manager.intakeRegistry.register(SYSTEM_ID, "mail.send", (event, context) => {
    const store = manager.getBackendState<MailboxStore>(context.runId);
    return store ? takeInMail(event, store) : { outcome: "refused", reason: "unknown-recipient" };
  });

  const tokens = new Map<string, IssuedToken>();
  const logs = new Map<string, OutlookRequestLogEntry[]>();
  const throttle = new SelfThrottle();
  const storeOf = (runId: string): MailboxStore | undefined => manager.getBackendState<MailboxStore>(runId);
  manager.onReset((runId) => {
    if (logs.has(runId)) logs.set(runId, []);
    throttle.clearRun(runId);
  });

  function log(run: MockRun, entry: Omit<OutlookRequestLogEntry, "at" | "origin">): void {
    logs.get(run.runId)?.push({ ...entry, origin: "hub", at: run.time.now().getTime() });
    // F-002's shared log keeps names and outcomes only, never a value (P-04).
    manager.recordRequest(run.runId, { requestIdentifier: entry.requestId, fieldNames: [], dataClasses: [], outcome: `${entry.operation}:${entry.outcome}`, origin: "hub" });
  }

  /** The read itself, judged for the caller: only their own mailbox is looked in (OM-01). */
  function read(route: Route, store: MailboxStore, userId: string, faultMode: string): MockReply {
    const message = store.find(userId, route.messageId);
    if (!message) return notFound();
    if (route.operation === "getAttachment") {
      const attachment = message.attachments.find((candidate) => candidate.id === route.attachmentId);
      return attachment ? { status: 200, body: structuredClone(attachment) } : notFound();
    }
    // bad_data: the seed's malformed fixture in place of the message; duplicate: the same message under another id.
    if (faultMode === "bad_data") return { status: 200, bytes: Buffer.from(store.malformedPayload, "utf8") };
    if (faultMode === "duplicate") return { status: 200, body: { ...messageReply(message), id: `${message.id}-DUPLICATE` } };
    return { status: 200, body: messageReply(message) };
  }

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url ?? "/", "https://127.0.0.1");
    const route = findRoute(request.method ?? "", url.pathname);
    request.resume();
    if (!route) return sendReply(response, notFound());

    // OM-02: only a token this mock issued for a live run is accepted; a real token is not.
    const token = bearerToken(request);
    const issued = token ? tokens.get(token) : undefined;
    const run = issued ? manager.getRun(issued.runId) : undefined;
    const store = run ? storeOf(run.runId) : undefined;
    if (!issued || !run || !store) {
      return sendReply(response, graphError(401, "InvalidAuthenticationToken", "The access token is missing or was not issued by this mock."));
    }
    const requestId = requestIdOf(request);
    const finish = (reply: MockReply): void => {
      log(run, { requestId, operation: route.operation, userId: issued.userId, outcome: String(reply.status), messageId: route.messageId });
      sendReply(response, reply);
    };
    if (!isDelegatedKind(request.headers["x-mock-token-kind"])) {
      return finish(graphError(403, "ErrorAccessDenied", "The token kind is not delegated."));
    }
    // OM-06: the mock's own throttle, per run and user.
    // The run's own clock, so a test that moves the run's time moves the throttle window too (mid-build decision 3).
    if (!throttle.allow(`${run.runId}|${issued.userId}`, run.time.now().getTime())) {
      return finish(graphError(429, "ApplicationThrottled", "Too many requests.", { "Retry-After": String(SELF_THROTTLE.retryAfterSeconds) }));
    }
    const queryIsRight = route.operation === "getAttachment"
      || (url.searchParams.get("$select") === MESSAGE_SELECT && url.searchParams.get("$expand") === MESSAGE_EXPAND);
    if (!queryIsRight || request.headers.prefer !== IMMUTABLE_ID) {
      return finish(graphError(400, "ErrorInvalidRequest", "The request does not carry the required query or headers."));
    }

    // The run's fault: down and throttled answer at once; slow waits, then reads.
    const faultReply = replyForFault(run.faultMode, retryAfter);
    if (faultReply) return finish(faultReply);
    if (run.faultMode === "slow") await sleep(slowDelay);
    return finish(read(route, store, issued.userId, run.faultMode));
  }

  return {
    createRun(settings = {}) {
      // The seed is checked against the pack version first, so a stale seed stops the run (SYN-SEED-04).
      loadMockSeed(SEED_NAME, { seedsFolder: options.seedsFolder });
      const run = manager.create(OUTLOOK_RUN_PERSONA, SEED_NAME, settings.simulationNow ?? new Date());
      logs.set(run.runId, []);
      const issuedTokens: Record<string, string> = {};
      for (const userId of seededUserIds()) {
        const credential = issueMockCredential(userId, run.runId).credential;
        tokens.set(credential, { runId: run.runId, userId });
        issuedTokens[userId] = credential;
      }
      return { runId: run.runId, tokens: issuedTokens };
    },
    endRun(runId) {
      for (const [token, issued] of tokens) if (issued.runId === runId) tokens.delete(token);
      logs.delete(runId);
      throttle.clearRun(runId);
      return manager.end(runId);
    },
    resetRun(runId) {
      const run = manager.getRun(runId);
      return run ? manager.reset(runId, run.personaId) : false;
    },
    listen: (port) => listenOnLoopback(port, handle, graphError(503, "ServiceUnavailable", "The mail mock failed.")),
    describe: describeMailMock,
    requestLog: (runId) => [...(logs.get(runId) ?? [])],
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
        requestCounts,
        mailboxCount: counts?.mailboxCount ?? 0,
        messageCount: counts?.messageCount ?? 0,
        messagesByOrigin: { ...(counts?.messagesByOrigin ?? {}) },
      };
    },
    seedSummary(runId) {
      const store = storeOf(runId);
      if (!store) return undefined;
      const { mailboxCount, messageCount } = store.counts();
      return { packVersion: store.seedPackVersion, mailboxCount, messageCount };
    },
    mailbox: (runId, userId) => storeOf(runId)?.messagesOf(userId) ?? [],
  };
}
