// The capture doors that write (contracts/capture-bff.openapi.yaml; FR-040). Each runs behind the capture check of
// capture-door-call.ts, then checks its headers and body against the contract. The work behind each door is built by
// its own task; until then the door answers 501.
//
// A task that builds a door taking an Idempotency-Key decides access first, then calls `once()`. Checks that a first
// success changes (the item is still new, If-Match) go inside `once()`, so an allowed repeat gets the kept reply.
import { NOT_BUILT, undeclaredPropertyOf, UUID, type CaptureDoor, type CaptureDoorCall } from "./capture-door-call";
import type { RegisterDoorOutcome } from "./register-door-call";
import { keyOf, refused, versionOf } from "./register-write-doors";

const REFERENCE = /^[A-Za-z0-9=+/_-]{1,512}$/;
const MAX_NOTE_CHARACTERS = 4_000;
const CONFIRM_PROPERTIES = ["type", "occurredAt", "subject", "fields", "people", "topics", "scope", "sensitivity", "attachments"];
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
  if (typeof text !== "string" || text.length === 0) return refused("text");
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

export const saveToCaptureInboxDoor: CaptureDoor = async (_services, call) =>
  headerProblem(call, false) ?? saveBodyProblem(call.body) ?? NOT_BUILT;

export const addNotesToCaptureInboxDoor: CaptureDoor = async (_services, call) =>
  headerProblem(call, false) ?? notesBodyProblem(call.body) ?? NOT_BUILT;

export const confirmCaptureItemDoor: CaptureDoor = async (_services, call) =>
  itemIdProblem(call) ?? headerProblem(call, true) ?? confirmBodyProblem(call.body) ?? NOT_BUILT;

export const dismissCaptureItemDoor: CaptureDoor = async (_services, call) =>
  itemIdProblem(call) ?? headerProblem(call, true) ?? NOT_BUILT;

export const setCalendarMatchingDoor: CaptureDoor = async (_services, call) =>
  headerProblem(call, false) ?? matchingBodyProblem(call.body) ?? NOT_BUILT;

/** The two session tick doors take no body, key or version. */
export const runCalendarMatchingDoor: CaptureDoor = async () => NOT_BUILT;
export const retryWaitingAttachmentsDoor: CaptureDoor = async () => NOT_BUILT;
