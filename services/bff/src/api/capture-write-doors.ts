// The capture doors that write (contracts/capture-bff.openapi.yaml; FR-040). Each runs behind the capture check of
// capture-door-call.ts, then checks its headers and body against the contract. The work behind a door is in
// services/bff/src/capture/.
//
// A door taking an Idempotency-Key decides access first, then calls `once()`. Checks that a first success changes (the
// item is still new, If-Match) go inside `once()`, so an allowed repeat gets the kept reply.
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import { refusal } from "../../../../packages/access-model";
import {
  currentDecision, runMatching, setDecision, type MatchingContext, type MatchingDecision,
} from "../capture/calendar-matching";
import { mayAddNotes } from "../capture/capture-access";
import { runFollowUps } from "../capture/ai/follow-ups";
import { confirmCapture, decideConfirm } from "../capture/confirm-capture";
import { retryDue } from "../capture/waiting-attachments";
import { dismissCapture, readItemToDismiss } from "../capture/dismiss-capture";
import { addNotes } from "../capture/notes-to-inbox";
import { saveEmail, saveMeeting, type SaveContext, type SaveOutcome, type SaveRefusal } from "../capture/save-to-inbox";
import {
  undeclaredPropertyOf, UUID, type CaptureDoor, type CaptureDoorCall, type CaptureDoorServices,
} from "./capture-door-call";
import { NOTES_NOT_ALLOWED } from "./capture-refusals";
import type { ProblemKind } from "./problem";
import type { RegisterDoorOutcome } from "./register-door-call";
import { problemOfStoreFailure } from "./register-problems";
import { keyOf, once, problemOfWrite, refused, refusedAndLogged, unavailable, versionOf } from "./register-write-doors";
import type { RegisterReader } from "../register/register-reads";

const REFERENCE = /^[A-Za-z0-9=+/_-]{1,512}$/;
const MAX_NOTE_CHARACTERS = 4_000;
// `ai` is F-020's optional part (CR-F020-03 a). Its own shape is checked by `aiPartOf`.
const CONFIRM_PROPERTIES = ["type", "occurredAt", "subject", "fields", "people", "topics", "scope", "sensitivity", "attachments", "ai"];
const CONFIRM_REQUIRED = ["type", "occurredAt", "subject", "people", "scope", "sensitivity"];

const NOTES_TOO_LONG: RegisterDoorOutcome = {
  kind: "problem", problem: { kind: "bad_request", field: "notes_too_long", detail: "Notes can be up to 4,000 characters." },
};

/** The Idempotency-Key, and If-Match where the door changes a version it was given. */
function headerProblem(call: CaptureDoorCall, needsVersion: boolean): RegisterDoorOutcome | undefined {
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  return needsVersion && versionOf(call) === undefined ? refused("If-Match") : undefined;
}

/** The id of the item the door changes. */
function itemIdProblem(call: CaptureDoorCall): RegisterDoorOutcome | undefined {
  return UUID.test(call.route.id ?? "") ? undefined : refused("id");
}

function saveBodyProblem(body: unknown): RegisterDoorOutcome | undefined {
  const undeclared = undeclaredPropertyOf(body, ["sourceType", "reference"]);
  if (undeclared !== undefined) return refused(undeclared);
  const { sourceType, reference } = body as { sourceType?: unknown; reference?: unknown };
  if (sourceType !== "email" && sourceType !== "calendar-event") return refused("sourceType");
  return typeof reference === "string" && REFERENCE.test(reference) ? undefined : refused("reference");
}

function notesBodyProblem(body: unknown): RegisterDoorOutcome | undefined {
  const undeclared = undeclaredPropertyOf(body, ["text"]);
  if (undeclared !== undefined) return refused(undeclared);
  const { text } = body as { text?: unknown };
  if (typeof text !== "string" || text.trim().length === 0) return refused("text");
  return text.length > MAX_NOTE_CHARACTERS ? NOTES_TOO_LONG : undefined;
}

/** The shape only: the values are checked with F-016's rules by the task that builds confirm. */
function confirmBodyProblem(body: unknown): RegisterDoorOutcome | undefined {
  const undeclared = undeclaredPropertyOf(body, CONFIRM_PROPERTIES);
  if (undeclared !== undefined) return refused(undeclared);
  const missing = CONFIRM_REQUIRED.find((name) => !(name in (body as object)));
  return missing === undefined ? undefined : refused(missing);
}

function matchingBodyProblem(body: unknown): RegisterDoorOutcome | undefined {
  const undeclared = undeclaredPropertyOf(body, ["state"]);
  if (undeclared !== undefined) return refused(undeclared);
  const { state } = body as { state?: unknown };
  return state === "on" || state === "off" ? undefined : refused("state");
}

/** Each reason a save is refused with, and the contract's problem and words for it. */
const SAVE_REFUSALS: Record<SaveRefusal, { kind: ProblemKind; detail: string }> = {
  source_not_found: { kind: "not_found", detail: "This email could not be found in your mailbox." },
  meeting_not_saved: { kind: "not_found", detail: "This meeting could not be saved from your calendar. Private meetings are never saved." },
  meeting_not_ended: { kind: "conflict", detail: "This meeting has not ended yet. Save it after it ends." },
  meeting_cancelled: { kind: "conflict", detail: "This meeting was cancelled, so it was not saved." },
  calendar_matching_off: { kind: "conflict", detail: "To save meetings, turn on calendar matching on your profile page." },
  meeting_save_not_available: { kind: "conflict", detail: "Saving meetings is not switched on yet." },
  source_unavailable: { kind: "unavailable", detail: "The original can't be opened right now. Try again later." },
  source_throttled: { kind: "source_throttled", detail: "Your email was not saved yet. Try again in a minute." },
};

/** 201 for a new item, 200 for one that was already there, or the refusal under its reason code. */
function replyOfSave(reader: RegisterReader, outcome: SaveOutcome): RegisterDoorOutcome {
  if (outcome.kind === "failed") return problemOfWrite(reader, outcome.failure);
  if (outcome.kind === "saved") {
    return { kind: "ok", body: outcome.result, status: outcome.result.outcome === "created" ? 201 : undefined };
  }
  const { kind, detail } = SAVE_REFUSALS[outcome.reason];
  const retryAfterSeconds = outcome.cause && problemOfStoreFailure(outcome.cause, "one").retryAfterSeconds;
  return { kind: "problem", problem: { kind, field: outcome.reason, detail, retryAfterSeconds } };
}

/** The user's own mailbox and calendar for this request, and what else a save is made with. */
export function saveContextOf(services: CaptureDoorServices, call: CaptureDoorCall, reader: RegisterReader): SaveContext {
  return {
    reader,
    securityEvents: services.securityEvents,
    now: (services.now ?? (() => new Date()))(),
    userAddress: call.claims.preferred_username,
    mail: services.access.sources?.mailFor(call.claims, call.requestId),
    calendar: services.access.calendarFor?.(call.claims, call.requestId),
    notes: services.access.notesFor?.(call.claims, call.requestId),
    matchingSwitchedOn: services.calendarMatchingSwitchedOn,
    access: services.access,
  };
}

/** POST /capture/saves. The capture right was decided before this door, so a kept reply never skips it (P7). */
export const saveToCaptureInboxDoor: CaptureDoor = async (services, call, reader) => {
  const invalid = headerProblem(call, false) ?? saveBodyProblem(call.body);
  if (invalid) return invalid;
  const { sourceType, reference } = call.body as { sourceType: "email" | "calendar-event"; reference: string };
  return once(services, call, call.headers.idempotencyKey!, async () => {
    const save = sourceType === "email" ? saveEmail : saveMeeting;
    return replyOfSave(reader, await save(saveContextOf(services, call, reader), reference));
  });
};

/**
 * POST /capture/notes. The capture right was decided before this door and the column profile is decided here, both
 * before `once()`, so a kept reply never reaches a user who has since lost either (P7).
 */
export const addNotesToCaptureInboxDoor: CaptureDoor = async (services, call, reader) => {
  if (!mayAddNotes(await reader.user())) {
    const logged = await refusedAndLogged(reader, call.route.operation, "create", "capture-item", refusal("action_not_allowed"));
    const logFailed = logged.kind === "problem" && logged.problem.kind === "log_unavailable";
    return logFailed ? logged : NOTES_NOT_ALLOWED;
  }
  const invalid = headerProblem(call, false) ?? notesBodyProblem(call.body);
  if (invalid) return invalid;
  const { text } = call.body as { text: string };
  return once(services, call, call.headers.idempotencyKey!, async () => {
    const { securityEvents, now } = saveContextOf(services, call, reader);
    const added = await addNotes({ reader, securityEvents, now }, text);
    if (added.status === "failure") return problemOfWrite(reader, added);
    return { kind: "ok", status: 201, body: { outcome: "created", itemId: added.value } };
  });
};

/** POST /capture/items/{id}/confirm. Access is decided before `once()`; the item's state and version inside it. */
export const confirmCaptureItemDoor: CaptureDoor = async (services, call, reader) => {
  const invalid = itemIdProblem(call) ?? headerProblem(call, true) ?? confirmBodyProblem(call.body);
  if (invalid) return invalid;
  const itemId = call.route.id!.toLowerCase();
  const decided = await decideConfirm(reader, itemId, call.body as object);
  if ("refusal" in decided) return decided.refusal;
  const key = call.headers.idempotencyKey!;
  const send = { claims: call.claims, operation: call.route.operation, id: itemId, key };
  const { mail, notes, securityEvents, now, userAddress } = saveContextOf(services, call, reader);
  return once(services, call, key, () =>
    confirmCapture(
      { reader, userAddress, mail, notes, securityEvents, now, documents: services.access.documentStoreFor?.(call.claims, call.requestId) },
      decided, { version: versionOf(call)!, send, services },
    ));
};

/** POST /capture/items/{id}/dismiss. The item is read as the user before `once()`. */
export const dismissCaptureItemDoor: CaptureDoor = async (services, call, reader) => {
  const invalid = itemIdProblem(call) ?? headerProblem(call, true);
  if (invalid) return invalid;
  const itemId = call.route.id!.toLowerCase();
  const found = await readItemToDismiss(reader, itemId);
  if ("refusal" in found) return found.refusal;
  const key = call.headers.idempotencyKey!;
  const send = { claims: call.claims, operation: call.route.operation, id: itemId, key };
  const { securityEvents, now } = saveContextOf(services, call, reader);
  return once(services, call, key, () =>
    dismissCapture({ reader, securityEvents, now }, found.item, { version: versionOf(call)!, send, services }));
};

/** The contract's CalendarMatching. */
export const replyOfDecision = (decision: MatchingDecision): RegisterDoorOutcome =>
  ({ kind: "ok", body: { state: decision.state, since: decision.state === "on" ? decision.since : null } });

export function matchingContextOf(services: CaptureDoorServices, reader: RegisterReader): MatchingContext {
  return { reader, switchedOn: services.calendarMatchingSwitchedOn, now: (services.now ?? (() => new Date()))() };
}

const NOT_SWITCHED_ON: RegisterDoorOutcome = {
  kind: "problem",
  problem: { kind: "conflict", field: "calendar_matching_not_available", detail: "Calendar matching is not switched on yet." },
};

/** Sets the user's own decision. Sending the state they already have writes nothing. */
async function changeDecision(context: MatchingContext, state: "on" | "off"): Promise<RegisterDoorOutcome> {
  const current = await currentDecision(context);
  if (current.status === "failure") return problemOfWrite(context.reader, current);
  if (current.value.state === state) return replyOfDecision(current.value);
  const set = await setDecision(context, state);
  return set.status === "failure" ? problemOfWrite(context.reader, set) : replyOfDecision(set.value);
}

/** PUT /capture/calendar-matching. While matching is not switched on, nothing is written either way. */
export const setCalendarMatchingDoor: CaptureDoor = async (services, call, reader) => {
  const invalid = headerProblem(call, false) ?? matchingBodyProblem(call.body);
  if (invalid) return invalid;
  const { state } = call.body as { state: "on" | "off" };
  if (!services.calendarMatchingSwitchedOn) return state === "on" ? NOT_SWITCHED_ON : replyOfDecision({ state: "off" });
  return once(services, call, call.headers.idempotencyKey!, () => changeDecision(matchingContextOf(services, reader), state));
};

/** The 503 for a run that could not read the calendar, saying how long to wait when the calendar said so. */
function calendarProblem(cause: ConnectorFailureResult): RegisterDoorOutcome {
  const throttled = cause.error.category === "throttled";
  const { retryAfterSeconds } = problemOfStoreFailure(cause, "one");
  return {
    kind: "problem",
    problem: { kind: throttled ? "source_throttled" : "unavailable", detail: "Your calendar can't be read right now.", retryAfterSeconds },
  };
}

/** The kinds `once()` would keep. A repeat of a failed run must run again, so a failed run answers none of them. */
const KEPT_BY_ONCE: readonly ProblemKind[] = ["conflict", "not_found", "not_allowed", "bad_request"];

/** The reply of a matching run the record store failed: never one that stays as the reply of its Idempotency-Key. */
export function problemOfFailedRun(reader: RegisterReader, failure: ConnectorFailureResult): RegisterDoorOutcome {
  const reply = problemOfWrite(reader, failure);
  const wouldBeKept = reply.kind === "problem" && KEPT_BY_ONCE.includes(reply.problem.kind);
  return wouldBeKept ? unavailable : reply;
}

async function replyOfRun(services: CaptureDoorServices, call: CaptureDoorCall, reader: RegisterReader): Promise<RegisterDoorOutcome> {
  const outcome = await runMatching({
    ...matchingContextOf(services, reader),
    securityEvents: services.securityEvents,
    userAddress: call.claims.preferred_username,
    calendar: services.access.calendarFor?.(call.claims, call.requestId),
  });
  if (outcome.kind === "failed") return problemOfFailedRun(reader, outcome.failure);
  if (outcome.kind === "calendar_failed") return calendarProblem(outcome.cause);
  return { kind: "ok", body: { state: outcome.state, offered: outcome.offered } };
}

/**
 * POST /capture/calendar-matching/runs. The capture right was decided before this door, so a kept reply never skips it
 * (P7). The web app sends a new key with each tick, so each tick is a new run.
 */
export const runCalendarMatchingDoor: CaptureDoor = async (services, call, reader) => {
  const invalid = headerProblem(call, false);
  if (invalid) return invalid;
  return once(services, call, call.headers.idempotencyKey!, () => replyOfRun(services, call, reader));
};

/**
 * POST /capture/ai-follow-ups/runs (F-020, ADR-F020-04): finishes the second phase of the user's confirmed items. The body is
 * empty. Keyed as a run is: the web app sends a new key with each tick, so each tick is a new run.
 */
export const finishCaptureFollowUpsDoor: CaptureDoor = async (services, call, reader) => {
  const invalid = headerProblem(call, false);
  if (invalid) return invalid;
  const bodyIsEmpty = call.body === undefined || (typeof call.body === "object" && call.body !== null && Object.keys(call.body).length === 0);
  if (!bodyIsEmpty) return refused("body");
  return once(services, call, call.headers.idempotencyKey!, async () => {
    const { securityEvents, now } = saveContextOf(services, call, reader);
    return { kind: "ok", body: await runFollowUps({ reader, securityEvents, now, services }) };
  });
};

/** POST /capture/waiting-attachments/retries: the reply is counts only, never a file name. Keyed as a run is. */
export const retryWaitingAttachmentsDoor: CaptureDoor = async (services, call, reader) => {
  const invalid = headerProblem(call, false);
  if (invalid) return invalid;
  return once(services, call, call.headers.idempotencyKey!, async () => ({
    kind: "ok",
    body: await retryDue({
      reader, securityEvents: services.securityEvents, now: (services.now ?? (() => new Date()))(),
      operation: "retryWaitingAttachments",
      mail: services.access.sources?.mailFor(call.claims, call.requestId),
      documents: services.access.documentStoreFor?.(call.claims, call.requestId),
    }),
  }));
};
