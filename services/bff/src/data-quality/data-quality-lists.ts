// F-031 T042, T050, T058 (FR-003, FR-005, FR-007, FR-010, FR-011; data-model sections 4 and 5; contract `DataQualityItem`): the Data quality
// lists, worked out per request over the stewarded records the user may open (stewarded-records.ts), never stored. This file holds the
// lists built so far (`no-steward`, `reviews-due`, `stale`); the others are added by the tasks of their own phases. Each item says what
// it is, who stewards it, its review date and why it is listed, and the actions the user may take on it (every action door decides again).
import type { UserAccess } from "../../../../packages/access-model";
import { reviewState, type ReviewState } from "../../../../packages/data-quality-rules";
import { factsOf } from "../access/record-facts";
import type { GroupsOf } from "../activity/colleagues";
import type { HubUserRef } from "../register/register-views";
import { actionsOf, isInternalPerson, RECERTIFIABLE_TYPES, STEWARDED_TABLES, type DataQualityActions, type StewardedType } from "./record-flags";
import type { LeaverPart } from "./leaver-handover";
import type { StaleReadings } from "./stale-readings";
import { stewardStateOf, type StewardState } from "./steward-eligibility";
import { nameOfRecord, type StewardedRow } from "./stewarded-records";

export type ListId = "reviews-due" | "stale" | "unverified" | "no-steward" | "leaver-handover";
export const LIST_IDS: readonly ListId[] = ["reviews-due", "stale", "unverified", "no-steward", "leaver-handover"];
export const isListId = (value: string | undefined): value is ListId => LIST_IDS.includes(value as ListId);

/** The lists built so far; each later phase adds its own. */
export const BUILT_LISTS: readonly ListId[] = ["no-steward", "reviews-due", "stale", "unverified", "leaver-handover"];

/** `mine`: records the viewer stewards. `all`: every record the viewer may open. `no-steward` and `leaver-handover` always show all. */
export type View = "mine" | "all";
export const LISTS_THAT_IGNORE_VIEW: readonly ListId[] = ["no-steward", "leaver-handover"];

export type ItemReason =
  | "no-steward" | "steward-left" | "steward-no-role" | "steward-cannot-open" | "review-overdue" | "review-due-today"
  | "no-contact" | "moved" | "left" | "unverified" | "leaver-part";

export interface DataQualityItem {
  recordType: StewardedType;
  id: string;
  version: string;
  name: string;
  personType?: "external" | "internal";
  steward: HubUserRef | null;
  nextReviewDate: string | null;
  reviewState: ReviewState;
  reasons: ItemReason[];
  /** Handover only: the leaver and the parts they hold. */
  leaver?: HubUserRef;
  parts?: LeaverPart[];
  sensitivity: "general" | "sensitive" | "restricted";
  actions: DataQualityActions;
}

/** One record on a list and why it is there. */
export interface ListMatch { entry: StewardedRow; reasons: ItemReason[]; leaver?: string; parts?: LeaverPart[] }

/** What a list is worked out from. `today` is the Canberra date; `viewer` is the signed-in hub user's id. */
export interface ListContext {
  rows: readonly StewardedRow[]; groupsOf: GroupsOf; settings: Parameters<typeof stewardStateOf>[0]["settings"];
  today: string; view: View; viewer: string;
}

/** What the `stale` list is worked out from besides the context: the internal people the directory marked Moved or Left, and the reasons. */
export interface StaleContext extends ListContext { departed: readonly StewardedRow[]; stale: StaleReadings }

/**
 * The records the `stale` list asks about, so that nothing is read for a record that cannot be on it: in the `mine` view only the viewer's
 * own, in the `all` view every record and also the internal people the directory marked Moved or Left (data-model section 4).
 */
export function staleCandidates(context: Pick<ListContext, "rows" | "view" | "viewer"> & { departed: readonly StewardedRow[] }): StewardedRow[] {
  if (context.view === "all") return [...context.rows, ...context.departed];
  return context.rows.filter((entry) => text(entry.row.steward) === context.viewer);
}

/** The words of a steward state as an item reason: the first that applies (data-model section 4). */
const REASON_OF_STATE: Record<Exclude<StewardState, "named">, ItemReason> = {
  none: "no-steward", left: "steward-left", "no-role": "steward-no-role", "cannot-open": "steward-cannot-open",
};
const REASON_OF_REVIEW = { overdue: "review-overdue", "due-today": "review-due-today" } as const;

const text = (value: unknown): string | undefined => (typeof value === "string" && value !== "" ? value : undefined);
const sensitivityOf = (value: unknown): DataQualityItem["sensitivity"] => (value === "general" || value === "sensitive" ? value : "restricted");
const reviewDateOf = (entry: StewardedRow): string | null => text(entry.row.nextReviewDate)?.slice(0, 10) ?? null;

/** The review state of a record today. An issue has no review date, so it is `none` whatever it holds (Q6). */
export const reviewStateOf = (entry: StewardedRow, today: string): ReviewState =>
  entry.type === "issue" ? "none" : reviewState(reviewDateOf(entry), today);

/** The records of the `no-steward` list: every stewarded record whose steward is not an eligible named user. */
function noStewardMatches(context: ListContext): ListMatch[] {
  const found: ListMatch[] = [];
  for (const entry of context.rows) {
    const state = stewardStateOf({ steward: text(entry.row.steward), groupsOf: context.groupsOf, settings: context.settings, facts: factsOf(STEWARDED_TABLES[entry.type], entry.row) });
    if (state !== "named") found.push({ entry, reasons: [REASON_OF_STATE[state]] });
  }
  return found;
}

/** The records of `reviews-due`: external people, organisations and positions whose review is overdue or due today; `mine` is the viewer's own. */
function reviewsDueMatches(context: ListContext): ListMatch[] {
  const found: ListMatch[] = [];
  for (const entry of context.rows) {
    if (!RECERTIFIABLE_TYPES.includes(entry.type)) continue;
    if (context.view === "mine" && text(entry.row.steward) !== context.viewer) continue;
    const state = reviewStateOf(entry, context.today);
    if (state === "overdue" || state === "due-today") found.push({ entry, reasons: [REASON_OF_REVIEW[state]] });
  }
  return found;
}

/** The records of `unverified`: external people and organisations not yet marked verified; `mine` is the viewer's own. */
function unverifiedMatches(context: ListContext): ListMatch[] {
  return context.rows
    .filter((entry) => entry.type === "person" || entry.type === "organisation")
    .filter((entry) => entry.row.verified === false && (context.view === "all" || text(entry.row.steward) === context.viewer))
    .map((entry): ListMatch => ({ entry, reasons: ["unverified"] }));
}

/** The records of `stale`: those with a stale reason for this viewer, each with its reasons in the rule's order. */
export function staleMatches(context: StaleContext): ListMatch[] {
  const found: ListMatch[] = [];
  for (const entry of staleCandidates(context)) {
    const reasons = context.stale.reasonsOf(entry.row.id);
    if (reasons.length > 0) found.push({ entry, reasons });
  }
  return found;
}

/** The records of a list that is built (not `stale`, which also needs a StaleContext: `staleMatches`); the caller has checked `BUILT_LISTS`. */
export function matchesOfList(list: Exclude<ListId, "stale" | "leaver-handover">, context: ListContext): ListMatch[] {
  if (list === "reviews-due") return reviewsDueMatches(context);
  if (list === "unverified") return unverifiedMatches(context);
  return noStewardMatches(context);
}

/** The ids of the stewards the matches name, for one read of their names. */
export const stewardIdsOf = (matches: readonly ListMatch[]): string[] => matches.flatMap(({ entry, leaver }) => [text(entry.row.steward), leaver].filter((id): id is string => id !== undefined));

/** One item of the list. `names` holds the stewards' names; a steward whose name is unknown is shown as "Hub user". */
export function itemOf(match: ListMatch, user: UserAccess, names: ReadonlyMap<string, HubUserRef>, today: string): DataQualityItem {
  const { entry: { type, row }, reasons } = match;
  // An internal person has no steward and no review date, whatever the row holds (FR-029).
  const internal = isInternalPerson(type, row);
  const stewardId = internal ? undefined : text(row.steward);
  return {
    recordType: type,
    id: row.id,
    version: row.version,
    name: nameOfRecord(type, row),
    ...(type === "person" ? { personType: internal ? "internal" as const : "external" as const } : {}),
    steward: stewardId === undefined ? null : names.get(stewardId) ?? { id: stewardId, displayName: "Hub user" },
    nextReviewDate: internal ? null : reviewDateOf(match.entry),
    reviewState: internal ? "none" : reviewStateOf(match.entry, today),
    reasons,
    ...(match.leaver === undefined ? {} : { leaver: names.get(match.leaver) ?? { id: match.leaver, displayName: "Hub user" }, parts: match.parts }),
    sensitivity: sensitivityOf(row.sensitivity),
    actions: actionsOf(user, type, row, factsOf(STEWARDED_TABLES[type], row)),
  };
}

/** Review date first (a record with none last), then name, then id: a fixed order, so a page and the next never repeat or skip one. */
export function byDateNameId(first: DataQualityItem, second: DataQualityItem): number {
  const dateOrder = (first.nextReviewDate ?? "9999-12-31").localeCompare(second.nextReviewDate ?? "9999-12-31");
  return dateOrder || first.name.localeCompare(second.name) || first.id.localeCompare(second.id);
}
