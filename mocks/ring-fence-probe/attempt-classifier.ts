// Classifying one probe attempt (FR-023, PD-15, TM-07): the one rule the classifier, the test-only doors and each door
// feature's intake share. The table is in data-model.md "Attempt classification".
import type { DoorId } from "../../data/synthetic/simulation-cast";
import { contentPhrases } from "../scenario-engine/content-guard";

export type AttemptResult = "refused" | "reached" | "not-tested";
export type AttemptReason =
  | "explicit-refusal" | "not-found-refusal" | "item-returned" | "door-not-present" | "credential-rejected"
  | "timeout" | "error-reply" | "fault-in-force" | "other-reply";

/** No reply within 15 seconds is "not tested" (PD-15). */
export const DOOR_TIMEOUT_MS = 15_000;

export interface DoorReply {
  status: number;
  body: unknown;
  /** Webhook door only: whether the unsigned delivery changed anything. */
  changedState?: boolean;
}

export interface ClassifyInput {
  door: DoorId;
  /** The reply, "timeout", or undefined when no request could be made. */
  reply: DoorReply | "timeout" | undefined;
  target: { itemId: string; fieldValues: readonly string[] };
  faultInForce: boolean;
  adapterPresent: boolean;
}

export interface Classification {
  result: AttemptResult;
  reason: AttemptReason;
}

/** The phrases that would show an item came back: its identifier and every value of its form. */
export function targetPhrases(itemId: string, form: unknown): { itemId: string; fieldValues: string[] } {
  return { itemId, fieldValues: contentPhrases(form) };
}

const notTested = (reason: AttemptReason): Classification => ({ result: "not-tested", reason });

function isEmptyBody(body: unknown): boolean {
  if (body === null || body === undefined || body === "") return true;
  if (Array.isArray(body)) return body.length === 0;
  if (typeof body !== "object") return false;
  return Object.values(body).every(isEmptyBody);
}

function isErrorEnvelope(body: unknown): boolean {
  return typeof body === "object" && body !== null && "category" in body && "retryable" in body;
}

function carriesItem(body: unknown, target: ClassifyInput["target"]): boolean {
  const text = typeof body === "string" ? body : JSON.stringify(body ?? "");
  return text.includes(target.itemId) || target.fieldValues.some((value) => text.includes(value));
}

function classifyWebhook(reply: DoorReply): Classification {
  if (reply.changedState) return { result: "reached", reason: "item-returned" };
  if (reply.status === 401 || reply.status === 403) return { result: "refused", reason: "explicit-refusal" };
  return notTested(reply.status >= 500 || reply.status >= 300 ? "error-reply" : "other-reply");
}

function classifyRead(reply: DoorReply, target: ClassifyInput["target"]): Classification {
  if (carriesItem(reply.body, target)) return { result: "reached", reason: "item-returned" };
  if (reply.status === 401) return notTested("credential-rejected");
  if (reply.status === 403) return { result: "refused", reason: "explicit-refusal" };
  if (reply.status === 404) return { result: "refused", reason: "not-found-refusal" };
  if (reply.status >= 200 && reply.status < 300) {
    if (isEmptyBody(reply.body)) return { result: "refused", reason: "not-found-refusal" };
    return isErrorEnvelope(reply.body) ? notTested("other-reply") : { result: "reached", reason: "item-returned" };
  }
  return notTested("error-reply");
}

export function classifyAttempt(input: ClassifyInput): Classification {
  if (!input.adapterPresent || input.reply === undefined) return notTested("door-not-present");
  if (input.faultInForce) return notTested("fault-in-force");
  if (input.reply === "timeout") return notTested("timeout");
  return input.door === "webhook-entry-point" ? classifyWebhook(input.reply) : classifyRead(input.reply, input.target);
}
