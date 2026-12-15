// The confirm request as capture reads it (contract ConfirmRequest). The interaction's own fields are judged by
// F-016's check; capture adds its cap of 27 links, a clear answer for a person with no role, and the attachment choices.
import { CONFIRM_RULE_SENTENCES } from "../interactions/confirm-rules";
import { aiPartOf, type AiPart } from "./ai/ai-part-request";
import { interactionCreateOf, type InteractionInput } from "../interactions/interaction-write-input";
import { TOO_MANY_LINKS } from "../api/capture-refusals";
import type { RegisterDoorOutcome } from "../api/register-door-call";
import { refused } from "../api/register-write-doors";

/** 27 links keep the confirm change set within 60 writes (data-model §9). */
const MOST_LINKS = 27;
const MOST_CHOICES = 250;
const ATTACHMENT_KEY = /^[0-9a-f]{16}$/;

export interface AttachmentChoice {
  attachmentKey: string;
  keep: boolean;
}

export interface ConfirmRequest {
  input: InteractionInput;
  attachments: AttachmentChoice[];
  /** F-020 (CR-F020-03 a): what the user decided about each AI suggestion shown. Absent when no proposal was shown. */
  ai?: AiPart;
}

const ROLE_MISSING: RegisterDoorOutcome = {
  kind: "problem",
  problem: { kind: "bad_request", field: "confirm_rule_role_missing", detail: CONFIRM_RULE_SENTENCES.confirm_rule_role_missing },
};

function isChoice(value: unknown): value is AttachmentChoice {
  if (typeof value !== "object" || value === null || Object.keys(value).length !== 2) return false;
  const { attachmentKey, keep } = value as Partial<AttachmentChoice>;
  return typeof attachmentKey === "string" && ATTACHMENT_KEY.test(attachmentKey) && typeof keep === "boolean";
}

const isWithoutRole = (entry: unknown): boolean => typeof entry === "object" && entry !== null && !("role" in entry && entry.role);

/** The request, or the 400 naming what is wrong with it. */
export function confirmRequestOf(body: object): ConfirmRequest | { refusal: RegisterDoorOutcome } {
  const { attachments = [], ai, ...interaction } = body as { attachments?: unknown; ai?: unknown; people?: unknown };
  const aiPart = ai === undefined ? undefined : aiPartOf(ai);
  if (ai !== undefined && aiPart === undefined) return { refusal: refused("ai") };
  const people = Array.isArray(interaction.people) ? interaction.people : [];
  if (people.length > MOST_LINKS) return { refusal: TOO_MANY_LINKS };
  if (people.some(isWithoutRole)) return { refusal: ROLE_MISSING };
  const checked = interactionCreateOf(interaction);
  if (!checked.ok) return { refusal: refused(checked.field) };
  if (!Array.isArray(attachments) || attachments.length > MOST_CHOICES || !attachments.every(isChoice)) {
    return { refusal: refused("attachments") };
  }
  return { input: checked.value, attachments, ...(aiPart && { ai: aiPart }) };
}
