// F-016 T031 (FR-025, FS-INT-03): the three places on an interaction's page where later features add follow-up work:
// "Add commitment" (F-021), "Add issue" (F-022) and "Add risk" (F-023). A place is empty until its feature fills it, and an
// empty place is not shown (F-013 FR-016). When a feature fills one it says which kind of record the place creates, so the
// page can offer it only to a user whose own rights let them create that record (F-006 `create`; no role is named here).
// Nothing is filled in F-016, so every interaction lists no place until a later feature registers one.
import type { TableName } from "../../../../packages/canonical-model/types";

/** The three places, in the order the page lists them (contract InteractionView `followUpPlaces`). */
export const FOLLOW_UP_PLACES = ["add-commitment", "add-issue", "add-risk"] as const;
export type FollowUpPlace = typeof FOLLOW_UP_PLACES[number];

export interface FollowUpRegistration {
  place: FollowUpPlace;
  /** The kind of record the place creates: the one the user's `create` right is asked about. */
  table: TableName;
}

const filled = new Map<FollowUpPlace, FollowUpRegistration>();

/** Fills a place. Returns the way to empty it again. A second registration of the same place replaces the first. */
export function registerFollowUpPlace(registration: FollowUpRegistration): () => void {
  filled.set(registration.place, registration);
  return () => {
    if (filled.get(registration.place) === registration) filled.delete(registration.place);
  };
}

/** The places a feature has filled, in the page's order. */
export function filledFollowUpPlaces(): FollowUpRegistration[] {
  return FOLLOW_UP_PLACES.flatMap((place) => filled.get(place) ?? []);
}
