// The capture screens' client (F-018 contracts/capture-bff.openapi.yaml; NFR-INT-06). It calls only the
// backend-for-frontend, as every feature client does (`backendDoor`), so a failure is the records client's
// `RecordsProblem`. For capture, the problem's `field` names the reason of a refusal (item_closed, source_gone and so
// on); a "conflict" with no field is a stale version (412).
import { backendDoor, queryText, type BackendDoorOptions } from "../../shared/records/backend-door";
import type { WriteAction } from "../../shared/records/records-client";
import type { components as AiComponents } from "./ai/ai-capture-types";
import type { components } from "./capture-types";

type Schemas = components["schemas"];
type AiSchemas = AiComponents["schemas"];
export type CaptureSettings = Schemas["CaptureSettings"];
export type CalendarMatching = Schemas["CalendarMatching"];
export type CaptureItemSummary = Schemas["CaptureItemSummary"];
export type CaptureItemPage = Schemas["CaptureItemPage"];
export type CaptureCount = Schemas["CaptureCount"];
export type CaptureReviewView = Schemas["CaptureReview"];
export type CaptureSourceView = Schemas["CaptureSource"];
export type ProposedPerson = Schemas["ProposedPerson"];
export type ProposedAttachment = Schemas["ProposedAttachment"];
export type ConfirmRequest = Schemas["ConfirmRequest"];
export type ConfirmResult = Schemas["ConfirmResult"];
export type MatchingRun = Schemas["MatchingRun"];
export type AttachmentStatusList = Schemas["AttachmentStatusList"];
export type SaveResult = Schemas["SaveResult"];
export type CaptureRate = Schemas["CaptureRate"];
// F-020: the AI proposal of one item (ai-capture-bff.openapi.yaml). Its own generated file, as the contract is its own.
export type CaptureProposalView = AiSchemas["CaptureProposalView"];
export type ProposedValue = AiSchemas["ProposedValue"];
export type ConfirmAiPart = AiSchemas["ConfirmAiPart"];
/** F-018's confirm request with the optional `ai` part F-020 adds (CR-F020-03). */
export type ConfirmWithAi = ConfirmRequest & { ai?: ConfirmAiPart };

export interface CaptureClient {
  getSettings: () => Promise<CaptureSettings>;
  getCalendarMatching: () => Promise<CalendarMatching>;
  setCalendarMatching: (action: WriteAction, state: CalendarMatching["state"]) => Promise<CalendarMatching>;
  runMatching: () => Promise<MatchingRun>;
  retryWaitingAttachments: () => Promise<unknown>;
  /** F-020: finishes the second phase of the user's confirms (their commitments and log outcomes). Part of the session tick. */
  finishFollowUps: () => Promise<unknown>;
  /** The user's own files of one interaction that are not stored. */
  getAttachmentStatus: (interactionId: string) => Promise<AttachmentStatusList>;
  /** Pasted or typed notes as one new item. */
  addNotes: (action: WriteAction, text: string) => Promise<SaveResult>;
  /** The user's own figures; with no days, the usual period. */
  getRate: (from?: string, to?: string) => Promise<CaptureRate>;
  listItems: (cursor?: string) => Promise<CaptureItemPage>;
  getCount: () => Promise<CaptureCount>;
  openItem: (id: string) => Promise<CaptureReviewView>;
  getSource: (id: string) => Promise<CaptureSourceView>;
  /** F-020: asks for the item's AI proposal. Each call is its own request, so each has a new key. */
  requestProposal: (id: string) => Promise<CaptureProposalView>;
  /** `version` is the one the review returned (If-Match). */
  confirmItem: (action: WriteAction, id: string, version: string, body: ConfirmWithAi) => Promise<ConfirmResult>;
  dismissItem: (action: WriteAction, id: string, version: string) => Promise<unknown>;
}

export function createCaptureClient(signIn: BackendDoorOptions): CaptureClient {
  const send = backendDoor("/api/v1/capture", signIn);
  const get = <Reply>(path: string) => send(path, { method: "GET" }) as Promise<Reply>;
  const post = <Reply>(path: string) => send(path, { method: "POST" }) as Promise<Reply>;
  // The session tick's two requests are each a new action, so each is sent with a new key.
  const tickPost = <Reply>(path: string) =>
    send(path, { method: "POST", headers: { "Idempotency-Key": crypto.randomUUID() } }) as Promise<Reply>;
  const itemPath =(id: string, part: string) => `/items/${encodeURIComponent(id)}/${part}`;
  const changeHeaders = (action: WriteAction, version: string) => ({ "Idempotency-Key": action.idempotencyKey, "If-Match": version });
  return {
    getSettings: () => get("/settings"),
    getCalendarMatching: () => get("/calendar-matching"),
    setCalendarMatching: (action, state) =>
      send("/calendar-matching", { method: "PUT", headers: { "Idempotency-Key": action.idempotencyKey }, body: { state } }) as Promise<CalendarMatching>,
    runMatching: () => tickPost("/calendar-matching/runs"),
    retryWaitingAttachments: () => tickPost("/waiting-attachments/retries"),
    finishFollowUps: () => tickPost("/ai-follow-ups/runs"),
    getAttachmentStatus: (interactionId) => get(`/interactions/${encodeURIComponent(interactionId)}/attachment-status`),
    addNotes: (action, text) =>
      send("/notes", { method: "POST", headers: { "Idempotency-Key": action.idempotencyKey }, body: { text } }) as Promise<SaveResult>,
    getRate: (from, to) => get(`/rate${queryText({ from, to })}`),
    listItems: (cursor) => get(`/items${queryText({ pageSize: 25, cursor })}`),
    getCount: () => get("/items/count"),
    openItem: (id) => post(itemPath(id, "review")),
    getSource: (id) => get(itemPath(id, "source")),
    requestProposal: (id) => tickPost(itemPath(id, "proposal")),
    confirmItem: (action, id, version, body) =>
      send(itemPath(id, "confirm"), { method: "POST", headers: changeHeaders(action, version), body }) as Promise<ConfirmResult>,
    dismissItem: (action, id, version) => send(itemPath(id, "dismiss"), { method: "POST", headers: changeHeaders(action, version) }),
  };
}
