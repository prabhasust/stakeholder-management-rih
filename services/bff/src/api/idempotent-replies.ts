// Idempotency-Key for F-006's changing routes and the access report export (BE-13, API-08; contracts/access-bff.openapi.yaml `IdempotencyKey`):
// "A repeat with the same key within 24 hours returns the first reply and is not logged twice." The first reply is
// kept in this process, keyed by the caller's verified object id, the route and the key, so one user's key never
// returns another user's reply. A repeat is decided first against the current settings, then its input is checked, and
// only then is the kept reply given (pr feedback 3 item 1): a refused repeat is refused and logged on every repeat, an
// allowed repeat with bad input gets the 400, and an allowed repeat with valid input gets the kept reply with no store
// call, log entry or event.
//
// Kept in memory, as F-008's elevation route keeps its replies (`elevation-routes.ts`): a restart forgets them, and a
// repeat after a restart is then decided afresh (the store's If-Match still refuses a stale version). ASSUMPTION: the
// contract names no store for replies; a durable one would be a new store and need an ADR.
import type { RouteOutcome } from "./access-settings-routes";

/** The contract's window: a repeat within 24 hours gets the first reply. */
export const IDEMPOTENCY_WINDOW_MILLISECONDS = 24 * 60 * 60 * 1000;
/** The key is a uuid (contract `format: uuid`). */
const KEY_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface KeptReply<Outcome> {
  outcome: Outcome;
  keptAt: number;
}

/** The replies of one kind of route: JSON routes keep a RouteOutcome, the access report export its CSV page (T089). */
export interface IdempotentReplies<Outcome = RouteOutcome> {
  /** True when the header is present and a uuid; otherwise the route answers 400 naming `Idempotency-Key`. */
  isValidKey(key: string | undefined): key is string;
  /** The first reply to this caller's route and key within the window, if there was one. */
  replayOf(callerId: string, route: string, key: string): Outcome | undefined;
  /** Keeps a reply for its window. */
  keep(callerId: string, route: string, key: string, outcome: Outcome): void;
}

export function createIdempotentReplies<Outcome = RouteOutcome>(now: () => number = Date.now): IdempotentReplies<Outcome> {
  const kept = new Map<string, KeptReply<Outcome>>();
  const keyOf = (callerId: string, route: string, key: string) => `${callerId} ${route} ${key.toLowerCase()}`;

  /** Drops replies older than the window, so the map holds only what a repeat can still get. */
  function dropExpired(): void {
    const time = now();
    for (const [mapKey, reply] of kept) if (time - reply.keptAt >= IDEMPOTENCY_WINDOW_MILLISECONDS) kept.delete(mapKey);
  }

  return {
    isValidKey: (key): key is string => key !== undefined && KEY_PATTERN.test(key),
    replayOf(callerId, route, key) {
      dropExpired();
      return kept.get(keyOf(callerId, route, key))?.outcome;
    },
    keep(callerId, route, key, outcome) {
      kept.set(keyOf(callerId, route, key), { outcome, keptAt: now() });
    },
  };
}
