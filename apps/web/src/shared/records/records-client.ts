// The web app's client for the record doors (F-013 FR-024, FR-033, NFR-INT-06). Contract:
// specs/013-record-screens-framework/contracts/records-bff.openapi.yaml.
// - It calls only the backend-for-frontend, by a path on the app's own origin; there is no direct call.
// - Every request carries the user's token and a new X-Request-Id, so one request can be followed through the logs.
// - Search is a POST with the keyword in the body, so a name typed as a keyword stays out of the address.
// - A cursor the backend no longer accepts (400 naming `cursor`, after a restart or a changed query) makes the
//   client ask again for page 1, and the result says so, so the list can reset its cursor stack.
// - A failure becomes a `RecordsProblem` whose kind is read from the problem's type, never from its title.
import { newRequestId } from "../request-id";
import type { ProblemKind } from "./problem-messages";
import type { components } from "./records-types";

/** The trust facts of one record view (contract TrustFacts, F-050 CR-F050-02). */
export type TrustFacts = components["schemas"]["TrustFacts"];

export type { ProblemKind };

const problemTypePrefix = "urn:srih:problem:";

const knownKinds: ReadonlySet<string> = new Set<ProblemKind>([
  "bad_request",
  "not_signed_in",
  "not_allowed",
  "not_found",
  "conflict",
  "incomplete_settings",
  "count_limit_reached",
  "throttled",
  "unavailable",
  "log_unavailable",
  "identity_unavailable",
  "outcome_unknown",
]);

/**
 * A record door's failure as the screen needs it: the kind, the field at fault (400 only) and the wait time. `detail` is
 * the reply's own sentence; a screen shows it only when it is one of the sentences that screen knows.
 */
export class RecordsProblem extends Error {
  public constructor(
    public readonly kind: ProblemKind,
    public readonly field?: string,
    public readonly retryAfterSeconds?: number,
    public readonly detail?: string,
    /** The reply's problem type by name, for a screen with words for one that `kind` folds into another. */
    public readonly typeName?: string,
  ) {
    super(kind);
  }
}

export type Sensitivity = string;

/** One record as the backend lets this user see it (contract RecordView). */
export interface RecordView {
  id: string;
  table: string;
  version: string;
  displayName: string | null;
  state: "active" | "archived";
  sensitivity: Sensitivity;
  fields: Record<string, string | number | boolean | null>;
  maskedFields: string[];
  allowedActions: string[];
  /** What the trust strip shows about this record (F-050 CR-F050-02). */
  trust: TrustFacts;
  /** F-034 CR-15: the current name of a code or lookup a field holds, and whether it is retired; left out when there is none. */
  referenceNames?: Partial<Record<"interactionType" | "sentiment" | "category", { name: string; retired: boolean }>>;
}

export interface RecordPage {
  records: RecordView[];
  pageSize: number;
  nextCursor?: string;
  /** F-015: false when the lens read hit its limit, so the list may be short (W-15). Absent when no lens was sent. */
  lensComplete?: boolean;
}

/** The role lens a list or search is asked with (F-015 FR-004): only a group that has a role chosen is present. */
export interface LensParts {
  internalRole?: string;
  externalRole?: string;
}

export interface SearchPage extends RecordPage {
  /** The visible hits of this page only, never a total (F-006 Q7). */
  count: number;
}

export interface ListQuery {
  fields: string[];
  filter?: Record<string, string>;
  sort?: string;
  order?: "asc" | "desc";
  includeArchived?: boolean;
  pageSize?: number;
  cursor?: string;
  lens?: LensParts;
}

export interface SearchQuery {
  keyword: string;
  fields: string[];
  pageSize?: number;
  cursor?: string;
  lens?: LensParts;
}

/** A page, and whether the client had to start again from page 1 because the cursor no longer fitted. */
export interface PageResult<TPage> {
  page: TPage;
  startedAgain: boolean;
}

/** One user action that changes a record. Every retry of the action sends the same Idempotency-Key (FR-024). */
export interface WriteAction {
  readonly idempotencyKey: string;
}

export interface WriteRequest {
  method: "POST" | "PUT" | "PATCH" | "DELETE";
  /** A backend-for-frontend path, starting `/api/`. */
  path: string;
  body: unknown;
  /** The record version the user saw, for a door that checks it (FR-026). */
  ifMatch?: string;
}

/** F-006's `GET /api/v1/me/access` actions, per record-kind class (contract MyAccess): a guide for menus only. */
export interface MyAccessActions {
  /** The user's role ids, as the reply holds them (F-016 UI-05 reads them to choose the restore-list links). */
  roles?: string[];
  actions: Partial<Record<"business" | "report" | "configuration" | "technical", string[]>>;
}

export interface RecordsClient {
  listRecords: (table: string, query: ListQuery) => Promise<PageResult<RecordPage>>;
  /** The actions the user's roles allow somewhere, for the header's quick create (FR-021). */
  getMyAccess: () => Promise<MyAccessActions>;
  getRecord: (table: string, id: string, fields: string[]) => Promise<RecordView>;
  searchRecords: (table: string, query: SearchQuery) => Promise<PageResult<SearchPage>>;
  newWriteAction: () => WriteAction;
  sendWrite: (action: WriteAction, request: WriteRequest) => Promise<unknown>;
}

export interface RecordsClientOptions {
  getToken: () => Promise<string>;
  /** Called on a 401, so the app can clear its sign-in cache, as F-004's client does. */
  onNotSignedIn?: () => void;
  fetchImpl?: typeof fetch;
}

// Used when a reply is not a problem document: the status alone decides, and anything unexpected is `unavailable`.
function kindForStatus(status: number): ProblemKind {
  if (status === 400) return "bad_request";
  if (status === 401) return "not_signed_in";
  if (status === 403) return "not_allowed";
  if (status === 404) return "not_found";
  if (status === 409 || status === 412) return "conflict";
  if (status === 429) return "throttled";
  return "unavailable";
}

/** Reads a failed reply into a `RecordsProblem`. The kind comes from `type`; the title is never read. */
export async function problemFromReply(reply: Response): Promise<RecordsProblem> {
  const retryAfter = Number(reply.headers.get("Retry-After"));
  const retryAfterSeconds = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined;
  const body: unknown = await reply.json().catch(() => undefined);
  if (typeof body !== "object" || body === null || typeof (body as { type?: unknown }).type !== "string") {
    return new RecordsProblem(kindForStatus(reply.status), undefined, retryAfterSeconds);
  }
  const { type, field, detail } = body as { type: string; field?: unknown; detail?: unknown };
  const name = type.startsWith(problemTypePrefix) ? type.slice(problemTypePrefix.length) : "";
  // A type the web app does not know is treated as `unavailable`: nothing is shown as loaded or saved.
  const kind: ProblemKind = knownKinds.has(name) ? (name as ProblemKind) : "unavailable";
  return new RecordsProblem(kind, typeof field === "string" ? field : undefined, retryAfterSeconds, typeof detail === "string" ? detail : undefined, name || undefined);
}

function listAddress(table: string, query: ListQuery): string {
  const params = new URLSearchParams();
  params.set("fields", query.fields.join(","));
  for (const [field, value] of Object.entries(query.filter ?? {})) params.set(`filter[${field}]`, value);
  if (query.sort !== undefined) params.set("sort", query.sort);
  if (query.order !== undefined) params.set("order", query.order);
  if (query.includeArchived === true) params.set("includeArchived", "true");
  if (query.pageSize !== undefined) params.set("pageSize", String(query.pageSize));
  if (query.cursor !== undefined) params.set("cursor", query.cursor);
  if (query.lens?.internalRole !== undefined) params.set("internalRole", query.lens.internalRole);
  if (query.lens?.externalRole !== undefined) params.set("externalRole", query.lens.externalRole);
  return `/api/v1/records/${encodeURIComponent(table)}?${params.toString()}`;
}

function isCursorRefused(problem: unknown): boolean {
  return problem instanceof RecordsProblem && problem.kind === "bad_request" && problem.field === "cursor";
}

export function createRecordsClient(options: RecordsClientOptions): RecordsClient {
  const doFetch = options.fetchImpl ?? fetch;

  // Sends one request to the backend-for-frontend and returns the parsed body, or throws a RecordsProblem.
  async function send(path: string, init: { method: string; headers?: Record<string, string>; body?: string }) {
    const token = await options.getToken();
    const headers: Record<string, string> = {
      ...init.headers,
      Authorization: `Bearer ${token}`,
      "X-Request-Id": newRequestId(),
    };
    if (init.body !== undefined) headers["Content-Type"] = "application/json";
    let reply: Response;
    try {
      reply = await doFetch(path, { method: init.method, headers, body: init.body });
    } catch {
      throw new RecordsProblem("no_answer");
    }
    if (!reply.ok) {
      const problem = await problemFromReply(reply);
      if (problem.kind === "not_signed_in") options.onNotSignedIn?.();
      throw problem;
    }
    return (await reply.json().catch(() => {
      throw new RecordsProblem("unavailable");
    })) as unknown;
  }

  // Runs a paged request; if the backend refuses its cursor, runs it once more without the cursor (page 1).
  async function withPageOneOnStaleCursor<TPage>(
    cursor: string | undefined,
    request: (cursor: string | undefined) => Promise<TPage>,
  ): Promise<PageResult<TPage>> {
    try {
      return { page: await request(cursor), startedAgain: false };
    } catch (problem) {
      if (cursor === undefined || !isCursorRefused(problem)) throw problem;
      return { page: await request(undefined), startedAgain: true };
    }
  }

  function listRecords(table: string, query: ListQuery): Promise<PageResult<RecordPage>> {
    return withPageOneOnStaleCursor(query.cursor, async (cursor) =>
      (await send(listAddress(table, { ...query, cursor }), { method: "GET" })) as RecordPage,
    );
  }

  async function getRecord(table: string, id: string, fields: string[]): Promise<RecordView> {
    const params = new URLSearchParams({ fields: fields.join(",") });
    const path = `/api/v1/records/${encodeURIComponent(table)}/${encodeURIComponent(id)}?${params.toString()}`;
    return (await send(path, { method: "GET" })) as RecordView;
  }

  function searchRecords(table: string, query: SearchQuery): Promise<PageResult<SearchPage>> {
    return withPageOneOnStaleCursor(query.cursor, async (cursor) => {
      // Only the properties the contract's SearchRequest allows, and no cursor property when there is none.
      const body: SearchQuery = { keyword: query.keyword, fields: query.fields };
      if (query.lens !== undefined && (query.lens.internalRole !== undefined || query.lens.externalRole !== undefined)) body.lens = query.lens;
      if (query.pageSize !== undefined) body.pageSize = query.pageSize;
      if (cursor !== undefined) body.cursor = cursor;
      const path = `/api/v1/records/${encodeURIComponent(table)}/search`;
      return (await send(path, { method: "POST", body: JSON.stringify(body) })) as SearchPage;
    });
  }

  async function getMyAccess(): Promise<MyAccessActions> {
    const body = (await send("/api/v1/me/access", { method: "GET" })) as Partial<MyAccessActions>;
    // A reply without actions allows nothing: the quick create stays hidden.
    return {
      roles: Array.isArray(body?.roles) ? body.roles : [],
      actions: typeof body?.actions === "object" && body.actions !== null ? body.actions : {},
    };
  }

  function newWriteAction(): WriteAction {
    return { idempotencyKey: crypto.randomUUID() };
  }

  async function sendWrite(action: WriteAction, request: WriteRequest): Promise<unknown> {
    // A path on the app's own origin only: "/api/..." and not "//host/...", which a browser reads as another host.
    if (!request.path.startsWith("/api/") || request.path.startsWith("//")) {
      throw new Error("A write goes only to the backend-for-frontend.");
    }
    const headers: Record<string, string> = { "Idempotency-Key": action.idempotencyKey };
    if (request.ifMatch !== undefined) headers["If-Match"] = request.ifMatch;
    return send(request.path, { method: request.method, headers, body: JSON.stringify(request.body) });
  }

  return { listRecords, getRecord, searchRecords, getMyAccess, newWriteAction, sendWrite };
}
