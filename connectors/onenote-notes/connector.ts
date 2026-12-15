// CON-06, the OneNote notes connector: NotesPort over Microsoft Graph (FR-017, FR-020, FR-035, FR-036, FR-038, FR-042;
// S/contracts/notes-workbooks-ports.md). T061 builds the read path: the notebooks the signed-in user owns, their
// sections and pages, and one page's text. Every call goes: refuse the caller and the inputs (mode and location are
// refused by the factory) -> the Graph requests -> each reply checked against the contract -> the owned check -> the one
// mapping to hub names. A failure at any step becomes a ConnectorResult with a shared category.
//
// Read only, on purpose: no method creates, changes, moves or deletes (MS-33). The connector keeps no copy of a page
// between calls and writes no page content to any log (FR-042). Each request goes through the shared `CallGuard` (T092):
// the per-user limiter, then the breaker, then the attempts, each cut off at 8 seconds and repeated twice at most for a
// throttled, unavailable or timed-out answer, never sooner than `Retry-After`. `health()` is a TLS connect and the breaker.
// The connector sends no request body, so the data-class filter has nothing to run on here (FR-040 is CON-07's).
import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";
import type { CircuitBreakerState } from "../shared/circuit-breaker";
import { CallGuard } from "../shared/call-guard";
import { createPayloadFreeDiagnostic } from "../shared/request-context";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../shared/result";
import { checkReply, GraphClient } from "./graph-client";
import { isOwned, parsesAsHtml, toNotebook, toPageContent, toPageSummary, toSection, type GraphNotebook, type GraphPage, type GraphSection } from "./mapping";
import {
  NOTES_PORT_CAPABILITIES,
  type CallContext, type HealthReport, type Notebook, type NotesCapability, type NotesPort, type PageContent, type PageListing, type Section,
} from "./port";
import type { NotesSettings } from "./settings";
import { asFailure, failureOfReply, isFailure, makeFailure, type NotesFailure } from "./vendor-errors";

const TARGET = "CON-06";
const MAX_TOKEN_LENGTH = 8_192;
const MAX_REF_LENGTH = 512;
/** What the notes connector may carry. It only reads, so nothing is filtered; the shared limiter needs the list. */
const NOTES_DATA_CLASSES = ["general", "general-personal"];
/** What `client-request-id` may hold (contract: at most 64 characters); another value is replaced by a new UUID. */
const REQUEST_ID = /^[A-Za-z0-9-]{1,64}$/;
/** A listing is read at most this many Graph pages deep (port contract: `listNotebooks` follows `@odata.nextLink`, at most 10). */
const MAX_LIST_PAGES = 10;
const PAGES_PER_REQUEST = 100;

// The query values the contract fixes for each operation.
const NOTEBOOK_SELECT = "id,displayName,userRole,lastModifiedDateTime";
const SECTION_SELECT = "id,displayName";
const PAGE_SELECT = "id,title,lastModifiedDateTime";
const PAGE_EXPAND = "parentNotebook($select=id,userRole)";

/** What one call notes while it runs, for its diagnostic. */
interface CallNotes {
  requestIdentifier: string;
  /** The requests repeated during the call. */
  retryCount: number;
}

interface Collection<T> { value: T[]; "@odata.nextLink"?: string }

export class OnenoteNotesConnector implements NotesPort {
  /** The Graph client. Public so a test harness can watch requests leave; nothing else uses it. */
  public readonly client: GraphClient;
  /** The limiter, breaker and attempts of every request; it holds counts and the breaker state only. */
  private readonly guard: CallGuard;

  public constructor(private readonly settings: NotesSettings) {
    this.client = new GraphClient(settings);
    this.guard = new CallGuard(settings.limits, settings.requestLimit, settings.processingLocation, NOTES_DATA_CLASSES, (error) => (isFailure(error) ? error.category : undefined));
  }

  /** The content ceiling in force (never above 4,194,304 bytes). */
  public get pageCeilingBytes(): number {
    return this.settings.pageCeilingBytes;
  }

  public async listOwnNotebooks(context: CallContext): Promise<ConnectorResult<Notebook[]>> {
    return this.run("listOwnNotebooks", context, async (notes) => {
      this.refuseCaller(context);
      return (await this.ownedNotebooks(context, notes)).map(toNotebook);
    });
  }

  public async listSections(context: CallContext, notebookRef: string): Promise<ConnectorResult<Section[]>> {
    return this.run("listSections", context, async (notes) => {
      this.refuseCaller(context);
      this.refuseReference(notebookRef, "notebookRef");
      // A notebook not owned is not told apart from a missing one: both are not_found.
      const owned = await this.ownedNotebooks(context, notes);
      if (!owned.some((notebook) => notebook.id === notebookRef)) throw makeFailure("not_found");
      const sections = await this.getAll<GraphSection>(context, notes, "listSections", `/me/onenote/notebooks/${encodeURIComponent(notebookRef)}/sections`, { $select: SECTION_SELECT });
      return uniqueBy(sections, (section) => section.id).map(toSection);
    });
  }

  public async listPages(context: CallContext, sectionRef: string, cursor?: string): Promise<ConnectorResult<PageListing>> {
    return this.run("listPages", context, async (notes) => {
      this.refuseCaller(context);
      this.refuseReference(sectionRef, "sectionRef");
      // The cursor is the number of pages already read: only digits, and short.
      if (cursor !== undefined && !(typeof cursor === "string" && /^\d{1,9}$/.test(cursor))) throw makeFailure("bad_data", { fieldName: "cursor" });
      const skip = cursor === undefined ? 0 : Number(cursor);
      const reply = await this.get<Collection<GraphPage>>(context, notes, "listPages", `/me/onenote/sections/${encodeURIComponent(sectionRef)}/pages`, {
        $select: PAGE_SELECT, $expand: PAGE_EXPAND, $top: String(PAGES_PER_REQUEST), $skip: String(skip),
      });
      // One page of a notebook not owned makes the whole listing not_found (nothing is passed on).
      if (reply.value.some((page) => !isOwned(page.parentNotebook.userRole))) throw makeFailure("not_found");
      const listing: PageListing = { pages: uniqueBy(reply.value, (page) => page.id).map(toPageSummary) };
      if (reply["@odata.nextLink"]) listing.nextCursor = String(skip + PAGES_PER_REQUEST);
      return listing;
    });
  }

  public async readPage(context: CallContext, pageRef: string): Promise<ConnectorResult<PageContent>> {
    return this.run("readPage", context, async (notes) => {
      this.refuseCaller(context);
      this.refuseReference(pageRef, "pageRef");
      const page = await this.get<GraphPage>(context, notes, "getPage", `/me/onenote/pages/${encodeURIComponent(pageRef)}`, { $select: PAGE_SELECT, $expand: PAGE_EXPAND });
      // The owned check comes first: the content of a page not owned is never requested.
      if (!isOwned(page.parentNotebook.userRole)) throw makeFailure("not_found");
      const html = await this.getHtml(context, notes, `/me/onenote/pages/${encodeURIComponent(pageRef)}/content`);
      if (!parsesAsHtml(html)) throw makeFailure("bad_data");
      return toPageContent(page, html);
    });
  }

  /**
   * Available when a TLS connection to the configured address is made and the breaker lets calls through. No token is
   * sent and no notebook is read; the answer is a value, never a failure.
   */
  public async health(): Promise<HealthReport> {
    // canPass first: a breaker whose open period has ended closes here, as it would for the next call.
    const passes = this.guard.canPass();
    const reachable = await this.client.canConnect(this.settings.limits.attemptTimeoutMilliseconds);
    return { state: reachable && passes ? "available" : "unavailable", breaker: this.guard.state() };
  }

  /**
   * Test-only state report (T-STL-01): what the connector holds between calls. Only the breaker state and the limiter
   * counts, keyed by user reference; never a page, a notebook, a token or a reference.
   */
  public stateReport(): { breaker: CircuitBreakerState; limiterCounts: Record<string, number> } {
    return { breaker: this.guard.state(), limiterCounts: this.guard.limiterCounts() };
  }

  public capabilities(): readonly NotesCapability[] {
    return [...NOTES_PORT_CAPABILITIES];
  }

  /**
   * Runs one operation, turns what it returns or throws into a ConnectorResult, and sends one payload-free diagnostic:
   * target, operation, outcome (`success` or the category), duration, retries and the request id (FR-042).
   */
  private async run<T>(operation: string, context: CallContext, step: (notes: CallNotes) => Promise<T>): Promise<ConnectorResult<T>> {
    const started = performance.now();
    const notes: CallNotes = { requestIdentifier: requestIdentifierOf(context), retryCount: 0 };
    let result: ConnectorResult<T>;
    try {
      const value = await step(notes);
      result = createSuccessResult({ operation, value, durationMilliseconds: performance.now() - started, retryCount: notes.retryCount });
    } catch (error) {
      const failure = asFailure(error);
      result = createFailureResult({
        operation, category: failure.category, durationMilliseconds: performance.now() - started, retryCount: notes.retryCount,
        retryAfterMilliseconds: failure.retryAfterMilliseconds, fieldName: failure.fieldName, ruleId: failure.ruleId,
      });
    }
    this.settings.onDiagnostic?.(createPayloadFreeDiagnostic({
      target: TARGET,
      operation,
      outcome: result.status === "success" ? "success" : result.error.category,
      durationMilliseconds: result.durationMilliseconds,
      retryCount: notes.retryCount,
      omittedFieldNames: [],
      requestIdentifier: notes.requestIdentifier,
      correlationIdentifier: context?.requestContext?.correlationIdentifier,
    }));
    return result;
  }

  /** Only a signed-in user with their own token may read notes (FR-035): a service identity is refused. */
  private refuseCaller(context: CallContext): void {
    const token = context?.userToken;
    if (context?.identity?.kind !== "signed-in" || !token || token.length > MAX_TOKEN_LENGTH) throw makeFailure("unauthorised");
  }

  /** A reference that does not fit the port is refused before any request, naming the field and never its value. */
  private refuseReference(reference: unknown, fieldName: string): void {
    if (typeof reference !== "string" || reference.length < 1 || reference.length > MAX_REF_LENGTH) throw makeFailure("bad_data", { fieldName });
  }

  /** The Graph notebooks the user owns (A-04): a notebook shared with them is dropped here and goes no further. */
  private async ownedNotebooks(context: CallContext, notes: CallNotes): Promise<GraphNotebook[]> {
    const all = await this.getAll<GraphNotebook>(context, notes, "listNotebooks", "/me/onenote/notebooks", { $select: NOTEBOOK_SELECT });
    return uniqueBy(all, (notebook) => notebook.id).filter((notebook) => isOwned(notebook.userRole));
  }

  /** Sends one GET and returns its body checked against the contract, or throws the failure the reply stands for. */
  private async get<T>(context: CallContext, notes: CallNotes, operationId: string, path: string, query?: Record<string, string>): Promise<T> {
    const reply = await this.guarded(context, notes, () => this.client.send({
      method: "GET", path, query, token: context.userToken, tokenKind: "delegated", expect: "json",
      requestIdentifier: notes.requestIdentifier, attemptTimeoutMilliseconds: this.settings.limits.attemptTimeoutMilliseconds,
    }));
    const failure = failureOfReply(reply);
    if (failure) throw failure;
    return checkReply(operationId, reply.status, reply.body) as T;
  }

  /**
   * One request through the framework rules: the per-user limiter first (a held-back request never reaches Graph), then the
   * breaker and the attempts. A throttled or unavailable reply is thrown here so the attempt is repeated; any other reply
   * is the answer.
   */
  private async guarded<R extends { status: number; headers: Record<string, string | string[] | undefined> }>(context: CallContext, notes: CallNotes, send: () => Promise<R>): Promise<R> {
    const wait = this.guard.overLimitWait(context.identity.reference);
    if (wait !== undefined) throw makeFailure("throttled", { retryAfterMilliseconds: wait });
    return this.guard.guarded(async () => {
      const sent = await send();
      const failure: NotesFailure | undefined = failureOfReply(sent);
      if (failure?.retryable) throw failure;
      return sent;
    }, notes, () => makeFailure("unavailable"));
  }

  /** Reads a collection, following `@odata.nextLink` at most ten times; a link to another address is refused. */
  private async getAll<T>(context: CallContext, notes: CallNotes, operationId: string, path: string, query: Record<string, string>): Promise<T[]> {
    const items: T[] = [];
    let next: { path: string; query: Record<string, string> } | undefined = { path, query };
    for (let read = 0; next && read < MAX_LIST_PAGES; read += 1) {
      const reply: Collection<T> = await this.get<Collection<T>>(context, notes, operationId, next.path, next.query);
      items.push(...reply.value);
      next = reply["@odata.nextLink"] ? this.followLink(reply["@odata.nextLink"], path, query) : undefined;
    }
    return items;
  }

  /** The next request for a link: same path, the link's own query values (the link's address is never fetched as given). */
  private followLink(link: string, path: string, query: Record<string, string>): { path: string; query: Record<string, string> } {
    let address: URL;
    try {
      address = new URL(link);
    } catch {
      throw makeFailure("bad_data");
    }
    return { path, query: { ...query, ...Object.fromEntries(address.searchParams) } };
  }

  /** Reads a page's HTML, cut off at the ceiling (`too_large`). */
  private async getHtml(context: CallContext, notes: CallNotes, path: string): Promise<string> {
    const reply = await this.guarded(context, notes, () => this.client.send({
      method: "GET", path, token: context.userToken, tokenKind: "delegated", expect: "html", maxHtmlBytes: this.settings.pageCeilingBytes,
      requestIdentifier: notes.requestIdentifier, attemptTimeoutMilliseconds: this.settings.limits.attemptTimeoutMilliseconds,
    }));
    const failure = failureOfReply(reply);
    if (failure) throw failure;
    if (typeof reply.html !== "string") throw makeFailure("bad_data");
    return reply.html;
  }
}

/** Keeps the first of each key, so a row Graph lists twice is passed on once (duplicate mode). */
function uniqueBy<T>(items: readonly T[], keyOf: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = keyOf(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** The caller's request id when it fits `client-request-id`; otherwise a new one, so the call can still be traced. */
function requestIdentifierOf(context: CallContext | undefined): string {
  const given = context?.requestContext?.requestIdentifier;
  return typeof given === "string" && REQUEST_ID.test(given) ? given : randomUUID();
}
