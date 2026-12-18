// The backend registry of the timeline building block (F-016 ADR-F016-02; contracts/timeline-building-block.md TB-01;
// FR-003). A "kind" is one sort of dated record that can appear on a timeline: an interaction here, another sort
// for a later feature. A later feature adds its kind by calling `registerTimelineEntryKind`; nothing else changes.
//
// A kind reads only through F-006's read services as the signed-in user (`call.request`). It is never given a store
// connector or a service identity, so it cannot read anything the user may not.
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import type { RegisterReader } from "../register/register-reads";
import type { RoleLensChoice } from "../role-lens/lens-input";

/** Where an entry sits on the timeline: overdue and upcoming come before history. */
export type TimelineGroup = "overdue" | "upcoming" | "history";

/** The record types that have a timeline (the contract's RecordType). */
export type TimelineRecordType = "person" | "organisation";

/** The filters a timeline can be given (data-model section 4). */
export type TimelineFilterName = "from" | "to" | "type" | "role" | "topic" | "person" | "owner" | "q";

/** The filters the user chose. A filter that is not set is absent. */
export type TimelineFilterValues = Partial<Record<TimelineFilterName, string>>;

/** The entry as the contract's TimelineEntry gives it to the web app. */
export interface TimelineEntry {
  /** The id of the kind that made the entry. */
  kind: string;
  id: string;
  group: TimelineGroup;
  /** True for an entry the hub made itself, so the block shows it differently from one a person made. */
  systemEntry: boolean;
  /** An ISO 8601 date and time. */
  date: string;
  hasTime: boolean;
  type?: { code: string; name: string; retired: boolean };
  subject: string;
  status: { word: string; tone: "good" | "steady" | "cooling" | "risk" | "overdue" };
  people: Array<{
    id: string;
    displayName: string;
    organisationName: string | null;
    roles: Array<{ id: string; name: string; retired: boolean }>;
  }>;
  /** Null when the user may not see it. */
  summary: string | null;
  source: { sourceType: string } | null;
  /** The hub address of the entry's own page. */
  path: string;
}

/** What a kind needs to know to read one page for one timeline. */
export interface TimelineKindCall {
  /** F-014's reader over F-006's read services for the signed-in user: every read is made as the user and checked again. */
  reader: RegisterReader;
  subject: { recordType: TimelineRecordType; recordId: string };
  /** The people the timeline is about: the person itself, or an organisation's people (research R-04). */
  subjectPeople: readonly string[];
  filters: TimelineFilterValues;
  /** The current time, used to say whether an entry is upcoming or history. */
  now: Date;
  /** The role lens (F-015): absent, or with both roles null, is "All contexts". */
  lens?: RoleLensChoice;
}

/** True when the lens has at least one role chosen. */
export const lensIsSet = (lens: RoleLensChoice | undefined): lens is RoleLensChoice =>
  lens !== undefined && (lens.internalRole !== null || lens.externalRole !== null);

/**
 * The place of an entry in the order: group first, then date, then subject, then id.
 * `dateKey` is the date in milliseconds; it counts up for overdue and upcoming entries and down for history.
 */
export interface SortKey {
  groupRank: number;
  dateKey: number;
  /** The subject in lower case, so "alpha" and "Alpha" sit together. */
  subjectKey: string;
  id: string;
}

/** One page from one kind. */
export interface KindPage {
  /** Entries in sort order, strictly after the `after` key, at most `limit`. */
  entries: TimelineEntry[];
  /** True when the kind holds more entries after these. */
  hasMore: boolean;
  /**
   * Set when the kind stopped reading before it could fill the page: it has given every entry before this place, and may
   * hold more from here on. The next page carries on from here, even when this one has no entry (FR-006).
   */
  readUpTo?: SortKey;
}

/** The values a kind's filters may offer, taken only from entries the user may open (contract TimelineFilterChoices). */
export interface KindChoices {
  types: Array<{ code: string; name: string; retired: boolean }>;
  roles: Array<{ id: string; name: string; retired: boolean }>;
  topics: Array<{ id: string; name: string; retired: boolean }>;
  people: Array<{ id: string; displayName: string }>;
  owners: Array<{ id: string; displayName: string }>;
  /** False when the kind stopped at its scan limit with more entries to look at. */
  complete: boolean;
}

/** One kind of dated record that can appear on a timeline. */
export interface TimelineEntryKind {
  /** Lower-case words joined by "-", at most 30 characters, for example "interaction". */
  id: string;
  /** The record types whose timeline this kind adds entries to. */
  recordTypes: readonly TimelineRecordType[];
  /** The filters this kind can apply. When any other filter is chosen it adds nothing (FR-003). */
  supportedFilters: readonly TimelineFilterName[];
  /**
   * True when the kind applies the role lens to its entries (F-015 FR-022). A kind that does not say so adds its entries
   * under "All contexts" and none while a role is chosen, so a chosen role never shows an entry it was not applied to.
   */
  supportsLens?: boolean;
  /** Up to `limit` entries strictly after `after` (null for the first page), in sort order. */
  page(call: TimelineKindCall, after: SortKey | null, limit: number): Promise<KindPage>;
  /**
   * The distinct filter values over its entries the user may open, looking at no more than `scanLimit` of them.
   * ASSUMPTION (T027): optional, so a kind with no filters (the test kind of Story 8) need not give one.
   */
  choices?(call: TimelineKindCall, scanLimit: number): Promise<KindChoices>;
}

/**
 * Thrown by a kind when a read it made through F-006 failed. It carries the failure, so the door can answer with the
 * same problem every read door gives (503, 429, log unavailable), and the page fails whole.
 */
export class TimelineReadFailure extends Error {
  public constructor(public readonly failure: ConnectorFailureResult) {
    super("A timeline read failed.");
  }
}

const KIND_ID_PATTERN = /^[a-z][a-z-]{0,29}$/;
const kindsById = new Map<string, TimelineEntryKind>();

/**
 * Adds a kind. Returns the way to take it away again.
 * @throws Error when the id is not allowed or another kind already uses it
 */
export function registerTimelineEntryKind(kind: TimelineEntryKind): () => void {
  if (!KIND_ID_PATTERN.test(kind.id)) throw new Error(`The timeline kind id "${kind.id}" is not allowed.`);
  if (kindsById.has(kind.id)) throw new Error(`A timeline kind with the id "${kind.id}" is already registered.`);
  kindsById.set(kind.id, kind);
  return () => {
    // Only this registration is removed, not a later one with the same id.
    if (kindsById.get(kind.id) === kind) kindsById.delete(kind.id);
  };
}

/** The registered kinds that add entries to this record type's timeline and support every chosen filter. */
export function kindsFor(recordType: TimelineRecordType, filters: TimelineFilterValues, lens?: RoleLensChoice): TimelineEntryKind[] {
  const chosen = (Object.keys(filters) as TimelineFilterName[]).filter((name) => filters[name] !== undefined);
  return [...kindsById.values()].filter(
    (kind) => kind.recordTypes.includes(recordType)
      && chosen.every((name) => kind.supportedFilters.includes(name))
      // A kind that does not apply the lens adds nothing while a role is chosen (F-015 FR-022).
      && (!lensIsSet(lens) || kind.supportsLens === true),
  );
}
