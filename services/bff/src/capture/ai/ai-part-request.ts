// F-020 T044, T052 (FR-011, FR-013, FR-020; contract `ConfirmAiPart`, CR-F020-03 a): the `ai` part of a confirm request, checked for
// its shape only. What the outcomes mean for the rest of the request is decided later, in `confirm-ai-part.ts`. A part that is
// not of this shape is refused with the name of the property, never its value. The browser sends no role source and no row id:
// the server works both out from the stored proposal.
// A commitment entry may lack a part (a person edits a draft that has no date or owner), so its shape only says which parts it may
// carry and of what kind; whether it is complete is `commitment_incomplete` (AC-07), which a shape refusal could not say.
import { LOG_ACTIONS, type LogAction } from "./proposal-types";
import { MOST_ROWS, PROPOSAL_CAPS } from "./proposal-limits";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SENTIMENTS = ["positive", "neutral", "negative"] as const;
export type Sentiment = (typeof SENTIMENTS)[number];
const COMMITMENT_PARTS = ["valueId", "title", "madeBy", "owner", "dueDate", "status"];

/** What a person decided about one shown value. */
export interface ValueOutcome {
  valueId: string;
  valueState: LogAction;
}

/** A draft commitment as the person left it: each part as sent, or nothing when it was left out or empty. */
export interface CommitmentEntry {
  valueId: string;
  title?: string;
  madeBy?: string;
  /** A hub user id, as F-021's owner is. */
  owner?: string;
  dueDate?: string;
  status?: string;
}

export interface AiPart {
  requestId: string;
  outcomes: ValueOutcome[];
  /** The interaction's sentiment after the decision; `null` is "none". Absent means the request says nothing about it. */
  sentiment?: Sentiment | null;
  /** The commitments to make from accepted and edited drafts (at most 5). */
  commitments: CommitmentEntry[];
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

function isOutcome(value: unknown): value is ValueOutcome {
  if (!isObject(value) || Object.keys(value).some((name) => name !== "valueId" && name !== "valueState")) return false;
  return isUuid(value.valueId) && (LOG_ACTIONS as readonly unknown[]).includes(value.valueState);
}

const isTextOrNothing = (value: unknown): boolean => value === undefined || value === null || typeof value === "string";

/** One entry of `commitments`, or nothing when it is not of the shape. Parts that are null or empty are left out. */
function commitmentEntryOf(value: unknown): CommitmentEntry | undefined {
  if (!isObject(value) || Object.keys(value).some((name) => !COMMITMENT_PARTS.includes(name))) return undefined;
  if (!isUuid(value.valueId) || !COMMITMENT_PARTS.slice(1).every((name) => isTextOrNothing(value[name]))) return undefined;
  const text = (name: string): string | undefined => (typeof value[name] === "string" && value[name] !== "" ? (value[name] as string) : undefined);
  const owner = text("owner");
  return {
    valueId: value.valueId.toLowerCase(),
    ...(text("title") !== undefined && { title: text("title") }),
    ...(text("madeBy") !== undefined && { madeBy: text("madeBy") }),
    ...(owner !== undefined && { owner: owner.toLowerCase() }),
    ...(text("dueDate") !== undefined && { dueDate: text("dueDate") }),
    ...(text("status") !== undefined && { status: text("status") }),
  };
}

/** The `commitments` list, empty when the request has none, or nothing when the list or one of its entries is not of the shape. */
function commitmentsOf(value: unknown): CommitmentEntry[] | undefined {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > PROPOSAL_CAPS.deadlines) return undefined;
  const entries = value.map(commitmentEntryOf);
  return entries.every((entry) => entry !== undefined) ? (entries as CommitmentEntry[]) : undefined;
}

/** The part as the contract describes it, or undefined when it is not. */
export function aiPartOf(value: unknown): AiPart | undefined {
  if (!isObject(value) || Object.keys(value).some((name) => !["requestId", "outcomes", "sentiment", "commitments"].includes(name))) return undefined;
  const { requestId, outcomes, sentiment } = value;
  if (!isUuid(requestId) || !Array.isArray(outcomes) || outcomes.length > MOST_ROWS || !outcomes.every(isOutcome)) return undefined;
  if (sentiment !== undefined && sentiment !== null && !(SENTIMENTS as readonly unknown[]).includes(sentiment)) return undefined;
  const commitments = commitmentsOf(value.commitments);
  if (commitments === undefined) return undefined;
  return {
    requestId: requestId.toLowerCase(),
    outcomes: outcomes.map((outcome) => ({ valueId: outcome.valueId.toLowerCase(), valueState: outcome.valueState })),
    commitments,
    ...(sentiment === undefined ? {} : { sentiment: sentiment as Sentiment | null }),
  };
}
