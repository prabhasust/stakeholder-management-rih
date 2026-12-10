// What every capture door is given, and the check each takes first: may this user use capture at all (FR-040;
// contracts/capture-bff.openapi.yaml). Kept apart from capture-doors.ts so the read doors and the write doors share it
// without importing each other.
import type { SecurityEventOutbox } from "../../../../packages/security-domain/src/ports";
import { refusal } from "../../../../packages/access-model";
import { refuse } from "../access/access-logging-steps";
import { storeTableOf } from "../access/record-facts";
import type { VerifiedClaims } from "../auth/token-verifier";
import type { AiCaptureServices } from "../capture/ai/ai-capture-services";
import { mayUseCapture } from "../capture/capture-access";
import { createRegisterReader, type RegisterReader } from "../register/register-reads";
import type { RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import { problem, problemOfWrite, unavailable } from "./register-write-doors";

export type CaptureOperation =
  | "getCaptureSettings" | "saveToCaptureInbox" | "addNotesToCaptureInbox" | "listCaptureItems" | "getCaptureCount"
  | "openCaptureItem" | "getCaptureItemSource" | "confirmCaptureItem" | "dismissCaptureItem" | "getCalendarMatching"
  | "setCalendarMatching" | "runCalendarMatching" | "retryWaitingAttachments" | "getMyAttachmentStatus"
  | "getMyCaptureRate" | "listInteractionDocuments" | "requestCaptureProposal" | "finishCaptureFollowUps";

/** One door of the contract, as the server routes it. */
export interface CaptureRoute {
  operation: CaptureOperation;
  /** The path's id, as sent; the door checks it. */
  id?: string;
  /** The contract's `x-srih-door-kind`; a refusal is logged as a read or as a create. */
  kind: "read" | "write";
  /** The most characters of JSON the door takes. Absent, the door takes no body. */
  bodyLimit?: number;
  takesQuery?: boolean;
}

export interface CaptureDoorServices extends RegisterDoorServices {
  /** `isMatchingSwitchedOn` of this start (data-model §3.1). */
  calendarMatchingSwitchedOn: boolean;
  /** F-008's outbox, where `record.change` and support alerts go. */
  securityEvents?: SecurityEventOutbox;
  /**
   * F-020: what the AI capture doors are given (CON-11 and the user's assistant token). Absent when there is no assistant: the
   * proposal door then answers `not_available` (fail closed). Typed in `capture/ai/` so this file never names the assistant.
   */
  ai?: AiCaptureServices;
}

export interface CaptureDoorCall {
  claims: VerifiedClaims;
  requestId: string;
  route: CaptureRoute;
  query: URLSearchParams;
  body?: unknown;
  headers: { idempotencyKey?: string; ifMatch?: string };
}

/** A door behind the capture check: it is given the reader of a user who may use capture. */
export type CaptureDoor = (services: CaptureDoorServices, call: CaptureDoorCall, reader: RegisterReader) => Promise<RegisterDoorOutcome>;

const NOT_YOUR_ROLE: RegisterDoorOutcome = {
  kind: "problem", problem: { kind: "not_allowed", field: "capture", detail: "Capture is not part of your role." },
};

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Runs a door only for a user who may use capture. Anyone else is refused 403 and logged before any header, body or
 * record is looked at, so no mailbox or calendar is read for them, and no kept reply can reach them (P7).
 */
export async function asCaptureUser(services: CaptureDoorServices, call: CaptureDoorCall, door: CaptureDoor): Promise<RegisterDoorOutcome> {
  const reader = createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
  if (!reader) return unavailable;
  const user = await reader.user();
  // Settings the store could not give mean the store failed, not that this user was refused.
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfWrite(reader, storeFailure);
  if (mayUseCapture(user)) return door(services, call, reader);
  const action = call.route.kind === "read" ? "view" : "create";
  const logged = await refuse(reader.request, call.route.operation, action, storeTableOf("capture-item"), refusal("action_not_allowed"));
  return logged.error.category === "log_unavailable" ? problem("log_unavailable") : NOT_YOUR_ROLE;
}

/** The name of the first property of a JSON body the contract does not declare, or `body` when it is no object. */
export function undeclaredPropertyOf(body: unknown, declared: readonly string[]): string | undefined {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return "body";
  return Object.keys(body).find((name) => !declared.includes(name));
}
