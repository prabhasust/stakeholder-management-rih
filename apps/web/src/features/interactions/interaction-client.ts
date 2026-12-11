// The interaction screens' client (F-016 contracts/interaction-bff.openapi.yaml; NFR-INT-06). It calls only the
// backend-for-frontend, on the app's own origin, with the user's token and a new X-Request-Id on every request.
//
// - The timeline calls are the shared block's client, so the record page and the block make the same call the same way.
// - `getInteraction` reads one interaction's page; `sendWrite` creates or changes one with an Idempotency-Key (and
//   If-Match on a change), as F-013's and F-014's clients do. A new user action gets a new key; its retries reuse it.
// - A failure is thrown as the records client's `RecordsProblem`, whose kind comes from the problem's type.
// - `getInteractionSource` and `listSourceDocuments` are the two source reads.
import { newRequestId } from "../../shared/request-id";
import { problemFromReply, RecordsProblem, type ProblemKind, type WriteAction } from "../../shared/records/records-client";
import { createTimelineClient, type TimelineClient, type TimelineClientOptions } from "../../shared/timeline/timeline-client";
import type { components } from "./interaction-types";
import type { components as captureComponents } from "../capture/capture-types";

type Schemas = components["schemas"];
export type InteractionDocumentList = captureComponents["schemas"]["InteractionDocumentList"];
export type TimelinePage = Schemas["TimelinePage"];
export type TimelineEntry = Schemas["TimelineEntry"];
export type TimelineQuery = Schemas["TimelineQuery"];
export type InteractionView = Schemas["InteractionView"];
export type InteractionCreate = Schemas["InteractionCreate"];
export type InteractionChange = Schemas["InteractionChange"];
export type SourceView = Schemas["SourceView"];
export type SourceDocumentPage = Schemas["SourceDocumentPage"];
export type Removal = Schemas["Removal"];
export type RemovedInteraction = Schemas["RemovedInteraction"];
export type RemovedInteractionPage = Schemas["RemovedInteractionPage"];
export type InteractionTypeList = Schemas["InteractionTypeList"];

/** One write: a create (POST) or a change (PATCH) of the interaction `id`, on the version the page read. */
export type InteractionWrite =
  | { method: "POST"; body: InteractionCreate }
  | { method: "PATCH"; id: string; ifMatch: string; body: InteractionChange };

/** F-015 `listRoleSuggestions`' reply (role-lens contract RoleSuggestionList): the suggestions shown to a draft's owner. */
export interface RoleSuggestionList {
  suggestions: Array<{
    suggestionId: string;
    person: { id: string; displayName: string; organisationName: string | null; personType: "external" | "internal" };
    /** The suggested role, or null when F-016 FR-015 would not allow it for this person. */
    role: { id: string; name: string; retired: boolean } | null;
  }>;
  more: boolean;
}

export interface InteractionClient extends TimelineClient {
  /** F-015: the role suggestions shown in the form of a draft. */
  listRoleSuggestions: (id: string) => Promise<RoleSuggestionList>;
  getInteraction: (id: string) => Promise<InteractionView>;
  /** A new user action: every retry of it sends the same Idempotency-Key. */
  newWriteAction: () => WriteAction;
  sendWrite: (action: WriteAction, write: InteractionWrite) => Promise<{ id: string; version: string }>;
  /** The owner confirms a draft, on the version the page read. */
  confirmInteraction: (action: WriteAction, id: string, ifMatch: string) => Promise<{ id: string; version: string }>;
  /** "View source": the header of the email or document the interaction was made from, as the signed-in user may open it. */
  getInteractionSource: (id: string) => Promise<SourceView>;
  /** F-018: the documents of one interaction that the user may open. */
  listInteractionDocuments: (id: string) => Promise<InteractionDocumentList>;
  /** The interaction types the user may pick (FR-026). */
  listInteractionTypes: () => Promise<InteractionTypeList>;
  /** The documents the user may open, to choose a source from. */
  listSourceDocuments: () => Promise<SourceDocumentPage>;
  /** Archive or soft delete, on the version the page read (FR-035). */
  removeInteraction: (action: WriteAction, id: string, ifMatch: string, removal: Removal) => Promise<{ id: string; version: string }>;
  /**
   * Bring a removed interaction back. The restore list gives no version (a removed interaction has no page to read one
   * from), so none is sent and the backend uses the version it reads.
   */
  restoreInteraction: (action: WriteAction, id: string) => Promise<{ id: string; version: string }>;
  /** One page of the removed interactions of one kind, for the holder of that kind's right. */
  listRemovedInteractions: (removal: Removal, cursor?: string, lens?: { internalRole?: string; externalRole?: string }) => Promise<RemovedInteractionPage>;
}

export type InteractionClientOptions = TimelineClientOptions;

/** The longest subject the doors take (contract InteractionCreate `subject`). */
export const MAX_SUBJECT_LENGTH = 200;

/** True when the hub may already have made the change: the next try must send the same Idempotency-Key (FR-017). */
export const mayHaveBeenApplied = (kind: ProblemKind) => kind === "unavailable" || kind === "outcome_unknown" || kind === "no_answer";

const BASE = "/api/v1/interactions";

export function createInteractionClient(options: InteractionClientOptions): InteractionClient {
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

  return {
    ...createTimelineClient(options),
    listRoleSuggestions: async (id) => (await send(`/${encodeURIComponent(id)}/role-suggestions`, { method: "GET" })) as RoleSuggestionList,
    getInteraction: async (id) => (await send(`/${encodeURIComponent(id)}`, { method: "GET" })) as InteractionView,
    newWriteAction: () => ({ idempotencyKey: crypto.randomUUID() }),
    sendWrite: async (action, write) => {
      const headers: Record<string, string> = { "Idempotency-Key": action.idempotencyKey };
      if (write.method === "PATCH") headers["If-Match"] = write.ifMatch;
      const path = write.method === "PATCH" ? `/${encodeURIComponent(write.id)}` : "";
      return (await send(path, { method: write.method, headers, body: write.body })) as { id: string; version: string };
    },
    getInteractionSource: async (id) => (await send(`/${encodeURIComponent(id)}/source`, { method: "GET" })) as SourceView,
    listInteractionDocuments: async (id) =>
      (await send(`/${encodeURIComponent(id)}/documents`, { method: "GET" })) as InteractionDocumentList,
    listSourceDocuments: async () => (await send("/source-documents",{ method: "GET" })) as SourceDocumentPage,
    listInteractionTypes: async () => (await send("/types", { method: "GET" })) as InteractionTypeList,
    removeInteraction: async (action, id, ifMatch, removal) =>
      (await send(`/${encodeURIComponent(id)}/removal`, { method: "POST", headers: { "Idempotency-Key": action.idempotencyKey, "If-Match": ifMatch }, body: { removal } })) as { id: string; version: string },
    restoreInteraction: async (action, id) =>
      (await send(`/${encodeURIComponent(id)}/restore`, { method: "POST", headers: { "Idempotency-Key": action.idempotencyKey } })) as { id: string; version: string },
    listRemovedInteractions: async (removal, cursor, lens) => {
      const roles = Object.entries(lens ?? {}).map(([name, id]) => `&${name}=${encodeURIComponent(id)}`).join("");
      return (await send(`/removed?removal=${removal}&pageSize=100${cursor === undefined ? "" : `&cursor=${encodeURIComponent(cursor)}`}${roles}`, { method: "GET" })) as RemovedInteractionPage;
    },
    confirmInteraction: async (action, id, ifMatch) =>
      (await send(`/${encodeURIComponent(id)}/confirm`, { method: "POST", headers: { "Idempotency-Key": action.idempotencyKey, "If-Match": ifMatch } })) as { id: string; version: string },
  };
}
