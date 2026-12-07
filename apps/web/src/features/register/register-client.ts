// The register screens' client (F-014 FR-001, NFR-INT-06; contract register-bff.openapi.yaml).
// - It calls only the backend-for-frontend's register doors, by a path on the app's own origin; there is no direct call.
// - Every request carries the user's token and a new X-Request-Id, as F-013's records client does.
// - Search is a POST with the keyword in the body, so a name typed as a keyword stays out of the address (BE-20).
// - A failure becomes F-013's RecordsProblem, read from the problem's type, so every screen shows F-013's messages.
// - A write carries the action's Idempotency-Key (one per user action, reused by its retries) and, for a change of a
//   record already read, its version as If-Match.
import { newRequestId } from "../../shared/request-id";
import { problemFromReply, RecordsProblem, type WriteAction } from "../../shared/records/records-client";
import type { components } from "./register-types";

type Schemas = components["schemas"];
export type StakeholderCard = Schemas["StakeholderCard"];
export type StakeholderCardView = Schemas["StakeholderCardView"];
export type CardPage = Schemas["CardPage"];
export type SearchPage = Schemas["SearchPage"];
export type PersonRecordView = Schemas["PersonRecordView"];
export type OrganisationRecordView = Schemas["OrganisationRecordView"];
export type ReferenceValuePage = Schemas["ReferenceValuePage"];
export type TreeView = Schemas["TreeView"];
export type LinkedLists = Schemas["LinkedLists"];
export type LinkedRecord = Schemas["LinkedRecord"];
export type RoleSeen = Schemas["RoleSeen"];
export type OwnersSection = Schemas["OwnersSection"];
export type OwnerAssignment = Schemas["OwnerAssignment"];
export type PersonCreate = Schemas["PersonCreate"];
export type PersonChange = Schemas["PersonChange"];
export type OrganisationCreate = Schemas["OrganisationCreate"];
export type DuplicateCheckRequest = Schemas["DuplicateCheckRequest"];
export type DuplicateCheckResult = Schemas["DuplicateCheckResult"];
export type DuplicateMatch = Schemas["DuplicateMatch"];
export type ReferenceValue = Schemas["ReferenceValue"];
export type OrganisationTypeCounts = Schemas["OrganisationTypeCounts"];

/** The register's reference lists, as the contract names them in the address. */
export type ReferenceList = "stakeholder-group" | "role" | "category" | "organisation-type" | "organisation-status" | "topic";

/** The list door's filters and paging (listStakeholders). Only the ones given are sent. */
export interface StakeholderQuery {
  kind?: "person" | "organisation";
  organisation?: string;
  owner?: string;
  roleSeen?: string;
  status?: string;
  personType?: "external" | "internal";
  includeArchived?: boolean;
  pageSize?: number;
  cursor?: string;
}

/** The search door's body (searchStakeholders). Only the properties given are sent. */
export interface StakeholderSearch {
  keyword: string;
  kind?: "person" | "organisation";
  personType?: "external" | "internal";
  includeArchived?: boolean;
  pageSize?: number;
  cursor?: string;
}

export interface PagingQuery {
  includeArchived?: boolean;
  pageSize?: number;
  cursor?: string;
}

export interface ReferenceQuery {
  includeRetired?: boolean;
  pageSize?: number;
  cursor?: string;
}

/** One write to a register door: its path under the register, method, body and the version it changes, if any. */
export interface RegisterWrite {
  method: "POST" | "PUT" | "PATCH";
  /** The path after `/api/v1/register`, for example `/people`. */
  path: string;
  body: unknown;
  ifMatch?: string;
}

export interface RegisterClient {
  listStakeholders: (query: StakeholderQuery) => Promise<CardPage>;
  searchStakeholders: (search: StakeholderSearch) => Promise<SearchPage>;
  getPersonRecord: (id: string) => Promise<PersonRecordView>;
  getOrganisationRecord: (id: string) => Promise<OrganisationRecordView>;
  /** The hover preview card's facts only (F-050 FR-016): `view=card`, so the reply holds nothing the card does not show. */
  getPersonCard: (id: string) => Promise<StakeholderCardView>;
  getOrganisationCard: (id: string) => Promise<StakeholderCardView>;
  listOrganisationPeople: (id: string, query: PagingQuery) => Promise<CardPage>;
  listReferenceValues: (list: ReferenceList, query: ReferenceQuery) => Promise<ReferenceValuePage>;
  getOrganisationTree: (id: string) => Promise<TreeView>;
  /** The counts behind Home's charts, over what the user may open (F-051 FR-041). */
  countsByOrganisationType: () => Promise<OrganisationTypeCounts>;
  /** The likely duplicates the user may open, before a save (FR-008). Changes nothing, so it takes no key. */
  checkDuplicates: (request: DuplicateCheckRequest) => Promise<DuplicateCheckResult>;
  /** A new user action: every retry of it sends the same Idempotency-Key (F-013 FR-024). */
  newWriteAction: () => WriteAction;
  sendWrite: (action: WriteAction, write: RegisterWrite) => Promise<unknown>;
}

export interface RegisterClientOptions {
  getToken: () => Promise<string>;
  /** Called on a 401, so the app can clear its sign-in cache, as F-013's client does. */
  onNotSignedIn?: () => void;
  fetchImpl?: typeof fetch;
}

const BASE = "/api/v1/register";

/** "?a=1&b=2" for the values given, or "" when none is given. A value never goes in the address unasked. */
function queryText(values: Record<string, string | number | boolean | undefined>): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(values)) if (value !== undefined) params.set(name, String(value));
  const text = params.toString();
  return text === "" ? "" : `?${text}`;
}

/** The body with only the properties that have a value: the contract refuses undeclared or empty ones. */
function withoutUndefined<T extends object>(body: T): Partial<T> {
  return Object.fromEntries(Object.entries(body).filter(([, value]) => value !== undefined)) as Partial<T>;
}

export function createRegisterClient(options: RegisterClientOptions): RegisterClient {
  const doFetch = options.fetchImpl ?? fetch;

  // Sends one request to the backend-for-frontend and returns the parsed body, or throws a RecordsProblem.
  async function send(path: string, init: { method: string; headers?: Record<string, string>; body?: unknown }): Promise<unknown> {
    const token = await options.getToken();
    const headers: Record<string, string> = { ...init.headers, Authorization: `Bearer ${token}`, "X-Request-Id": newRequestId() };
    if (init.body !== undefined) headers["Content-Type"] = "application/json";
    let reply: Response;
    try {
      reply = await doFetch(`${BASE}${path}`, { method: init.method, headers, body: init.body === undefined ? undefined : JSON.stringify(init.body) });
    } catch {
      throw new RecordsProblem("no_answer");
    }
    if (!reply.ok) {
      const problem = await problemFromReply(reply);
      if (problem.kind === "not_signed_in") options.onNotSignedIn?.();
      throw problem;
    }
    return reply.json().catch(() => {
      throw new RecordsProblem("unavailable");
    });
  }

  const get = (path: string) => send(path, { method: "GET" });
  const segment = encodeURIComponent;

  return {
    listStakeholders: async (query) => (await get(`/stakeholders${queryText({ ...query })}`)) as CardPage,
    searchStakeholders: async (search) => (await send("/stakeholders/search", { method: "POST", body: withoutUndefined(search) })) as SearchPage,
    getPersonRecord: async (id) => (await get(`/people/${segment(id)}`)) as PersonRecordView,
    getOrganisationRecord: async (id) => (await get(`/organisations/${segment(id)}`)) as OrganisationRecordView,
    getPersonCard: async (id) => (await get(`/people/${segment(id)}${queryText({ view: "card" })}`)) as StakeholderCardView,
    getOrganisationCard: async (id) => (await get(`/organisations/${segment(id)}${queryText({ view: "card" })}`)) as StakeholderCardView,
    listOrganisationPeople: async (id, query) => (await get(`/organisations/${segment(id)}/people${queryText({ ...query })}`)) as CardPage,
    listReferenceValues: async (list, query) => (await get(`/reference-values/${segment(list)}${queryText({ ...query })}`)) as ReferenceValuePage,
    getOrganisationTree: async (id) => (await get(`/organisations/${segment(id)}/tree`)) as TreeView,
    countsByOrganisationType: async () => (await get("/summary/by-organisation-type")) as OrganisationTypeCounts,
    checkDuplicates: async (request) => (await send("/duplicate-check", { method: "POST", body: withoutUndefined(request) })) as DuplicateCheckResult,
    newWriteAction: () => ({ idempotencyKey: crypto.randomUUID() }),
    sendWrite: (action, write) => {
      const headers: Record<string, string> = { "Idempotency-Key": action.idempotencyKey };
      if (write.ifMatch !== undefined) headers["If-Match"] = write.ifMatch;
      return send(write.path, { method: write.method, headers, body: write.body });
    },
  };
}
