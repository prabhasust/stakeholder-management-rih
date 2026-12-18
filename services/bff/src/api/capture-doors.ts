// The capture routes and the doors that read (contracts/capture-bff.openapi.yaml; FR-040). The server asks
// `captureRouteOf` which door a request is, and `serveCaptureDoor` runs it.
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import { currentDecision } from "../capture/calendar-matching";
import { asOneCaptureRead } from "../capture/capture-logging";
import { endsBeforeItStarts, isTooLong, periodAsked, rateOf } from "../capture/capture-rate";
import { sessionTickMinutes } from "../capture/capture-settings";
import { countNewItems, readInboxPage } from "../capture/inbox-list";
import { attachmentStatusOf, documentsOf } from "../capture/interaction-attachments";
import { proposalFor } from "../capture/ai/proposal-door";
import { openItem } from "../capture/item-review";
import { viewItemSource } from "../capture/item-source";
import { isRemoved } from "../interactions/interaction-view";
import { createRegisterReader, type RegisterReader } from "../register/register-reads";
import { TimelineReadFailure } from "../timeline/entry-kinds";
import {
  asCaptureUser, UUID, type CaptureDoor, type CaptureDoorCall, type CaptureDoorServices, type CaptureOperation,
  type CaptureRoute,
} from "./capture-door-call";
import {
  addNotesToCaptureInboxDoor, confirmCaptureItemDoor, dismissCaptureItemDoor, finishCaptureFollowUpsDoor, retryWaitingAttachmentsDoor,
  matchingContextOf, replyOfDecision, runCalendarMatchingDoor, saveContextOf, saveToCaptureInboxDoor, setCalendarMatchingDoor,
} from "./capture-write-doors";
import { ITEM_CLOSED, RANGE_TOO_LONG } from "./capture-refusals";
import { issueCursor, readCursor } from "./record-cursor";
import type { RegisterDoorOutcome } from "./register-door-call";
import { problemOfStoreFailure } from "./register-problems";
import { keyOf, refused, unavailable } from "./register-write-doors";

/** The body limit of every door that has no limit of its own. */
const USUAL_BODY_LIMIT = 4_000;
/** CR-F018-04 part D: escaping can triple a 4,000-character note. */
const NOTES_BODY_LIMIT = 16_000;
/** CR-F018-04 part D: F-016's 32,000 for an interaction, and a choice for each of up to 250 attachments. */
const CONFIRM_BODY_LIMIT = 48_000;

const DEFAULT_PAGE_SIZE = 25;

const ITEM = "/api/v1/capture/items/([^/]+)";

interface RouteRow extends Omit<CaptureRoute, "id"> {
  method: "GET" | "POST" | "PUT";
  path: RegExp;
}

const row = (method: RouteRow["method"], path: string, operation: CaptureOperation, more: Partial<RouteRow> = {}): RouteRow =>
  ({ method, path: new RegExp(`^${path}$`), operation, kind: "read", ...more });

const ROUTES: readonly RouteRow[] = [
  row("GET", "/api/v1/capture/settings", "getCaptureSettings"),
  row("POST", "/api/v1/capture/saves", "saveToCaptureInbox", { kind: "write", bodyLimit: USUAL_BODY_LIMIT }),
  row("POST", "/api/v1/capture/notes", "addNotesToCaptureInbox", { kind: "write", bodyLimit: NOTES_BODY_LIMIT }),
  row("GET", "/api/v1/capture/items", "listCaptureItems", { takesQuery: true }),
  row("GET", "/api/v1/capture/items/count", "getCaptureCount"),
  // A POST because opening may close the item (FR-020); the contract still calls it a read.
  row("POST", `${ITEM}/review`, "openCaptureItem"),
  row("GET", `${ITEM}/source`, "getCaptureItemSource"),
  row("POST", `${ITEM}/confirm`, "confirmCaptureItem", { kind: "write", bodyLimit: CONFIRM_BODY_LIMIT }),
  row("POST", `${ITEM}/dismiss`, "dismissCaptureItem", { kind: "write" }),
  // F-020: asked for after the review is open, so the review never waits for the assistant. No body limit: the body is empty.
  row("POST", `${ITEM}/proposal`, "requestCaptureProposal", { kind: "write" }),
  row("POST", "/api/v1/capture/ai-follow-ups/runs", "finishCaptureFollowUps", { kind: "write" }),
  row("GET", "/api/v1/capture/calendar-matching", "getCalendarMatching"),
  row("PUT", "/api/v1/capture/calendar-matching", "setCalendarMatching", { kind: "write", bodyLimit: USUAL_BODY_LIMIT }),
  row("POST", "/api/v1/capture/calendar-matching/runs", "runCalendarMatching", { kind: "write" }),
  row("POST", "/api/v1/capture/waiting-attachments/retries", "retryWaitingAttachments", { kind: "write" }),
  row("GET", "/api/v1/capture/interactions/([^/]+)/attachment-status", "getMyAttachmentStatus"),
  row("GET", "/api/v1/capture/rate", "getMyCaptureRate", { takesQuery: true }),
  row("GET", "/api/v1/interactions/([^/]+)/documents", "listInteractionDocuments"),
];

/** The capture door a method and path name, or undefined when they name none. */
export function captureRouteOf(method: string | undefined, path: string): CaptureRoute | undefined {
  for (const { method: routeMethod, path: pattern, ...route } of ROUTES) {
    const match = routeMethod === method ? pattern.exec(path) : null;
    if (match) return { ...route, id: match[1] };
  }
  return undefined;
}

/** The first query parameter that is not declared, is sent twice or is outside its limits. */
function queryProblem(query: URLSearchParams, limits: Record<string, (value: string) => boolean>): RegisterDoorOutcome | undefined {
  for (const name of new Set(query.keys())) {
    const values = query.getAll(name);
    if (!Object.hasOwn(limits, name) || values.length !== 1 || !limits[name](values[0])) return refused(name);
  }
  return undefined;
}

const isCursor = (value: string) => /^[A-Za-z0-9_-]{1,2048}$/.test(value);
const isPageSize = (value: string) => /^\d{1,2}$/.test(value) && Number(value) >= 1 && Number(value) <= 50;
const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));

const idProblem = (call: CaptureDoorCall) => (UUID.test(call.route.id ?? "") ? undefined : refused("id"));

/** The reply to a failed read; a settings store that failed is the cause even when the read says otherwise. */
const problemOfRead = (reader: RegisterReader, failure: ConnectorFailureResult): RegisterDoorOutcome =>
  ({ kind: "problem", problem: problemOfStoreFailure(reader.settingsStoreFailure() ?? failure, "one") });

/** The user's own figures. The query takes the two days and nothing else, so no one else can be asked about. */
const getMyCaptureRateDoor: CaptureDoor = async (services, call, reader) => {
  const badQuery = queryProblem(call.query, { from: isDate, to: isDate });
  if (badQuery) return badQuery;
  const period = periodAsked(call.query.get("from"), call.query.get("to"), services.now?.() ?? new Date());
  if (endsBeforeItStarts(period)) return refused("from");
  if (isTooLong(period)) return RANGE_TOO_LONG;
  const rate = await rateOf(reader, period);
  return rate.status === "failure" ? problemOfRead(reader, rate) : { kind: "ok", body: rate.value };
};

/** One page of the inbox. The cursor handed out is bound to this user and page size, so no one else can follow it. */
const listCaptureItemsDoor: CaptureDoor = async (services, call, reader) => {
  const badQuery = queryProblem(call.query, { cursor: isCursor, pageSize: isPageSize });
  if (badQuery) return badQuery;
  const { cursorKey } = services;
  if (!cursorKey) return unavailable;
  const pageSize = Number(call.query.get("pageSize") ?? DEFAULT_PAGE_SIZE);
  const bound = { operation: "listCaptureItems", user: call.claims.oid, pageSize };
  const sent = call.query.get("cursor");
  const storeCursor = sent === null ? undefined : readCursor(cursorKey, sent, bound);
  if (sent !== null && storeCursor === undefined) return refused("cursor");

  const page = await readInboxPage(reader, pageSize, storeCursor);
  if (page.status === "failure") return problemOfRead(reader, page);
  const { items, nextCursor } = page.value;
  return { kind: "ok", body: { items, ...(nextCursor && { nextCursor: issueCursor(cursorKey, nextCursor, bound) }) } };
};

const getCaptureCountDoor: CaptureDoor = async (_services, _call, reader) => {
  const count = await countNewItems(reader);
  return count.status === "failure" ? problemOfRead(reader, count) : { kind: "ok", body: count.value };
};

const openCaptureItemDoor: CaptureDoor = async (services, call, reader) => {
  const badId = idProblem(call);
  if (badId) return badId;
  try {
    const review = await openItem(saveContextOf(services, call, reader), call.route.id!.toLowerCase());
    return review.ok ? { kind: "ok", body: review.value } : problemOfRead(reader, review.failure);
  } catch (error) {
    // The interaction types are read by F-016's code, which throws on a failed store read.
    if (error instanceof TimelineReadFailure) return problemOfRead(reader, error.failure);
    throw error;
  }
};

const getCaptureItemSourceDoor: CaptureDoor = async (services, call, reader) => {
  const badId = idProblem(call);
  if (badId) return badId;
  const reply = await viewItemSource(saveContextOf(services, call, reader), call.route.id!.toLowerCase());
  if (reply.kind === "closed") return ITEM_CLOSED;
  return reply.kind === "failed" ? problemOfRead(reader, reply.failure) : { kind: "ok", body: reply.source };
};

/** Reads the interaction as the user first: a hidden, a missing and a removed one are the same 404. */
async function closedInteractionProblem(reader: RegisterReader, id: string): Promise<RegisterDoorOutcome | undefined> {
  const read = await reader.readOne("interaction", id, ["status", "state", "removal", "responsiblePerson"]);
  if (!read.ok) return problemOfRead(reader, read.failure);
  if (read.value === undefined || isRemoved(read.value)) return { kind: "problem", problem: { kind: "not_found" } };
  return undefined;
}

/** The user's own files of one interaction that are not stored. Anyone else who may open it gets an empty list. */
const getMyAttachmentStatusDoor: CaptureDoor = async (_services, call, reader) => {
  const badId = idProblem(call);
  if (badId) return badId;
  const id = call.route.id!.toLowerCase();
  const read = async (): Promise<RegisterDoorOutcome> => {
    const closed = await closedInteractionProblem(reader, id);
    if (closed) return closed;
    const status = await attachmentStatusOf(reader, id);
    return status.ok ? { kind: "ok", body: status.value } : problemOfRead(reader, status.failure);
  };
  const reply = await asOneCaptureRead(reader, "getMyAttachmentStatus", read, (outcome) => outcome.kind === "ok");
  return "kind" in reply ? reply : problemOfRead(reader, reply);
};

/** The documents of one interaction. This door follows the interaction's own rule, not the capture right. */
async function listInteractionDocumentsDoor(services: CaptureDoorServices, call: CaptureDoorCall): Promise<RegisterDoorOutcome> {
  const badId = idProblem(call);
  if (badId) return badId;
  const reader = createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
  if (!reader) return unavailable;
  const id = call.route.id!.toLowerCase();
  const closed = await closedInteractionProblem(reader, id);
  if (closed) return closed;
  const documents = await documentsOf(reader, id);
  return documents.ok ? { kind: "ok", body: documents.value } : problemOfRead(reader, documents.failure);
}

/** What the web app needs to know before it starts its session tick. */
const getCaptureSettingsDoor: CaptureDoor = async (services, _call, reader) => ({
  kind: "ok",
  body: {
    sessionTickMinutes: await sessionTickMinutes(reader),
    calendarMatchingAvailable: services.calendarMatchingSwitchedOn,
  },
});

/** The user's own decision. Reading it may record `off` where their access has changed (G2 condition R1). */
const getCalendarMatchingDoor: CaptureDoor = async (services, _call, reader) => {
  const decision = await currentDecision(matchingContextOf(services, reader));
  return decision.status === "failure" ? problemOfRead(reader, decision) : replyOfDecision(decision.value);
};

/**
 * POST /capture/items/{id}/proposal (F-020). The key is checked, the body must be empty, and the item is the user's own.
 * The reply is never kept for a repeat of the key: every call is decided and checked again as the user (P7).
 */
const requestCaptureProposalDoor: CaptureDoor = async (services, call, reader) => {
  const badId = idProblem(call);
  if (badId) return badId;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const bodyIsEmpty = call.body === undefined || (typeof call.body === "object" && call.body !== null && Object.keys(call.body).length === 0);
  if (!bodyIsEmpty) return refused("body");
  const context = saveContextOf(services, call, reader);
  return proposalFor({ services, claims: call.claims, requestId: call.requestId, context }, call.route.id!.toLowerCase());
};

/** The doors behind the capture check: every one but the interaction's document list. */
const CAPTURE_DOORS: Record<Exclude<CaptureOperation, "listInteractionDocuments">, CaptureDoor> = {
  getCaptureSettings: getCaptureSettingsDoor,
  saveToCaptureInbox: saveToCaptureInboxDoor,
  addNotesToCaptureInbox: addNotesToCaptureInboxDoor,
  listCaptureItems: listCaptureItemsDoor,
  getCaptureCount: getCaptureCountDoor,
  openCaptureItem: openCaptureItemDoor,
  getCaptureItemSource: getCaptureItemSourceDoor,
  confirmCaptureItem: confirmCaptureItemDoor,
  dismissCaptureItem: dismissCaptureItemDoor,
  getCalendarMatching: getCalendarMatchingDoor,
  setCalendarMatching: setCalendarMatchingDoor,
  runCalendarMatching: runCalendarMatchingDoor,
  retryWaitingAttachments: retryWaitingAttachmentsDoor,
  getMyAttachmentStatus: getMyAttachmentStatusDoor,
  getMyCaptureRate: getMyCaptureRateDoor,
  requestCaptureProposal: requestCaptureProposalDoor,
  finishCaptureFollowUps: finishCaptureFollowUpsDoor,
};

export function serveCaptureDoor(services: CaptureDoorServices, call: CaptureDoorCall): Promise<RegisterDoorOutcome> {
  const { operation } = call.route;
  if (operation === "listInteractionDocuments") return listInteractionDocumentsDoor(services, call);
  return asCaptureUser(services, call, CAPTURE_DOORS[operation]);
}
