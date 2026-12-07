// The documents mock: stands in for the Microsoft Graph drive API slice CON-05 uses (SYS-004; FR-020 to FR-025).
// Test code, never deployed to a client (FR-025, SIM-MCK-18, SIM-CON-10). It answers only the routes of
// contracts/document-store-graph.openapi.yaml, over TLS 1.2 or higher on loopback (127.0.0.1:3444 by default), to mock
// tokens it issued for a run only. What it applies and leaves out: description.ts and mocks/document-store/SPEC.md.
//
// One call goes: find the route -> check the mock token and its kind -> read the body -> the run's fault ->
// the operation (operations.ts, judged by access-rules.ts) -> the request log and the audit event -> the reply.
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:https";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { randomUUID } from "node:crypto";
import { loadFolderLayout, type FolderLayout } from "../../connectors/document-store/folder-layout";
import { createLocalCertificate } from "../../scripts/create-local-certificate";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { issueMockCredential } from "../shared/persona";
import type { MockRunManager, MockRun } from "../shared/run-manager";
import { loadMockSeed } from "../shared/seed-loader";
import { documentsPersona, documentsUserIds, fixedPersonaIds, groupsOf, mayOpen, type DocumentsPersona, type ReadOnlyFolders } from "./access-rules";
import { recordAuditEventFor, shareNewFileWith } from "./audit-events";
import { describeDocumentsMock, type DocumentsMockDescription } from "./description";
import {
  DEFAULT_RETRY_AFTER_SECONDS, DEFAULT_SLOW_DELAY_MILLISECONDS, FailStep, graphError, LateReply, MoveDelay, replyForFault,
  type FailStepSetting, type LateReplySetting, type MockReply,
} from "./faults";
import * as operations from "./operations";
import { DocumentsStore } from "./store";

const SEED_NAME = "sys-004";
export const DEFAULT_DOCUMENTS_MOCK_PORT = 3444;
const SERVICE_PERSONA = "MOCK-BACKGROUND-SERVICE-PERSONA";
// A simple upload is at most 4 MiB; a little more is read so a larger body is answered 413, not cut off.
const MAX_BODY_BYTES = 4 * 1024 * 1024 + 1024;
const CLIENT_REQUEST_ID = /^[A-Za-z0-9-]{1,64}$/;
// The operations folder set-up makes as the service identity; every other operation needs a user token (C1).
// The port contract's set-up calls: two look-ups (listDrives, listChildren), the permission read, and three writes.
const SERVICE_OPERATIONS = new Set(["listDrives", "listChildren", "createLibrary", "createFolder", "grantFolderPermission", "listPermissions"]);
const SERVICE_ONLY_OPERATIONS = new Set(["createLibrary", "createFolder", "grantFolderPermission"]);

export interface DocumentsMockOptions {
  manager: MockRunManager;
  /** Where the seed is read from; a test gives a temporary copy. */
  seedsFolder?: string;
  slowDelayMilliseconds?: number;
  retryAfterSeconds?: number;
  /** The folder layout setting; the hub's own setting when not given. */
  layout?: FolderLayout;
}

/** Test-only run settings (mock-specification.md). */
export interface DocumentsRunSettings {
  /** Persona -> folders (`scope/level`) where it holds read only (DS-10). */
  readOnlyPersonas?: Record<string, string[]>;
  /** Simulated minutes a copy, or a same-drive move, takes (SC-004). */
  moveDelayMinutes?: number;
  failStep?: FailStepSetting;
  /** A write that is carried out, then answered after the slow delay, past the connector's attempt limit. */
  lateReply?: LateReplySetting;
  /** The SYS-010 run whose audit store receives this run's audit events (DEC-F007-18). */
  auditRunId?: string;
  /** T for the seed's day offsets; now when not given. */
  simulationNow?: Date;
  /**
   * F-019 (CR-F019-05): also issue a user token for each seeded hub user, keyed by hub user id, so the started
   * backend can read a document as the signed-in user (the assistant's document sources and F-016's "View source").
   * Off by default: the six alias tokens and the two fixed personas are unchanged.
   */
  tokensForHubUsers?: boolean;
}

export interface DocumentsRun {
  runId: string;
  /** One user token per persona: the seeded users, MOCK-TEST-PERSONA and MOCK-READONLY-PERSONA. */
  tokens: Record<string, string>;
  /** The hub service identity's token, for folder set-up only. */
  serviceToken: string;
  /** The `groups` each user token carries (DS-10). */
  groups: Record<string, string[]>;
}

export interface DocumentsRequestLogEntry {
  requestId: string;
  operation: string;
  persona: string;
  tokenKind: "user" | "service" | "none";
  itemId: string | undefined;
  outcome: string;
  at: number;
}

export interface DocumentsStatusView {
  runId: string;
  faultMode: string;
  requests: Array<{ requestId: string; operation: string; persona: string; outcome: string; itemId?: string }>;
}

export interface ListeningDocumentsMock {
  url: string;
  certificatePem: string;
  close(): Promise<void>;
}

export interface DocumentsMock {
  createRun(personaId: string, settings?: DocumentsRunSettings): DocumentsRun;
  /** Changes a run's test settings; the counts of a fail step start again. */
  changeRunSettings(runId: string, settings: DocumentsRunSettings): void;
  /** Returns the run to its seed state (SIM-MCK-06). */
  resetRun(runId: string): boolean;
  listen(port: number): Promise<ListeningDocumentsMock>;
  describe(): DocumentsMockDescription;
  /** Every call of a run, for tests that read token kinds, items and times (T-MOV-09, T-MOV-11, T-MOV-13, T-ID-03). */
  requestLog(runId: string): DocumentsRequestLogEntry[];
  /** F-002's status view for one viewer: no content, and no item the viewer may not see (SIM-MCK-07). */
  statusView(runId: string, viewerPersonaId: string): DocumentsStatusView;
  seedSummary(runId: string): { packVersion: string; fileCount: number; folderCount: number } | undefined;
}

interface IssuedToken {
  runId: string;
  personaId: string;
  kind: "user" | "service";
}

/** What the mock keeps for a run besides its store; a reset builds the counters again from the settings. */
interface RunExtras {
  settings: DocumentsRunSettings;
  failStep: FailStep;
  moveDelay: MoveDelay;
  lateReply: LateReply;
  log: DocumentsRequestLogEntry[];
}

interface Route {
  operation: string;
  run(context: operations.OperationContext, body: unknown, bytes: Buffer, query: URLSearchParams, duplicateOne: boolean): operations.OperationResult;
}

const PATTERNS = {
  drives: /^\/v1\.0\/sites\/([^/]+)\/drives$/,
  lists: /^\/v1\.0\/sites\/([^/]+)\/lists$/,
  item: /^\/v1\.0\/drives\/([^/]+)\/items\/([^/:]+)$/,
  children: /^\/v1\.0\/drives\/([^/]+)\/items\/([^/:]+)\/children$/,
  upload: /^\/v1\.0\/drives\/([^/]+)\/items\/([^/:]+):\/(.+):\/content$/,
  byPath: /^\/v1\.0\/drives\/([^/]+)\/items\/([^/:]+):\/(.+):$/,
  content: /^\/v1\.0\/drives\/([^/]+)\/items\/([^/:]+)\/content$/,
  copy: /^\/v1\.0\/drives\/([^/]+)\/items\/([^/:]+)\/copy$/,
  permissions: /^\/v1\.0\/drives\/([^/]+)\/items\/([^/:]+)\/permissions$/,
  listItemFields: /^\/v1\.0\/drives\/([^/]+)\/items\/([^/:]+)\/listItem\/fields$/,
  invite: /^\/v1\.0\/drives\/([^/]+)\/items\/([^/:]+)\/invite$/,
  delta: /^\/v1\.0\/drives\/([^/]+)\/root\/delta$/,
  download: /^\/download\/([A-Za-z0-9_-]{16,128})$/,
  monitor: /^\/monitor\/([A-Za-z0-9_-]{1,128})$/,
};

// Which operation a token-bearing call is, from its method and address. Nothing else is served.
function findRoute(method: string, pathname: string): Route | undefined {
  const match = (pattern: RegExp): string[] | undefined => pattern.exec(pathname)?.slice(1).map(decodeURIComponent);
  let parts: string[] | undefined;
  if ((parts = match(PATTERNS.drives)) && method === "GET") return { operation: "listDrives", run: (context) => operations.listDrives(context, parts![0]) };
  if ((parts = match(PATTERNS.lists)) && method === "POST") return { operation: "createLibrary", run: (context, body) => operations.createLibrary(context, parts![0], body) };
  if ((parts = match(PATTERNS.upload)) && method === "PUT") {
    return { operation: "uploadSmallFile", run: (context, _body, bytes, query) => operations.uploadSmallFile(context, parts![0], parts![1], parts![2], query, bytes) };
  }
  if ((parts = match(PATTERNS.byPath)) && method === "GET") return { operation: "getItemByPath", run: (context) => operations.getItemByPath(context, parts![0], parts![1], parts![2]) };
  if ((parts = match(PATTERNS.children))) {
    const [driveId, itemId] = parts;
    if (method === "GET") return { operation: "listChildren", run: (context, _body, _bytes, query, duplicateOne) => operations.listChildren(context, driveId, itemId, query, duplicateOne) };
    if (method === "POST") return { operation: "createFolder", run: (context, body) => operations.createFolder(context, driveId, itemId, body) };
  }
  if ((parts = match(PATTERNS.content)) && method === "GET") return { operation: "getItemContent", run: (context) => operations.getItemContent(context, parts![0], parts![1]) };
  if ((parts = match(PATTERNS.copy)) && method === "POST") return { operation: "copyItem", run: (context, body) => operations.copyItem(context, parts![0], parts![1], body) };
  if ((parts = match(PATTERNS.permissions)) && method === "GET") return { operation: "listPermissions", run: (context) => operations.listPermissions(context, parts![0], parts![1]) };
  if ((parts = match(PATTERNS.listItemFields)) && method === "PATCH") {
    return { operation: "updateListItemFields", run: (context, body) => operations.updateListItemFields(context, parts![0], parts![1], body) };
  }
  if ((parts = match(PATTERNS.invite)) && method === "POST") return { operation: "grantFolderPermission", run: (context, body) => operations.grantFolderPermission(context, parts![0], parts![1], body) };
  if ((parts = match(PATTERNS.delta)) && method === "GET") return { operation: "getDelta", run: (context, _body, _bytes, query) => operations.getDelta(context, parts![0], query) };
  if ((parts = match(PATTERNS.item))) {
    const [driveId, itemId] = parts;
    if (method === "GET") return { operation: "getItem", run: (context) => operations.getItem(context, driveId, itemId) };
    if (method === "PATCH") return { operation: "moveItem", run: (context, body) => operations.moveItem(context, driveId, itemId, body) };
    if (method === "DELETE") return { operation: "deleteItem", run: (context) => operations.deleteItem(context, driveId, itemId) };
  }
  return undefined;
}

function sendReply(response: ServerResponse, reply: MockReply): void {
  response.statusCode = reply.status;
  for (const [name, value] of Object.entries(reply.headers ?? {})) response.setHeader(name, value);
  if (reply.bytes) {
    response.setHeader("content-type", reply.contentType ?? "application/octet-stream");
    response.end(reply.bytes);
    return;
  }
  if (reply.body === undefined) {
    response.end();
    return;
  }
  response.setHeader("content-type", "application/json");
  response.end(JSON.stringify(reply.body));
}

function readBody(request: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    let received = 0;
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => {
      received += chunk.length;
      if (received > MAX_BODY_BYTES) {
        reject(new Error("too large"));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => resolve(Buffer.concat(chunks)));
    request.on("error", reject);
  });
}

function bearerToken(request: IncomingMessage): string | undefined {
  const authorization = request.headers.authorization;
  return authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : undefined;
}

/** The caller's `client-request-id` when it fits the contract; a new one otherwise. */
function requestIdOf(request: IncomingMessage): string {
  const sent = request.headers["client-request-id"];
  return typeof sent === "string" && CLIENT_REQUEST_ID.test(sent) ? sent : randomUUID();
}

const sleep = (milliseconds: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, milliseconds));

export function createDocumentsMock(options: DocumentsMockOptions): DocumentsMock {
  const { manager } = options;
  const layout = options.layout ?? loadFolderLayout();
  const slowDelay = options.slowDelayMilliseconds ?? DEFAULT_SLOW_DELAY_MILLISECONDS;
  const retryAfter = options.retryAfterSeconds ?? DEFAULT_RETRY_AFTER_SECONDS;
  manager.registerStateFactory(SEED_NAME, (seed, simulationNow) => new DocumentsStore(seed, simulationNow, layout));

  const tokens = new Map<string, IssuedToken>();
  const extras = new Map<string, RunExtras>();
  // A download or monitor address needs no token: the address itself names the run it belongs to.
  const addressRuns = new Map<string, string>();

  const extrasFor = (settings: DocumentsRunSettings): RunExtras => ({
    settings,
    failStep: new FailStep(settings.failStep),
    moveDelay: new MoveDelay(settings.moveDelayMinutes ?? 0),
    lateReply: new LateReply(settings.lateReply),
    log: [],
  });
  const storeOf = (runId: string): DocumentsStore | undefined => manager.getBackendState<DocumentsStore>(runId);
  /** Each file the run makes is shared with the run's SYS-010 run, read from the settings at that moment (T099). */
  const shareNewFiles = (runId: string): void => {
    const store = storeOf(runId);
    if (store) store.onFileAdded = (file) => shareNewFileWith(manager, extras.get(runId)?.settings.auditRunId, file);
  };

  manager.onReset((runId) => {
    const current = extras.get(runId);
    if (current) extras.set(runId, extrasFor(current.settings));
    shareNewFiles(runId);
  });
  const userPersonaIds = (): string[] => [...documentsUserIds(), ...fixedPersonaIds()];
  const runPersonas = (): DocumentsPersona[] => userPersonaIds().map(documentsPersona).filter((persona): persona is DocumentsPersona => persona !== undefined);

  function contextFor(run: MockRun, store: DocumentsStore, runExtras: RunExtras, persona: DocumentsPersona | undefined, origin: string): operations.OperationContext {
    return {
      store,
      persona,
      runPersonas: runPersonas(),
      readOnly: (runExtras.settings.readOnlyPersonas ?? {}) as ReadOnlyFolders,
      failStep: runExtras.failStep,
      moveDelay: runExtras.moveDelay,
      now: run.time.now().getTime(),
      origin,
    };
  }

  function log(runExtras: RunExtras, run: MockRun, entry: Omit<DocumentsRequestLogEntry, "at">): void {
    runExtras.log.push({ ...entry, at: run.time.now().getTime() });
    // F-002's shared log keeps names and outcomes only, never a value (FR-024).
    manager.recordRequest(run.runId, { requestIdentifier: entry.requestId, fieldNames: [], dataClasses: [], outcome: `${entry.operation}:${entry.outcome}`, origin: "hub" });
  }

  /** The no-token addresses: a one-time download, and a copy monitor. */
  async function handleAddress(request: IncomingMessage, response: ServerResponse, pathname: string): Promise<boolean> {
    const download = PATTERNS.download.exec(pathname);
    const monitor = PATTERNS.monitor.exec(pathname);
    const id = download?.[1] ?? monitor?.[1];
    if (!id || request.method !== "GET") return false;
    const runId = addressRuns.get(id);
    const run = runId ? manager.getRun(runId) : undefined;
    const store = runId ? storeOf(runId) : undefined;
    const runExtras = runId ? extras.get(runId) : undefined;
    if (!run || !store || !runExtras) {
      sendReply(response, operations.notFound());
      return true;
    }
    const operation = download ? "getPreAuthenticatedContent" : "getCopyStatus";
    const requestId = requestIdOf(request);
    const faultReply = replyForFault(run.faultMode, retryAfter, store.malformedPayload);
    if (faultReply) {
      log(runExtras, run, { requestId, operation, persona: "none", tokenKind: "none", itemId: undefined, outcome: String(faultReply.status) });
      sendReply(response, faultReply);
      return true;
    }
    const now = run.time.now().getTime();
    let reply: MockReply;
    let itemId: string | undefined;
    if (download) {
      const file = store.takeDownload(id, now);
      itemId = file?.id;
      reply = file ? { status: 200, bytes: Buffer.from(file.bytes), contentType: "application/octet-stream" } : operations.notFound();
    } else {
      const copy = store.monitors.get(id);
      if (!copy) {
        reply = operations.notFound();
      } else if (!runExtras.moveDelay.hasPassedSince(copy.startedAt, now)) {
        reply = { status: 200, body: { status: "inProgress", percentageComplete: 50 } };
      } else {
        const result = store.completeCopy(copy, now);
        itemId = result?.id;
        reply = { status: 200, body: result ? { status: "completed", resourceId: result.id, percentageComplete: 100 } : { status: "failed" } };
      }
    }
    log(runExtras, run, { requestId, operation, persona: "none", tokenKind: "none", itemId, outcome: String(reply.status) });
    sendReply(response, reply);
    return true;
  }

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url ?? "/", "https://127.0.0.1");
    if (await handleAddress(request, response, url.pathname)) return;
    const route = findRoute(request.method ?? "", url.pathname);
    if (!route) return sendReply(response, operations.notFound());

    // 1. Only a token this mock issued for a live run is accepted; a real token is not (SIM-M365-04).
    const token = bearerToken(request);
    const issued = token ? tokens.get(token) : undefined;
    const run = issued ? manager.getRun(issued.runId) : undefined;
    const store = run ? storeOf(run.runId) : undefined;
    const runExtras = run ? extras.get(run.runId) : undefined;
    if (!issued || !run || !store || !runExtras) {
      return sendReply(response, graphError(401, "unauthenticated", "The access token is missing or was not issued by this mock."));
    }
    const requestId = requestIdOf(request);
    const persona = issued.kind === "user" ? documentsPersona(issued.personaId) : undefined;
    const itemId = /\/items\/([^/:]+)/.exec(url.pathname)?.[1];
    const finish = (reply: MockReply, file?: { id: string }): void => {
      log(runExtras, run, { requestId, operation: route.operation, persona: issued.personaId, tokenKind: issued.kind, itemId: file?.id ?? itemId, outcome: String(reply.status) });
      sendReply(response, reply);
    };

    // 2. The token kind (mock-only header, F-008 convention), then which identity may call this operation (C1, DS-06).
    const sentKind = request.headers["x-mock-token-kind"] ?? "delegated";
    const expectedKind = issued.kind === "service" ? "application" : "delegated";
    if (sentKind !== expectedKind) return finish(graphError(403, "accessDenied", "The token kind does not match the token."));
    if (issued.kind === "service" && !SERVICE_OPERATIONS.has(route.operation)) {
      return finish(graphError(403, "accessDenied", "The service identity is used for folder set-up only and never deletes."));
    }
    if (issued.kind === "user" && SERVICE_ONLY_OPERATIONS.has(route.operation)) {
      return finish(graphError(403, "accessDenied", "Folder set-up needs the service identity."));
    }

    // 3. The body: raw bytes for an upload, JSON otherwise.
    let bytes: Buffer = Buffer.alloc(0);
    let body: unknown;
    try {
      bytes = await readBody(request);
    } catch {
      return finish(graphError(413, "invalidRequest", "The request body is too large."));
    }
    if (route.operation !== "uploadSmallFile" && bytes.length > 0) {
      try {
        body = JSON.parse(bytes.toString("utf8"));
      } catch {
        return finish(graphError(400, "invalidRequest", "The request body is not valid JSON."));
      }
    }

    // 4. The run's fault: down, throttled and bad_data answer at once and change nothing; slow waits first. A caller
    // that gave up during the wait has left, but the call is still carried out, as SharePoint does (Story 6 s2).
    const faultReply = replyForFault(run.faultMode, retryAfter, store.malformedPayload);
    if (faultReply) return finish(faultReply);
    if (run.faultMode === "slow") await sleep(slowDelay);

    // 5. The operation, judged for the caller.
    const origin = `https://${request.headers.host ?? "127.0.0.1"}`;
    const context = contextFor(run, store, runExtras, persona, origin);
    const result = route.run(context, body, bytes, url.searchParams, run.faultMode === "duplicate");
    const location = result.reply.headers?.Location;
    if (location) addressRuns.set(location.split("/").pop() as string, run.runId);

    // 6. The audit event of a call the mock carried out (DEC-F007-18).
    if (result.reply.status < 400 && result.file) {
      recordAuditEventFor(manager, runExtras.settings.auditRunId, {
        operation: route.operation,
        requestId,
        personaId: issued.personaId,
        file: { id: result.file.id, driveScope: store.drives.get(result.file.driveId)?.scope ?? "", sensitivityLabelId: result.file.sensitivityLabelId },
        at: run.time.now(),
      });
    }
    // 7. The late reply (test-only): the write is done; its answer comes after the caller's attempt limit.
    if (result.reply.status < 400 && runExtras.lateReply.holds(route.operation)) await sleep(slowDelay);
    return finish(result.reply, result.file);
  }

  return {
    createRun(personaId, settings = {}) {
      // The seed is checked against the pack version first, so a stale seed stops the run (SYN-SEED-04).
      loadMockSeed(SEED_NAME, { seedsFolder: options.seedsFolder });
      const run = manager.create(personaId, SEED_NAME, settings.simulationNow ?? new Date());
      extras.set(run.runId, extrasFor(settings));
      shareNewFiles(run.runId);
      const readOnly = (settings.readOnlyPersonas ?? {}) as ReadOnlyFolders;
      const issuedTokens: Record<string, string> = {};
      const groups: Record<string, string[]> = {};
      const hubUserIds = settings.tokensForHubUsers === true ? seededUsers().map((user) => user.hubUserId) : [];
      for (const userId of [...userPersonaIds(), ...hubUserIds]) {
        const persona = documentsPersona(userId);
        if (!persona) continue;
        const credential = issueMockCredential(userId, run.runId).credential;
        tokens.set(credential, { runId: run.runId, personaId: userId, kind: "user" });
        issuedTokens[userId] = credential;
        groups[userId] = groupsOf(persona, layout.scopes.map((scope) => scope.scope), (scope, level) => layout.folderFor(scope, level)?.groupId, readOnly);
      }
      const serviceToken = issueMockCredential(SERVICE_PERSONA, run.runId).credential;
      tokens.set(serviceToken, { runId: run.runId, personaId: SERVICE_PERSONA, kind: "service" });
      return { runId: run.runId, tokens: issuedTokens, serviceToken, groups };
    },
    changeRunSettings(runId, settings) {
      const current = extras.get(runId);
      if (current) extras.set(runId, { ...extrasFor({ ...current.settings, ...settings }), log: current.log });
    },
    resetRun(runId) {
      const run = manager.getRun(runId);
      return run ? manager.reset(runId, run.personaId) : false;
    },
    async listen(port) {
      // The shared local certificate (DEC-F007-12): made under .local/ if missing, never committed.
      const files = createLocalCertificate();
      const certificatePem = readFileSync(files.certificatePath, "utf8");
      const server: Server = createServer({ key: readFileSync(files.keyPath), cert: certificatePem, minVersion: "TLSv1.2" }, (request, response) => {
        void handle(request, response).catch(() => {
          if (!response.headersSent) sendReply(response, graphError(500, "generalException", "The documents mock failed."));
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
    describe: describeDocumentsMock,
    requestLog: (runId) => [...(extras.get(runId)?.log ?? [])],
    statusView(runId, viewerPersonaId) {
      const run = manager.getRun(runId);
      const store = storeOf(runId);
      const viewer = documentsPersona(viewerPersonaId);
      // An item is named only when the viewer may open it now; a removed or hidden item is not named (SIM-MCK-07).
      const visible = (itemId: string | undefined): boolean => {
        if (!itemId || !store || !viewer) return false;
        const file = store.file(itemId);
        const folderId = file ? file.parentId : itemId;
        const holder = store.permissionFolderOf(folderId);
        const driveId = file?.driveId ?? store.folders.get(itemId)?.driveId;
        const scope = driveId ? store.drives.get(driveId)?.scope ?? "" : "";
        return holder !== undefined && mayOpen(viewer, scope, holder.level);
      };
      return {
        runId,
        faultMode: run?.faultMode ?? "none",
        requests: (extras.get(runId)?.log ?? []).map((entry) => ({
          requestId: entry.requestId,
          operation: entry.operation,
          persona: entry.persona,
          outcome: entry.outcome,
          ...(visible(entry.itemId) ? { itemId: entry.itemId } : {}),
        })),
      };
    },
    seedSummary(runId) {
      const store = storeOf(runId);
      return store ? { packVersion: store.seedPackVersion, fileCount: store.files.size, folderCount: store.folders.size } : undefined;
    },
  };
}
