// F-035 T065 (FR-020; contracts/activity-screens-ui.md UI-03 item 7): "Noted by", shown only to the person who made the update or sent the
// mention. The backend gives `notedBy` as null to anyone else (and for a system entry), so nothing is drawn then: this part never
// works out who may see it. An empty list says "Not noted yet". For the caller's own mention each colleague it reached is named, with
// "Noted <date>" or "Not noted yet". Names are shown as text, never as markup.
import { formatDate } from "../../shared/format/date-time";
import type { FeedItem } from "./activity-client";

const NOT_NOTED = "Not noted yet";

export function NotedBy({ item }: { item: FeedItem }) {
  const recipients = item.mention?.recipients;
  // The author of a mention is told per colleague who was reached; the author of an update is told who noted it.
  if (item.itemKind === "mention" && recipients !== undefined) {
    return (
      <section className="noted-by" aria-label="Noted by" data-testid="noted-by">
        <h4 className="noted-by-title">Noted by</h4>
        <ul>
          {recipients.map((one) => (
            <li key={one.colleague.id}>{one.colleague.displayName}: {one.notedOn === null ? NOT_NOTED : `Noted ${formatDate(one.notedOn)}`}</li>
          ))}
        </ul>
      </section>
    );
  }
  if (item.notedBy === null) return null;
  return (
    <section className="noted-by" aria-label="Noted by" data-testid="noted-by">
      <h4 className="noted-by-title">Noted by</h4>
      {item.notedBy.length === 0 ? <p>{NOT_NOTED}</p> : (
        <ul>{item.notedBy.map((one) => <li key={one.colleague.id}>{one.colleague.displayName}, {formatDate(one.notedOn)}</li>)}</ul>
      )}
    </section>
  );
}
