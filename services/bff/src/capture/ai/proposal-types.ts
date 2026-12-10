// F-020 T010: the one list of identifiers for AI capture (data-model.md section 1 and 2.1). Every other file of
// services/bff/src/capture/ai/ takes its state, value, view and outcome names from here and spells them the same way.
// FR-002, FR-015, FR-026.
import { AI_ENABLED_FIELDS } from "../../assistant/ai-enabled-fields";

/** 1.1: the capture fields the AI may propose. F-019 owns the list; F-020 adds none, so this only reads it. */
export const AI_CAPTURE_FIELDS: readonly string[] = AI_ENABLED_FIELDS.filter((field) => field.table === "capture-item").map((field) => field.column);

/** 1.2: what a person has decided about one shown value. `ai_suggested` means no decision yet. */
export const VALUE_STATES = ["ai_suggested", "accepted", "edited", "rejected"] as const;
export type ValueState = (typeof VALUE_STATES)[number];

/** 1.2: F-005's outcome of a log row once the item is closed. A row with no outcome yet holds `null`, not a word. */
export const LOG_ACTIONS = ["accepted", "edited", "rejected"] as const;
export type LogAction = (typeof LOG_ACTIONS)[number];

/** 1.3: what the review screen is told about the proposal (`proposalState` of the reply). */
export const PROPOSAL_VIEW_STATES = ["shown", "preparing", "switched_off", "not_available", "not_for_notes", "opted_out", "source_gone", "closed"] as const;
export type ProposalViewState = (typeof PROPOSAL_VIEW_STATES)[number];

/**
 * 1.4: the ten outcomes of an AI query entry for a capture proposal request. Five are F-019's (`ai_switched_off`,
 * `ai_unavailable`, `throttled`, `timeout`, `bad_data`); the other five are added by CR-F020-02.
 */
export const F020_AI_OUTCOMES = [
  "proposed", "ai_switched_off", "not_sent_note", "not_sent_opted_out", "source_gone", "ai_unavailable", "throttled", "timeout", "bad_data", "discarded_item_closed",
] as const;
export type CaptureAiOutcome = (typeof F020_AI_OUTCOMES)[number];

/** 2.1: where the stored proposal of one capture item is in its life (the `state` of `aiProposal`). */
export const AI_PROPOSAL_STATES = ["requested", "stored", "confirming"] as const;
export type AiProposalStateName = (typeof AI_PROPOSAL_STATES)[number];

/** A commitment that confirm has agreed to create and phase 2 still has to write (data-model 2.1). */
export interface PendingCommitment {
  row: string;
  commitment: string;
  title: string;
  madeBy: "client" | "stakeholder";
  owner: string;
  dueDate: string;
  status: "open" | "in-progress";
}

/** What phase 1 of a confirm decided for one log row. `person` is set only for a row about a person. */
export interface RowOutcome {
  row: string;
  action: LogAction;
  person?: string;
}

/**
 * A person the assistant named whom the user could open when the proposal was stored, with the name as written. It holds no
 * more than a row's value does, and lets a later view list the name as not known if the user loses the record (FS-ACC-09).
 */
export interface NamedPerson { personId: string; name: string }

/**
 * The JSON held in the `aiProposal` column of a capture item. It never holds a suggested value: those are in the
 * log rows, so a restricted value cannot leak through the item (ADR-F020-01).
 */
export type AiProposalState =
  /** `fromVersion` is the version of the item the claim replaced, so a screen that read the item before the claim can still send it (T062). */
  | { state: "requested"; requestId: string; requestedOn: string; fromVersion?: string }
  | { state: "stored"; requestId: string; storedOn: string; rowCount: number; notKnownNames: string[]; namedPeople?: NamedPerson[] }
  | { state: "confirming"; requestId: string; interactionId: string; outcomes: RowOutcome[]; commitments: PendingCommitment[] };
