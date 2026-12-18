// The places a feature fills for the interaction feature to show (F-016 contracts/timeline-building-block.md TB-02, FR-025).
// Two lists, each empty until a feature fills it, and nothing is shown for an empty list:
// - The timeline's actions: "Log an interaction" from F-016, and the actions later features fill (F-018, F-021). The block
//   offers an action only when the user's access allows `create` on the action's record class, the same rule as F-013's
//   quick create. The block names none of them, so a feature adds its own by registering it (SC-008).
// - The interaction page's follow-up places, which F-021 to F-023 fill. The page offers one only when a feature has filled
//   it and the door lists it for this user.
// Both only guide the user: the door that creates the record decides again on the server.
import { useSyncExternalStore } from "react";
import type { KindClass } from "../records/quick-create-registry";
import type { TimelineSubject } from "./timeline-client";

/** A list that tells its readers when it changes, as React's `useSyncExternalStore` wants. */
function createPlaceList<Place>() {
  let places: readonly Place[] = [];
  const listeners = new Set<() => void>();
  const notify = () => { for (const listener of listeners) listener(); };
  return {
    /** Adds `place`, taking away any earlier one `replaces` names. Returns the way to take it away again. */
    add(place: Place, replaces: (earlier: Place) => boolean): () => void {
      places = [...places.filter((earlier) => !replaces(earlier)), place];
      notify();
      return () => {
        places = places.filter((registered) => registered !== place);
        notify();
      };
    },
    use(): readonly Place[] {
      return useSyncExternalStore(
        (listener) => {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
        () => places,
        () => places,
      );
    },
  };
}

// ----- the timeline's actions -----

export interface TimelineQuickAction {
  /** Names the action, for example "log-an-interaction". A second action with the same key replaces the first. */
  key: string;
  label: string;
  /** The record class the action creates; the user needs `create` on it. */
  kindClass: KindClass;
  /** Starts the entry. It is told whose timeline it was asked from, so the new entry can begin linked to that subject. */
  run: (subject: TimelineSubject) => void;
}

/** The key of the logging action, which the record header offers as "Log interaction" and the block leaves out. */
export const LOG_INTERACTION_ACTION_KEY = "log-an-interaction";

const quickActions = createPlaceList<TimelineQuickAction>();

/** Adds one action. Returns the way to take it away again. */
export function registerTimelineQuickAction(action: TimelineQuickAction): () => void {
  return quickActions.add(action, (earlier) => earlier.key === action.key);
}

/** The registered actions, read again whenever one is added or taken away. */
export const useTimelineQuickActions = quickActions.use;

// ----- the interaction page's follow-up places -----

/** A place, named as the door lists it (contract InteractionView `followUpPlaces`). The interaction page knows the three names. */
export type FollowUpPlaceKey = string;

/** What a feature is handed when its place is chosen: the interaction, and each of its people with their roles. */
export interface FollowUpHandOver {
  interactionId: string;
  people: Array<{ personId: string; displayName: string; roles: Array<{ roleId: string; roleName: string }> }>;
}

export interface FollowUpPlaceRegistration {
  place: FollowUpPlaceKey;
  /** Starts the new record, which then opens linked to the interaction and its people. */
  run: (handOver: FollowUpHandOver) => void;
}

const followUpPlaces = createPlaceList<FollowUpPlaceRegistration>();

/** Fills one place. A second registration of the same place replaces the first. Returns the way to empty it again. */
export function registerFollowUpPlace(registration: FollowUpPlaceRegistration): () => void {
  return followUpPlaces.add(registration, (earlier) => earlier.place === registration.place);
}

/** The places features have filled, read again whenever one is filled or emptied. */
export const useFollowUpPlaces = followUpPlaces.use;
