// F-035 T011 (FR-003, FR-004, FR-010; contracts/activity-screens-ui.md UI-04): the one place a sentence about a feed item is
// made. A sentence comes only from the kind of change and a few names the caller was allowed to read; it never holds the
// words of the record itself (FR-010). Later features (F-031, F-032) build any text about a feed item with this file and
// never from other fields. Pure: no network, no state.

export type FeedRecordKind = "person" | "organisation" | "issue" | "commitment";

/** What a sentence needs. The names were read as the user; a name the user may not read is simply not given. */
export interface FeedSentenceFacts {
  /** The kind of change; null for a mention. `overdue` is worked out, never stored. */
  change: "created" | "owner-added" | "owner-removed" | "moved-organisation" | "interaction-confirmed" | "details-updated"
    | "status-changed" | "owner-changed" | "due-date-changed" | "text-updated" | "stakeholder-linked" | "overdue" | "archived" | null;
  /** The actor's name, "You" or "System". */
  actor: string;
  /** The record's current name. */
  record: string;
  recordKind: FeedRecordKind;
  /** The owner added or removed, or the new responsible person. */
  person?: string;
  ownerRole?: "primary" | "secondary";
  /** The organisation a person was moved to. */
  organisation?: string;
  interactionType?: string;
  subject?: string;
  /** Canonical field names; each is turned into words by `fieldWordsOf`, and a name not in `FIELD_WORDS` is dropped. */
  fieldNames?: readonly string[];
  /** A commitment's status code (`in-progress`) or an issue's status as written. */
  newStatus?: string;
  /** `YYYY-MM-DD`. */
  newDueDate?: string;
  /** The person or organisation an issue was linked to. */
  stakeholder?: string;
  /** For a mention: the author (to the caller) or the colleagues reached (from the caller). */
  mention?: { author?: string; recipients?: readonly string[] };
}

/**
 * Canonical field name → the words a sentence uses. Only fields that name no opinion appear here (FR-010): the test
 * checks every key against `x-data-class` in the canonical schemas. A sensitive field (an issue's state of play) gives its
 * name only, never its text. A name that is not a key is not shown.
 */
export const FIELD_WORDS: Readonly<Record<string, string>> = {
  givenName: "given name", familyName: "family name", organisation: "organisation", positionTitle: "position title",
  branch: "branch", workEmail: "work email", workPhone: "work phone", personStatus: "status", nextReviewDate: "next review date",
  source: "source", name: "name", group: "group", parentOrganisation: "parent organisation", organisationType: "organisation type",
  status: "status", earlierName: "earlier name", stateOfPlay: "state of play", description: "description",
};

/** The words for the field names the table knows, in the order given, each once. Unknown names are dropped (fail closed). */
export function fieldWordsOf(fieldNames: readonly string[]): string[] {
  const words = fieldNames.flatMap((name) => (Object.hasOwn(FIELD_WORDS, name) ? [FIELD_WORDS[name]] : []));
  return [...new Set(words)];
}

/** "a", "a and b", "a, b and c". */
export function joinWords(words: readonly string[]): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** `2026-11-27` → "27 Nov 2026". Read from the text itself, so no time zone can move the day. */
export function dateWords(isoDate: string): string {
  const [year, month, day] = isoDate.slice(0, 10).split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

const COMMITMENT_STATUS_WORDS: Readonly<Record<string, string>> = {
  "open": "Open", "in-progress": "In progress", "done": "Done", "cancelled": "Cancelled",
};

/** A commitment's status code in words; an issue's status is shown as written. */
function statusWords(kind: FeedRecordKind, status: string): string {
  return kind === "commitment" ? COMMITMENT_STATUS_WORDS[status] ?? status : status;
}

/** UI-04: "<record> (person)". The record's name and its kind, in the order the card shows them. */
const recordWords = (facts: FeedSentenceFacts): string => `${facts.record} (${facts.recordKind})`;

function mentionSentence(facts: FeedSentenceFacts): string {
  if (facts.mention?.author !== undefined) return `${facts.mention.author} mentioned you on ${recordWords(facts)}`;
  return `You mentioned ${joinWords(facts.mention?.recipients ?? [])} on ${recordWords(facts)}`;
}

/** The sentence of UI-04 for one item. */
export function feedSentence(facts: FeedSentenceFacts): string {
  const { actor } = facts;
  const record = recordWords(facts);
  switch (facts.change) {
    case null: return mentionSentence(facts);
    case "created": return `${actor} added ${record}`;
    case "owner-added": return `${actor} made ${facts.person} ${facts.ownerRole === "secondary" ? "a secondary owner of" : "the primary owner of"} ${record}`;
    case "owner-removed": return `${actor} removed ${facts.person} as ${facts.ownerRole === "secondary" ? "a secondary owner of" : "primary owner of"} ${record}`;
    case "moved-organisation": return `${actor} moved ${record} to ${facts.organisation}`;
    case "interaction-confirmed": return `${actor} recorded a ${facts.interactionType} with ${record}: ${facts.subject}`;
    case "details-updated": {
      const fields = fieldWordsOf(facts.fieldNames ?? []);
      return fields.length === 0 ? `${actor} updated ${record}` : `${actor} updated ${joinWords(fields)} on ${record}`;
    }
    case "status-changed": return `${actor} changed the status of ${record} to ${statusWords(facts.recordKind, facts.newStatus ?? "")}`;
    case "owner-changed": return `${actor} made ${facts.person} responsible for ${record}`;
    case "due-date-changed": return `${actor} changed the due date of ${record} to ${dateWords(facts.newDueDate ?? "")}`;
    case "text-updated": return `${actor} updated the ${joinWords(fieldWordsOf(facts.fieldNames ?? []))} on ${record}`;
    case "stakeholder-linked": return `${actor} linked ${record} to ${facts.stakeholder}`;
    case "overdue": return `System: ${record} is overdue`;
    case "archived": return `${actor} archived ${record}`;
  }
}
