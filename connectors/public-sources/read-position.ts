// The read position of CON-15: where a caller has read up to, and how a read moves it (FR-013, NFR-INT-03;
// ADR-F037-03). The connector keeps no state. A position is the time read up to plus the ids already returned at
// exactly that time; the caller hands it back on the next read.
// Why the ids: a source's read is inclusive (it returns items at the position's own time again), so a position
// holding only a time would return those items twice, and one that skipped that time would lose an item that
// arrives late with the same time. Listing the ids at the boundary does neither.
import type { FeedName, ReadPosition } from "./port";

/** The most ids a position may list. It is also the page size, so one full page at one instant still fits. */
export const MOST_SEEN_AT_SINCE = 200;

/** An item as the position rules see it: its id and the time that orders it (`changedAt` or `publishedAt`). */
export interface TimedItem {
  itemId: string;
  time: string;
}

/** What is wrong with a position or a start: the field's name, never its value. The connector turns it into `bad_data`. */
export interface PositionProblem {
  fieldName: "feed" | "organisationName" | "since" | "seenAtSince";
  reason: string;
}

const millisecondsOf = (time: string): number => Date.parse(time);

function problemWithTime(since: string, now: Date): PositionProblem | undefined {
  const sinceMilliseconds = millisecondsOf(since);
  if (Number.isNaN(sinceMilliseconds)) return { fieldName: "since", reason: "the time is not a date-time" };
  if (sinceMilliseconds > now.getTime()) return { fieldName: "since", reason: "the time is in the future" };
  return undefined;
}

/** Checks the arguments of `startPosition`: a time that is not in the future, and an organisation for the directory feed. */
export function problemWithStart(feed: FeedName, since: string, organisationName: string | undefined, now: Date): PositionProblem | undefined {
  if (feed === "directory" && !organisationName) return { fieldName: "organisationName", reason: "the directory feed needs an organisation" };
  return problemWithTime(since, now);
}

/**
 * Checks a position handed back for a read of `feed`. The read has only the position, so "another organisation" cannot
 * be compared with anything before the call: what is checked is that the position names an organisation exactly when it
 * belongs to the directory feed. A source's reply that holds another organisation's change is a per-item matter.
 */
export function problemWithPosition(position: ReadPosition, feed: FeedName, now: Date): PositionProblem | undefined {
  if (position.feed !== feed) return { fieldName: "feed", reason: "the position belongs to the other feed" };
  const namesOrganisation = typeof position.organisationName === "string" && position.organisationName !== "";
  if (feed === "directory" && !namesOrganisation) return { fieldName: "organisationName", reason: "the directory position has no organisation" };
  if (feed === "policy_items" && position.organisationName !== undefined) return { fieldName: "organisationName", reason: "a policy position belongs to no organisation" };
  const timeProblem = problemWithTime(position.since, now);
  if (timeProblem) return timeProblem;
  if (position.seenAtSince.length > MOST_SEEN_AT_SINCE) return { fieldName: "seenAtSince", reason: "more ids than a position may list" };
  return undefined;
}

/** True when the position lists this item and its time is the position's time, so a previous read already returned it. */
export function isSeenAtSince(position: ReadPosition, item: TimedItem): boolean {
  return position.seenAtSince.includes(item.itemId) && millisecondsOf(item.time) === millisecondsOf(position.since);
}

/**
 * The position after a read that returned `newItems` (items not seen at the old position's time). It moves to the latest
 * time among them and lists the ids at that time; when that time is the position's own, the ids already seen stay
 * listed. With nothing new the position is unchanged. The position given is not changed.
 */
export function nextPositionAfter(position: ReadPosition, newItems: readonly TimedItem[]): ReadPosition {
  const positionTime = millisecondsOf(position.since);
  const latestTime = Math.max(positionTime, ...newItems.map((item) => millisecondsOf(item.time)));
  const latestItems = newItems.filter((item) => millisecondsOf(item.time) === latestTime);
  if (latestItems.length === 0) return { ...position, seenAtSince: [...position.seenAtSince] };

  const alreadySeen = latestTime === positionTime ? position.seenAtSince : [];
  return {
    ...position,
    since: latestItems[0].time,
    seenAtSince: [...alreadySeen, ...latestItems.map((item) => item.itemId)],
  };
}

/**
 * True when the source says there is more (`hasMore`) but the next position is the same as the one given, so reading
 * again would return the same page for ever. This is what 200 or more items at one instant give (ADR-F037-03).
 */
export function cannotAdvance(position: ReadPosition, next: ReadPosition, hasMore: boolean): boolean {
  const isSameTime = millisecondsOf(next.since) === millisecondsOf(position.since);
  const isSameIds = next.seenAtSince.length === position.seenAtSince.length && next.seenAtSince.every((id) => position.seenAtSince.includes(id));
  return hasMore && isSameTime && isSameIds;
}
