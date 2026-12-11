// The notes mock: stands in for the Microsoft Graph v1.0 OneNote read slice CON-06 uses (SYS-005; FR-044, FR-045).
// Test code, never deployed to a client (FR-046, SIM-MCK-18). It answers only the five read routes of
// contracts/onenote-graph.openapi.yaml, over TLS 1.2 or higher on loopback (127.0.0.1:3453 by default; DEC-F033-MERGE-01 moved it off 3449, which the F-027 reports mock holds), to mock tokens
// it issued for a live run. What it applies and leaves out: description.ts and S/mock-specifications/notes-mock.md.
//
// One call goes: find the route -> check the token and its kind (ON-03) -> the self-throttle (ON-05) -> the run's
// fault -> the operation, on what the caller may see only (ON-01) -> the log -> the reply.
import type { IncomingMessage, ServerResponse } from "node:http";
import { issueMockCredential } from "../shared/persona";
import type { MockRun } from "../shared/run-manager";
import { loadMockSeed } from "../shared/seed-loader";
import {
  OUTLOOK_RUN_PERSONA, bearerToken, listenOnLoopback, requestIdOf,
  type ListeningOutlookMock, type OutlookMockOptions, type OutlookRequestLogEntry, type OutlookRun,
} from "../outlook-mail/server";
import { isDelegatedKind, seededUserIds } from "./access-rules";
import { describeNotesMock, type NotesMockDescription } from "./description";
import {
  DEFAULT_RETRY_AFTER_SECONDS, DEFAULT_SLOW_DELAY_MILLISECONDS, graphError, notFound, replyForFault, sendNotesReply, sleep,
  type NotesReply,
} from "./faults";
import { NotebookStore, type PlacedPage } from "./notebook-store";
import { SELF_THROTTLE, SelfThrottle } from "./self-throttle";

const SEED_NAME = "sys-005";
export const DEFAULT_ONENOTE_NOTES_MOCK_PORT = 3453;
// The exact query values the contract fixes; a caller that sends others has not used the contract (400).
const NOTEBOOK_SELECT = "id,displayName,userRole,lastModifiedDateTime";
const SECTION_SELECT = "id,displayName";
const PAGE_SELECT = "id,title,lastModifiedDateTime";
const PAGE_EXPAND = "parentNotebook($select=id,userRole)";
const DEFAULT_PAGE_SIZE = 100;

export interface NotesStatusView {
  runId: string;
  faultMode: string;
  /** Requests by `operation:status`; counts only, never a title, text or name (P-03). */
  requestCounts: Record<string, number>;
  notebookCount: number;
  pageCount: number;
}

export interface OnenoteNotesMock {
  createRun(settings?: { simulationNow?: Date }): OutlookRun;
  endRun(runId: string): boolean;
  /** Returns the run to its seed state and clears its request log (SIM-MCK-06, SIM-MCK-15). */
  resetRun(runId: string): boolean;
  /** Test seam: plants one page in a notebook the user owns; false when the run is unknown. */
  placePage(runId: string, userId: string, page: PlacedPage): boolean;
  listen(port: number): Promise<ListeningOutlookMock>;
  describe(): NotesMockDescription;
  requestLog(runId: string): OutlookRequestLogEntry[];
  statusView(runId: string): NotesStatusView;
  seedSummary(runId: string): { packVersion: string; notebookCount: number; sectionCount: number; pageCount: number } | undefined;
}

type Operation = "listNotebooks" | "listSections" | "listPages" | "getPage" | "getPageContent";

interface Route {
  operation: Operation;
  id?: string;
}

const PATHS = {
  notebooks: /^\/v1\.0\/me\/onenote\/notebooks$/,
  sections: /^\/v1\.0\/me\/onenote\/notebooks\/([^/]+)\/sections$/,
  pages: /^\/v1\.0\/me\/onenote\/sections\/([^/]+)\/pages$/,
  page: /^\/v1\.0\/me\/onenote\/pages\/([^/]+)$/,
  content: /^\/v1\.0\/me\/onenote\/pages\/([^/]+)\/content$/,
};

/** The five read routes; nothing else is served (every path is under /me and no method but GET, ON-04). */
function findRoute(method: string, pathname: string): Route | undefined {
  if (method !== "GET") return undefined;
  if (PATHS.notebooks.test(pathname)) return { operation: "listNotebooks" };
  const idOf = (match: RegExpExecArray | null): string | undefined => (match ? decodeURIComponent(match[1]) : undefined);
  const sections = idOf(PATHS.sections.exec(pathname));
  if (sections !== undefined) return { operation: "listSections", id: sections };
  const pages = idOf(PATHS.pages.exec(pathname));
  if (pages !== undefined) return { operation: "listPages", id: pages };
  const content = idOf(PATHS.content.exec(pathname));
  if (content !== undefined) return { operation: "getPageContent", id: content };
  const page = idOf(PATHS.page.exec(pathname));
  if (page !== undefined) return { operation: "getPage", id: page };
  return undefined;
}

const invalidRequest = (): NotesReply => graphError(400, "ErrorInvalidRequest", "The request is not valid.");

/** A whole number within bounds from a query value, or undefined when it is absent; NaN when it is present and wrong. */
function wholeNumber(value: string | null, minimum: number, maximum: number): number | undefined {
  if (value === null) return undefined;
  const parsed = /^\d{1,9}$/.test(value) ? Number(value) : Number.NaN;
  return parsed >= minimum && parsed <= maximum ? parsed : Number.NaN;
}

interface RunExtras {
  log: OutlookRequestLogEntry[];
}

export function createOnenoteNotesMock(options: OutlookMockOptions): OnenoteNotesMock {
  const { manager } = options;
  const slowDelay = options.slowDelayMilliseconds ?? DEFAULT_SLOW_DELAY_MILLISECONDS;
  const retryAfter = options.retryAfterSeconds ?? DEFAULT_RETRY_AFTER_SECONDS;
  manager.registerStateFactory(SEED_NAME, (seed, simulationNow) => new NotebookStore(seed, simulationNow));

  const tokens = new Map<string, { runId: string; userId: string }>();
  const extras = new Map<string, RunExtras>();
  const throttle = new SelfThrottle();
  const storeOf = (runId: string): NotebookStore | undefined => manager.getBackendState<NotebookStore>(runId);

  manager.onReset((runId) => {
    if (!extras.has(runId)) return;
    extras.set(runId, { log: [] });
    throttle.clearRun(runId);
  });

  function log(run: MockRun, entry: Omit<OutlookRequestLogEntry, "at" | "origin">): void {
    extras.get(run.runId)?.log.push({ ...entry, origin: "hub", at: run.time.now().getTime() });
    manager.recordRequest(run.runId, { requestIdentifier: entry.requestId, fieldNames: [], dataClasses: [], outcome: `${entry.operation}:${entry.outcome}`, origin: "hub" });
  }

  /** `bad_data` and `duplicate` change the reply of the operation itself; the others are answered before it. */
  function listReply(items: unknown[], run: MockRun, nextLink?: string): NotesReply {
    if (run.faultMode === "bad_data") return { status: 200, bytes: Buffer.from(storeOf(run.runId)?.malformedPayload ?? "{", "utf8") };
    const value = run.faultMode === "duplicate" && items.length > 0 ? [...items, structuredClone(items[0])] : items;
    return { status: 200, body: nextLink ? { value, "@odata.nextLink": nextLink } : { value } };
  }

  function operate(route: Route, url: URL, origin: string, run: MockRun, store: NotebookStore, userId: string): NotesReply {
    const query = url.searchParams;
    const id = route.id ?? "";
    switch (route.operation) {
      case "listNotebooks": {
        if (query.get("$select") !== NOTEBOOK_SELECT) return invalidRequest();
        return listReply(store.notebooksOf(userId).map((notebook) => ({
          id: notebook.id, displayName: notebook.displayName, userRole: notebook.userRole, lastModifiedDateTime: notebook.lastModifiedDateTime,
        })), run);
      }
      case "listSections": {
        if (query.get("$select") !== SECTION_SELECT) return invalidRequest();
        if (!store.findNotebook(userId, id)) return notFound();
        return listReply(store.sectionsOf(userId, id).map((section) => ({ id: section.id, displayName: section.displayName })), run);
      }
      case "listPages": {
        const top = wholeNumber(query.get("$top"), 1, 100);
        const skip = wholeNumber(query.get("$skip"), 0, 1_000_000);
        if (query.get("$select") !== PAGE_SELECT || query.get("$expand") !== PAGE_EXPAND || Number.isNaN(top) || Number.isNaN(skip)) return invalidRequest();
        const pages = store.pagesOfSection(userId, id);
        if (!pages) return notFound();
        const size = top ?? DEFAULT_PAGE_SIZE;
        const start = skip ?? 0;
        const rest = start + size;
        const role = store.findNotebook(userId, pages[0]?.notebookId ?? "")?.userRole ?? "Reader";
        let nextLink: string | undefined;
        if (rest < pages.length) {
          const next = new URL(url);
          next.searchParams.set("$skip", String(rest));
          nextLink = `${origin}${next.pathname}${next.search}`;
        }
        return listReply(pages.slice(start, rest).map((page) => ({
          id: page.id, title: page.title, lastModifiedDateTime: page.lastModifiedDateTime, parentNotebook: { id: page.notebookId, userRole: role },
        })), run, nextLink);
      }
      case "getPage": {
        if (query.get("$select") !== PAGE_SELECT || query.get("$expand") !== PAGE_EXPAND) return invalidRequest();
        const found = store.findPage(userId, id);
        if (!found) return notFound();
        if (run.faultMode === "bad_data") return { status: 200, bytes: Buffer.from(store.malformedPayload, "utf8") };
        const { page, userRole } = found;
        return { status: 200, body: { id: page.id, title: page.title, lastModifiedDateTime: page.lastModifiedDateTime, parentNotebook: { id: page.notebookId, userRole } } };
      }
      case "getPageContent": {
        const found = store.findPage(userId, id);
        if (!found) return notFound();
        return { status: 200, html: run.faultMode === "bad_data" ? store.malformedPayload : found.page.contentHtml };
      }
    }
  }

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url ?? "/", "https://127.0.0.1");
    const route = findRoute(request.method ?? "", url.pathname);
    request.resume();
    if (!route) return sendNotesReply(response, notFound());
    // ON-03: only a token this mock issued for a live run is accepted; a real token is not.
    const token = bearerToken(request);
    const issued = token ? tokens.get(token) : undefined;
    const run = issued ? manager.getRun(issued.runId) : undefined;
    const store = run ? storeOf(run.runId) : undefined;
    if (!issued || !run || !store) {
      return sendNotesReply(response, graphError(401, "InvalidAuthenticationToken", "The access token is missing or was not issued by this mock."));
    }
    const requestId = requestIdOf(request);
    const finish = (reply: NotesReply): void => {
      log(run, { requestId, operation: route.operation, userId: issued.userId, outcome: String(reply.status) });
      sendNotesReply(response, reply);
    };
    if (!isDelegatedKind(request.headers["x-mock-token-kind"])) return finish(graphError(403, "ErrorAccessDenied", "The token kind is not delegated."));
    // ON-05: the mock's own throttle, per run and user, on the run's own clock.
    if (!throttle.allow(`${run.runId}|${issued.userId}`, run.time.now().getTime())) {
      return finish(graphError(429, "ApplicationThrottled", "Too many requests.", { "Retry-After": String(SELF_THROTTLE.retryAfterSeconds) }));
    }
    const faultReply = replyForFault(run.faultMode, retryAfter);
    if (faultReply) return finish(faultReply);
    if (run.faultMode === "slow") await sleep(slowDelay);
    return finish(operate(route, url, `https://${request.headers.host ?? "127.0.0.1"}`, run, store, issued.userId));
  }

  return {
    createRun(settings = {}) {
      // The seed is checked against the pack version first, so a stale seed stops the run (SYN-SEED-04, FR-048).
      loadMockSeed(SEED_NAME, { seedsFolder: options.seedsFolder });
      const run = manager.create(OUTLOOK_RUN_PERSONA, SEED_NAME, settings.simulationNow ?? new Date());
      extras.set(run.runId, { log: [] });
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
      extras.delete(runId);
      throttle.clearRun(runId);
      return manager.end(runId);
    },
    resetRun(runId) {
      const run = manager.getRun(runId);
      return run ? manager.reset(runId, run.personaId) : false;
    },
    placePage(runId, userId, page) {
      const store = storeOf(runId);
      store?.placePage(userId, page);
      return store !== undefined;
    },
    listen: (port) => listenOnLoopback(port, handle, graphError(503, "ServiceUnavailable", "The notes mock failed.")),
    describe: describeNotesMock,
    requestLog: (runId) => [...(extras.get(runId)?.log ?? [])],
    statusView(runId) {
      const requestCounts: Record<string, number> = {};
      for (const entry of extras.get(runId)?.log ?? []) {
        const key = `${entry.operation}:${entry.outcome}`;
        requestCounts[key] = (requestCounts[key] ?? 0) + 1;
      }
      const counts = storeOf(runId)?.counts();
      return { runId, faultMode: manager.getRun(runId)?.faultMode ?? "none", requestCounts, notebookCount: counts?.notebookCount ?? 0, pageCount: counts?.pageCount ?? 0 };
    },
    seedSummary(runId) {
      const store = storeOf(runId);
      return store ? { packVersion: store.seedPackVersion, ...store.counts() } : undefined;
    },
  };
}
