// Alert rule `repeated_denials` (FR-013, NFR-SEC-L03): five denials for one person within ten minutes.
// The ten minutes are counted from the first of the five and include their last second (data-model.md section 4).
import type { SecurityEvent } from "../../../packages/security-domain/src/ports";

const DENIALS_TO_ALERT = 5;
const WINDOW_MILLISECONDS = 10 * 60 * 1000;

interface Denial {
  position: number;
  timeMilliseconds: number;
}

/** What is remembered about one person's denials while the list is read in order. */
interface PersonState {
  /** Denials that could still be part of the next five. */
  recent: Denial[];
  /** After an alert the window of its five is spent: denials up to this time raise no second alert. */
  spentUntilMilliseconds: number;
}

/**
 * Reads the events in the order received and returns one list of positions for each alert, in the order raised.
 * A position is the place of the event in the whole list, so other events in between are skipped over.
 */
export function findRepeatedDenialAlerts(events: readonly SecurityEvent[]): number[][] {
  const alerts: number[][] = [];
  const people = new Map<string, PersonState>();

  events.forEach((event, position) => {
    if (event.type !== "access.denied") return;
    const denial = { position, timeMilliseconds: Date.parse(event.time) };
    const person = people.get(event.user) ?? { recent: [], spentUntilMilliseconds: Number.NEGATIVE_INFINITY };
    people.set(event.user, person);

    if (denial.timeMilliseconds <= person.spentUntilMilliseconds) return;
    person.recent = person.recent.filter((earlier) => denial.timeMilliseconds - earlier.timeMilliseconds <= WINDOW_MILLISECONDS);
    person.recent.push(denial);
    if (person.recent.length < DENIALS_TO_ALERT) return;

    const lastFive = person.recent.slice(-DENIALS_TO_ALERT);
    alerts.push(lastFive.map((entry) => entry.position));
    person.spentUntilMilliseconds = lastFive[0].timeMilliseconds + WINDOW_MILLISECONDS;
    person.recent = [];
  });

  return alerts;
}
