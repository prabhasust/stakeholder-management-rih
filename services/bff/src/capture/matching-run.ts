// What one calendar matching run carries between its parts, and the three ways it can stop early (FR-007, BRU-12;
// ADR-F018-02). A stop can happen deep inside a window or a re-read, so it is thrown, and `runMatching`
// (calendar-matching.ts) is the one place that catches it.
import type { ConnectorFailureResult, ConnectorResult } from "../../../../connectors/shared/result";
import type { UserCalendar } from "../outlook/calendar-gateway";
import type { ItemMaker } from "./inbox-items";

export interface MatchingRun extends ItemMaker {
  calendar: UserCalendar;
  /** Throws `OptedOut` unless the opt-in the run started under is still the current one. Asked before every calendar
   * call and every new item, so opting out stops a run under way (FR-007). */
  stillOn(): Promise<void>;
  /** The items this run has created. */
  offered: number;
  /** The calendar pages this run has asked for, over all its windows. */
  pagesRead: number;
}

export class OptedOut extends Error {}

export class CalendarUnreadable extends Error {
  constructor(public readonly failure: ConnectorFailureResult) { super("The calendar could not be read."); }
}

export class StoreFailed extends Error {
  constructor(public readonly failure: ConnectorFailureResult) { super("The record store or the access log failed."); }
}

/** The value of a store call, or the run stops. */
export function fromStore<T>(result: ConnectorResult<T>): T {
  if (result.status === "failure") throw new StoreFailed(result);
  return result.value;
}

/** The value of a calendar call, or the run stops. */
export function fromCalendar<T>(result: ConnectorResult<T>): T {
  if (result.status === "failure") throw new CalendarUnreadable(result);
  return result.value;
}
