// F-025 T017 (FR-006): the one definition of "the latest assessment". Everything that shows a status, a place or a flag
// (the pill, the priority list, the map, the heat map, needs attention) takes it from here, so they never disagree.
// The latest is the assessment with the latest `assessedOn`. Two with the same `assessedOn` are told apart by
// `createdOn` (saved later is later), then by id (the greater id is later), so the answer never depends on the order
// the store returned them in.

/** The three values the order reads. Dates are ISO 8601 text, which sorts the same as the times they name. */
export interface AssessmentStamp {
  id: string;
  assessedOn: string;
  createdOn: string;
}

/** Negative when `a` is later than `b`, so a sort puts the newest first. */
function newestFirst(a: AssessmentStamp, b: AssessmentStamp): number {
  return b.assessedOn.localeCompare(a.assessedOn) || b.createdOn.localeCompare(a.createdOn) || b.id.localeCompare(a.id);
}

/** A copy of the list, newest first. The first entry is the latest assessment. */
export function assessmentsNewestFirst<Assessment extends AssessmentStamp>(assessments: readonly Assessment[]): Assessment[] {
  return [...assessments].sort(newestFirst);
}

/** The latest assessment, or null when there is none. */
export function latestAssessmentOf<Assessment extends AssessmentStamp>(assessments: readonly Assessment[]): Assessment | null {
  return assessmentsNewestFirst(assessments)[0] ?? null;
}
