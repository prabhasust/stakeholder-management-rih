// F-035 T042 (FR-004; contracts/activity-screens-ui.md UI-03 item 4): the time of a feed item as relative words ("3 days ago") in a
// `<time>` element. The exact Canberra date and time ("27 Nov 2026, 10:30 am") is its accessible name and its tooltip, and the
// stylesheet shows it on focus as it does on hover, so a keyboard user reads it too. Shared so later features show time the same way.
import { formatDateTime, formatRelative } from "../format/date-time";
import "./feed.css";

/**
 * @param instant the ISO instant of the change
 * @param now the ISO instant to count from; the page gives one value for every card so they agree
 */
export function RelativeTime({ instant, now }: { instant: string; now: string }) {
  const exact = formatDateTime(instant);
  return (
    <time className="relative-time" dateTime={instant} title={exact} aria-label={exact} data-exact={exact} tabIndex={0} data-testid="feed-time">
      {formatRelative(instant, now)}
    </time>
  );
}
