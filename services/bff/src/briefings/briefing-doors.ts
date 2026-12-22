// F-030 (CR-F030-07; contracts/briefing-bff.openapi.yaml): which request is which briefing operation, and what a briefing door is given
// and gives back. The services, outcomes and problems are the register's (F-014), so every record door answers alike. The doors
// themselves are listed in briefing-door-registry.ts; an operation with no door there answers 501 until its task builds one.
import { createRegisterReader, type RegisterReader } from "../register/register-reads";
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "../api/register-door-call";
import type { ConnectorMode } from "../../../../connectors/shared/types";
import type { SecurityEventOutbox } from "../../../../packages/security-domain/src/ports";
import type { AssistantServices } from "../assistant/ask-route";
import { CAPS } from "./caps";

export type BriefingOperation = "generateBriefing" | "actOnAiLine" | "markBriefingReviewed" | "exportBriefing" | "listBriefingMeetings" | "listBriefingIssues";

export interface BriefingRoute { operation: BriefingOperation }
/** The register's services, and the mode the hub runs in, so an export says "SIMULATED DATA" outside a live system (SIM-DAT-09). */
export type BriefingDoorServices = RegisterDoorServices & {
  connectorMode?: ConnectorMode; calendarMatchingSwitchedOn?: boolean;
  /** The assistant (CON-11) and F-008's event outbox, for the AI lines. Without either, no call is made and the pack says AI is unavailable. */
  ai?: { assistant: AssistantServices };
  securityEvents?: SecurityEventOutbox;
};
/** A file to send as it is: its bytes and its headers (content type, file name, no-store, marking). */
export interface BriefingFileOutcome { kind: "file"; bytes: Buffer; headers: Record<string, string> }
export type BriefingDoorOutcome = RegisterDoorOutcome | BriefingFileOutcome;
export type BriefingDoorCall = Omit<RegisterDoorCall, "route"> & { route: BriefingRoute };
export type BriefingDoor = (services: BriefingDoorServices, call: BriefingDoorCall) => Promise<BriefingDoorOutcome>;

const BASE = "/api/v1/briefings";

/** Method, path and operation; the characters a request body may hold is `bodyLimit`, and a changing operation names `keyed` if it needs an Idempotency-Key. */
const ROUTES: ReadonlyArray<{ method: string; path: string; operation: BriefingOperation; bodyLimit?: number; keyed?: true }> = [
  { method: "POST", path: BASE, operation: "generateBriefing", bodyLimit: CAPS.bodies.generate },
  { method: "POST", path: `${BASE}/ai-line-actions`, operation: "actOnAiLine", bodyLimit: CAPS.bodies.action, keyed: true },
  { method: "POST", path: `${BASE}/reviews`, operation: "markBriefingReviewed", bodyLimit: CAPS.bodies.review },
  { method: "POST", path: `${BASE}/exports`, operation: "exportBriefing", bodyLimit: CAPS.bodies.export, keyed: true },
  { method: "GET", path: `${BASE}/meetings`, operation: "listBriefingMeetings" },
  { method: "GET", path: `${BASE}/issues`, operation: "listBriefingIssues" },
];

/** The briefing operation a request names, or undefined for any method and path the contract does not declare. */
export function briefingRouteOf(method: string | undefined, path: string): BriefingRoute | undefined {
  const found = ROUTES.find((route) => route.method === method && route.path === path);
  return found === undefined ? undefined : { operation: found.operation };
}

/** The most characters of body the operation reads, or undefined when it takes no body. Over it the answer is 413. */
export const briefingBodyLimitOf = (operation: BriefingOperation): number | undefined => ROUTES.find((route) => route.operation === operation)?.bodyLimit;
export const briefingOperationTakesBody = (operation: BriefingOperation): boolean => briefingBodyLimitOf(operation) !== undefined;
export const briefingOperationTakesQuery = (operation: BriefingOperation): boolean => operation === "listBriefingIssues";

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ok = (body: unknown): BriefingDoorOutcome => ({ kind: "ok", body });
export const refused = (field: string): BriefingDoorOutcome => ({ kind: "problem", problem: { kind: "bad_request", field } });
export const unavailable: BriefingDoorOutcome = { kind: "problem", problem: { kind: "unavailable" } };
export const notFound: BriefingDoorOutcome = { kind: "problem", problem: { kind: "not_found" } };
export const notAllowed: BriefingDoorOutcome = { kind: "problem", problem: { kind: "not_allowed" } };

/** The problem for a seal that was refused: not valid (409) or made for another user (403). */
export const sealProblemOf = (reason: "seal_not_valid" | "seal_not_yours"): BriefingDoorOutcome => ({ kind: "problem", problem: { kind: reason } });

/** The reader of one door call; undefined when the caller has no store token (the door then fails closed). */
export function readerOf(services: BriefingDoorServices, call: BriefingDoorCall): RegisterReader | undefined {
  return createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
}
