// F-022 T029, T036 (FR-014, FR-019, FR-023; data-model section 3): the status of a position as one viewer sees it. The stored status is the
// position's lifecycle (never-approved, approved, retired); what a person sees also depends on which version of it they may
// open. A version they may not open is not in `visibleVersions`, so it changes nothing here and nothing is given away.
export type ViewerStatus = "draft" | "in-review" | "approved" | "retired" | "discarded";

type Row = Readonly<Record<string, unknown>>;
const isOpen = (version: Row) => version.status === "draft" || version.status === "in-review";

/**
 * - retired and approved positions show that status to anyone who may open them (an open version is a marker, not a status);
 * - a never-approved position shows its open version's status to the version's audience;
 * - a never-approved position whose every version is discarded shows "discarded" to the people who may still open it.
 */
export function viewerStatusOf(positionStatus: unknown, visibleVersions: readonly Row[]): ViewerStatus {
  if (positionStatus === "retired") return "retired";
  if (positionStatus === "approved") return "approved";
  const open = visibleVersions.find(isOpen);
  return open === undefined ? "discarded" : (open.status as "draft" | "in-review");
}

/** The marker an approved position shows its open version's audience: "Draft v4 in progress", "v4 in review". Nothing for anyone else. */
export interface OpenVersionMarker { number: number; status: "draft" | "in-review" }

/**
 * Present only when the position is approved and the viewer may see an open version of it. `visibleVersions` holds only versions the
 * viewer may open (the store drops the rest), so a hidden open version gives no marker and no sign that it exists (FR-019).
 */
export function openVersionMarkerOf(positionStatus: unknown, visibleVersions: readonly Row[]): OpenVersionMarker | undefined {
  if (positionStatus !== "approved") return undefined;
  const open = visibleVersions.find(isOpen);
  return open === undefined ? undefined : { number: Number(open.versionNumber), status: open.status as OpenVersionMarker["status"] };
}

/** The words of a marker (UI-03). */
export const openVersionWords = (marker: OpenVersionMarker): string =>
  (marker.status === "draft" ? `Draft v${marker.number} in progress` : `v${marker.number} in review`);

/** The title, type and issue a card, a type or issue filter and a search use (data-model section 3). */
export interface CardValues { title: unknown; positionType: unknown; issue: unknown }

/**
 * A never-approved position with an open version is shown by that version (only its audience sees it). Anything else keeps the position
 * row's own values: an approved position's card says "Approved", and FR-019 forbids the approved mark on draft content; a
 * never-approved position whose every version is discarded takes the row's (a discard copies nothing).
 */
export function cardValuesOf(positionStatus: unknown, row: Row, visibleVersions: readonly Row[]): CardValues {
  const open = visibleVersions.find(isOpen);
  if (positionStatus === "never-approved" && open !== undefined) return { title: open.proposedTitle, positionType: open.proposedType, issue: open.proposedIssue };
  return { title: row.title, positionType: row.positionType, issue: row.issue };
}

/** The date in Canberra time, as `YYYY-MM-DD`. */
function canberraDay(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** FR-023: a position that is not retired and whose next review date is before today (Canberra time) is overdue. */
export function reviewOverdueOf(positionStatus: unknown, nextReviewDate: unknown, now: Date): boolean {
  if (positionStatus === "retired" || typeof nextReviewDate !== "string") return false;
  return nextReviewDate.slice(0, 10) < canberraDay(now);
}
