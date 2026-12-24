// F-019 T022: what the caller sees for one question (FR-003, FR-008, FR-021; data-model §1 and §3; DEC-F019-09).
// The outcome list is data-model §1, in one place. This file decides `no_sources_found` (the connector only maps the
// vendor's shape, plan feedback 2 item 10), turns a connector failure into its outcome or problem, and builds each
// source's title and link from the hub's own read of the source as the user, never from the assistant's text.
import type { AssistantCitation, AssistantReply } from "../../../../connectors/assistant/port";
import type { ProblemKind } from "../api/problem";

/** The `outcome` values a 200 reply carries (contract `AssistantAnswer`). */
export type AnswerOutcome = "answered" | "no_sources_found" | "answer_withheld" | "write_refused" | "declined" | "ai_switched_off" | "ai_unavailable";

/**
 * The logged `aiOutcome` (data-model §1). Two outcomes are split here: `answer_withheld` is `denied` (access reason)
 * or `withheld_unapproved_source`; a problem reply is logged by its problem kind.
 */
export type AiOutcome =
  | "answered" | "no_sources_found" | "denied" | "withheld_unapproved_source" | "refused" | "declined" | "ai_switched_off" | "ai_unavailable"
  | "throttled" | "timeout" | "bad_data" | "bad_request" | "unavailable"
  // F-020 (data-model section 1.4): what the capture proposal door adds.
  | "proposed" | "not_sent_note" | "not_sent_opted_out" | "source_gone" | "discarded_item_closed"
  // F-029 (CR-F029-02): the assistant interface held an answer back and told the other assistant to ask in the hub.
  // It is logged but never shown by the Ask pane, so `AnswerOutcome` above does not have it.
  | "ask_in_hub";

/** One source as the reply gives it (contract `AnswerSource`). */
export type AnswerSource =
  | { kind: "record"; table: string; recordId: string; title: string; link: string }
  | { kind: "document"; driveId: string; itemId: string; title: string; link: string };

/** The reply body of a 200 (contract `AssistantAnswer`): text and sources only with `answered`. */
export interface AssistantAnswer {
  outcome: AnswerOutcome;
  requestId: string;
  aiGenerated?: true;
  answerText?: string;
  sources?: AnswerSource[];
}

/**
 * What the reply says before any source is read: `answered` still needs its sources read as the user. A message
 * with no text or no citation, and no message at all, is `no_sources_found` (FR-003: an answer always has a source).
 */
export type ReplyView =
  | { outcome: "answered"; answerText: string; citations: AssistantCitation[] }
  | { outcome: "no_sources_found" }
  | { outcome: "write_refused" }
  | { outcome: "declined" };

export function answerViewOf(reply: AssistantReply): ReplyView {
  if (reply.kind === "write_refused") return { outcome: "write_refused" };
  if (reply.kind === "declined") return { outcome: "declined" };
  if (reply.kind === "no_message" || reply.answerText.trim() === "" || reply.citations.length === 0) return { outcome: "no_sources_found" };
  return { outcome: "answered", answerText: reply.answerText, citations: reply.citations };
}

/** A connector failure, as the caller is told it (data-model §1; DEC-F019-06). */
export type FailureView =
  | { kind: "outcome"; outcome: "ai_unavailable"; aiOutcome: "ai_unavailable" }
  | { kind: "problem"; problem: Extract<ProblemKind, "throttled" | "timeout" | "bad_data">; aiOutcome: "throttled" | "timeout" | "bad_data" };

/**
 * The assistant's own 401 or 403 is never passed on as the hub's: a hub 401 would tell the web app that the hub's
 * sign-in failed. Those, an assistant that is down, and any category CON-11 does not name are `200 ai_unavailable`.
 */
export function failureViewOf(category: string): FailureView {
  if (category === "throttled" || category === "timeout" || category === "bad_data") return { kind: "problem", problem: category, aiOutcome: category };
  return { kind: "outcome", outcome: "ai_unavailable", aiOutcome: "ai_unavailable" };
}

/** The event `result` and the access-log `outcome` of each logged `aiOutcome` (data-model §1 and §5.2). */
export function resultsOf(aiOutcome: AiOutcome): { eventResult: "allowed" | "denied" | "failed"; entryOutcome: "allowed" | "refused" | "failed" } {
  // A reply thrown away because the item closed was still read and logged, so it is `allowed`, as `proposed` is.
  if (aiOutcome === "answered" || aiOutcome === "no_sources_found" || aiOutcome === "proposed" || aiOutcome === "discarded_item_closed") {
    return { eventResult: "allowed", entryOutcome: "allowed" };
  }
  // Nothing was sent, by the hub's own rule (a note, an opt-out): refused like `ai_switched_off`.
  if (aiOutcome === "not_sent_note" || aiOutcome === "not_sent_opted_out") return { eventResult: "denied", entryOutcome: "refused" };
  // `declined` is with `refused`: the assistant would not answer, and nothing was read (CR-F028-01).
  // `ask_in_hub` is with them too: the answer was held back, so nothing was handed over (CR-F029-02). It raises no alert.
  const isRefusal = aiOutcome === "denied" || aiOutcome === "withheld_unapproved_source" || aiOutcome === "refused"
    || aiOutcome === "declined" || aiOutcome === "ai_switched_off" || aiOutcome === "ask_in_hub";
  if (isRefusal) {
    return { eventResult: "denied", entryOutcome: "refused" };
  }
  return { eventResult: "failed", entryOutcome: "failed" };
}

/** The `aiOutcome` logged for each 200 outcome that needs no source read. */
export function aiOutcomeOf(outcome: "no_sources_found" | "write_refused" | "declined" | "ai_unavailable"): AiOutcome {
  return outcome === "write_refused" ? "refused" : outcome;
}

// ----- titles and links -----

/**
 * The field a record's title is read from, for the tables the record doors do not name. A table with none here and
 * no record-door name field gets its plain name as the title (the hub's own words, never the assistant's).
 * ASSUMPTION (T022): F-013 names a title field only for the record-door tables; these four are the canonical
 * model's own name-like fields (packages/canonical-model/types.ts).
 */
export const TITLE_FIELD_OF_OTHER_TABLES: Readonly<Record<string, string>> = {
  role: "name",
  link: "linkType",
  "stakeholder-group": "name",
  "position-version": "versionNumber",
};

/** The table's plain name as a title: `position-version` → `Position version`. */
export function plainTitleOf(table: string): string {
  const words = table.replace(/-/g, " ");
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}

/**
 * The one link function (DEC-F019-09). A record → the hub's record page route; a document → F-024's route shape, a
 * working value until F-024 builds the route. ASSUMPTION (T022): F-013 has no general record page route yet (only
 * the simulated proving page), so the record route is `/records/{table}/{id}`, the form the hub's own citation uses.
 */
export function linkOf(source: { kind: "record"; table: string; recordId: string } | { kind: "document"; driveId: string; itemId: string }): string {
  if (source.kind === "record") return `/records/${encodeURIComponent(source.table)}/${encodeURIComponent(source.recordId)}`;
  return `/documents/${encodeURIComponent(source.driveId)}/${encodeURIComponent(source.itemId)}`;
}

const LEVELS = ["general", "sensitive", "restricted"] as const;
export type Level = (typeof LEVELS)[number];

/**
 * The scope and level an event names: those of the most restrictive source read (the highest level; the first
 * source at that level gives the scope), else `hub-wide` and `general` (data-model §5.1). ASSUMPTION (T022): §5.1
 * does not say which scope is "most restrictive" between two team scopes; the highest-level source's is used.
 */
export function mostRestrictiveOf(read: ReadonlyArray<{ scope: string; sensitivity: Level }>): { scope: string; sensitivity: Level } {
  if (read.length === 0) return { scope: "hub-wide", sensitivity: "general" };
  let chosen = read[0];
  for (const source of read) if (LEVELS.indexOf(source.sensitivity) > LEVELS.indexOf(chosen.sensitivity)) chosen = source;
  return { scope: chosen.scope, sensitivity: chosen.sensitivity };
}
