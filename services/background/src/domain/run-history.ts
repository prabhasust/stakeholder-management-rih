// Builds run history entries and refuses anything about a person (FR-004, D-B1, D-B2, T-05).
// The run history is class `general`: it holds references, counts and categories, never a user id,
// a token, a contact detail, the hub-user list or a refused recipient.
import type {
  DiscardReasonCategory, FailureCategory, RunOutcome, StartedBy, TriggerRefusalReason,
} from "./job";

export interface HeldAsideAction {
  action: "send-back" | "discard";
  at: string;
  /** A discard carries one fixed category; free text lives only in the audit record (DEC-F012-05). */
  reasonCategory?: DiscardReasonCategory;
  auditRecordRef: string;
  itemRef: string;
}

export interface RunHistoryEntry {
  runId: string;
  jobId: string;
  startedBy: StartedBy;
  late: boolean;
  firstMissedTime?: string;
  missedCount?: number;
  triggeringEventTime?: string;
  resultReadyTime?: string;
  startTime: string;
  endTime?: string;
  outcome: RunOutcome;
  itemsHandled: number;
  itemsDone: number;
  itemsHeldAside: number;
  itemsRejected: number;
  itemsWaiting: number;
  retries: number;
  failureCategory?: FailureCategory;
  refusal?: { reasonCategory: TriggerRefusalReason };
  refusedRecipientCount: number;
  recipientRefusalReason?: "not-a-hub-user";
  omittedFieldNames: string[];
  requestIdentifier: string;
  auditRecordRef?: string;
  activeRunRef?: string;
  heldAsideActions?: HeldAsideAction[];
}

export type RunHistoryInput =
  Pick<RunHistoryEntry, "runId" | "jobId" | "startedBy" | "startTime" | "requestIdentifier">
  & Partial<Omit<RunHistoryEntry, "runId" | "jobId" | "startedBy" | "startTime" | "requestIdentifier">>;

const DECLARED_FIELDS: ReadonlySet<string> = new Set([
  "runId", "jobId", "startedBy", "late", "firstMissedTime", "missedCount", "triggeringEventTime",
  "resultReadyTime", "startTime", "endTime", "outcome", "itemsHandled", "itemsDone", "itemsHeldAside",
  "itemsRejected", "itemsWaiting", "retries", "failureCategory", "refusal", "refusedRecipientCount",
  "recipientRefusalReason", "omittedFieldNames", "requestIdentifier", "auditRecordRef", "activeRunRef",
  "heldAsideActions",
]);

// A contact detail (an address with @), a mock token or a bearer header must never be in a value.
const PERSON_DATA_IN_VALUE = /@|MOCK-TOKEN-|Bearer\s/i;

/** Builds one entry with its defaults, or refuses it by naming the field or value that is not allowed. */
export function createRunHistoryEntry(input: RunHistoryInput): RunHistoryEntry {
  for (const field of Object.keys(input)) {
    if (!DECLARED_FIELDS.has(field)) throw new Error(`Run history refuses the field ${field}: it is not declared`);
  }
  assertNoPersonData(input);

  const entry: RunHistoryEntry = {
    late: false,
    outcome: "running",
    itemsHandled: 0,
    itemsDone: 0,
    itemsHeldAside: 0,
    itemsRejected: 0,
    itemsWaiting: 0,
    retries: 0,
    refusedRecipientCount: 0,
    omittedFieldNames: [],
    ...definedFieldsOf(input),
  };
  return entry;
}

function definedFieldsOf(input: RunHistoryInput): RunHistoryInput {
  return Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined)) as RunHistoryInput;
}

function assertNoPersonData(value: unknown): void {
  if (typeof value === "string") {
    if (PERSON_DATA_IN_VALUE.test(value)) throw new Error("Run history refuses a value that holds a contact detail or a token");
  } else if (Array.isArray(value)) {
    value.forEach(assertNoPersonData);
  } else if (typeof value === "object" && value !== null) {
    Object.values(value).forEach(assertNoPersonData);
  }
}
