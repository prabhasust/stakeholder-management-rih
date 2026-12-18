// Reads the meetings that ended since the read point, in order (FR-009; data-model §4). The calendar takes a window of
// at most 31 days, so a long gap is read a window at a time. A run asks for at most 20 pages; the read point moves only
// past a window that was read to its end, so nothing is missed, and a meeting seen twice is not offered twice.
import type { CalendarEvent } from "../../../../connectors/outlook-calendar/port";
import { instantOf } from "./inbox-items";
import { fromCalendar, type MatchingRun } from "./matching-run";
import { offerMeeting } from "./meeting-offer";

const WINDOW_MILLISECONDS = 31 * 24 * 60 * 60 * 1000;
const MOST_PAGES = 20;
const PAGE_SIZE = 100;

interface Span {
  from: Date;
  to: Date;
}

/** The calendar lists every meeting touching the window; only one that ended inside it is considered. */
function endedIn(event: CalendarEvent, span: Span): boolean {
  const end = instantOf(event.end);
  return end !== undefined && end > span.from && end <= span.to;
}

/** Reads one window to its end and offers what it holds. False when the page limit stopped it first. */
async function readWindow(run: MatchingRun, span: Span): Promise<boolean> {
  const window = { start: span.from.toISOString(), end: span.to.toISOString() };
  let cursor: string | undefined;
  do {
    if (run.pagesRead === MOST_PAGES) return false;
    await run.stillOn();
    const page = fromCalendar(await run.calendar.listEvents({ window, optInState: "opted_in", pageSize: PAGE_SIZE, cursor }));
    run.pagesRead += 1;
    for (const event of page.events) {
      if (endedIn(event, span)) await offerMeeting(run, event);
    }
    cursor = page.nextCursor ?? undefined;
  } while (cursor !== undefined);
  return true;
}

/**
 * Reads from `readPoint.readUpTo` (or the opt-in time) to now, moving `readUpTo` past each window that was read
 * completely; the caller stores it. False when the page limit left something for the next run.
 */
export async function readNewMeetings(run: MatchingRun, readPoint: { readUpTo: string | null }, optedInAt: string): Promise<boolean> {
  let from = new Date(readPoint.readUpTo ?? optedInAt);
  while (from < run.now) {
    const to = new Date(Math.min(from.getTime() + WINDOW_MILLISECONDS, run.now.getTime()));
    if (!(await readWindow(run, { from, to }))) return false;
    readPoint.readUpTo = to.toISOString();
    from = to;
  }
  return true;
}
