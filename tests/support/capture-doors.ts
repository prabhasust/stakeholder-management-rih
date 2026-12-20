// One well-formed call of each capture door (contracts/capture-bff.openapi.yaml), for the tests that go through every
// one: which doors are served, who is refused, and what the ring-fence reads. Every value is invented.
import { randomUUID } from "node:crypto";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";

export const CAPTURE_CONTRACT = "specs/018-capture/contracts/capture-bff.openapi.yaml";

export interface CaptureDoorCall {
  operationId: string;
  method: string;
  /** The path with a made-up id where the door takes one. */
  path: string;
  body?: Record<string, unknown>;
  /** Whether the door takes an Idempotency-Key, and an If-Match. */
  keyed?: boolean;
  versioned?: boolean;
}

const ID = "5eed0018-0000-4000-8000-000000000001";

/** The 15 doors under /capture, and the one document list under /interactions. */
export const CAPTURE_DOOR_CALLS: readonly CaptureDoorCall[] = [
  { operationId: "getCaptureSettings", method: "GET", path: "/api/v1/capture/settings" },
  { operationId: "saveToCaptureInbox", method: "POST", path: "/api/v1/capture/saves", keyed: true,
    body: { sourceType: "email", reference: "synthetic-message-0001" } },
  { operationId: "addNotesToCaptureInbox", method: "POST", path: "/api/v1/capture/notes", keyed: true, body: { text: "Synthetic note." } },
  { operationId: "listCaptureItems", method: "GET", path: "/api/v1/capture/items" },
  { operationId: "getCaptureCount", method: "GET", path: "/api/v1/capture/items/count" },
  { operationId: "openCaptureItem", method: "POST", path: `/api/v1/capture/items/${ID}/review` },
  { operationId: "getCaptureItemSource", method: "GET", path: `/api/v1/capture/items/${ID}/source` },
  { operationId: "confirmCaptureItem", method: "POST", path: `/api/v1/capture/items/${ID}/confirm`, keyed: true, versioned: true,
    body: { type: "email", occurredAt: "2026-12-01T00:00:00.000Z", subject: "Synthetic", people: [], scope: "network", sensitivity: "general" } },
  { operationId: "dismissCaptureItem", method: "POST", path: `/api/v1/capture/items/${ID}/dismiss`, keyed: true, versioned: true },
  { operationId: "getCalendarMatching", method: "GET", path: "/api/v1/capture/calendar-matching" },
  { operationId: "setCalendarMatching", method: "PUT", path: "/api/v1/capture/calendar-matching", keyed: true, body: { state: "off" } },
  { operationId: "runCalendarMatching", method: "POST", path: "/api/v1/capture/calendar-matching/runs", keyed: true },
  { operationId: "retryWaitingAttachments", method: "POST", path: "/api/v1/capture/waiting-attachments/retries", keyed: true },
  { operationId: "getMyAttachmentStatus", method: "GET", path: `/api/v1/capture/interactions/${ID}/attachment-status` },
  { operationId: "getMyCaptureRate", method: "GET", path: "/api/v1/capture/rate" },
  { operationId: "listInteractionDocuments", method: "GET", path: `/api/v1/interactions/${ID}/documents` },
];

/** Sends one door's call as the user the token names. */
export function callCaptureDoor(system: StartedSystem, token: string, door: CaptureDoorCall): Promise<DoorReply> {
  const headers: Record<string, string> = {
    ...(door.keyed ? { "idempotency-key": randomUUID() } : {}),
    ...(door.versioned ? { "if-match": 'W/"1"' } : {}),
  };
  return callBackend(system, token, door.method, door.path, { body: door.body, headers });
}

/** A path the backend does not route: a 404 with no problem body. */
export const isRouteMissing = (reply: DoorReply): boolean => reply.status === 404 && reply.body === undefined;
