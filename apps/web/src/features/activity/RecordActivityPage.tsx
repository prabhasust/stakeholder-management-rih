// F-035 T069 (FR-006, FR-012, FR-015, FR-019, FR-020, NFR-002; contracts/activity-screens-ui.md UI-02, UI-05, UI-07 M-02): the changes of
// one record in the last 30 days, newest first, as the same cards the feed shows with the same actions (Noted, "Noted by", Mention a
// colleague). `RecordActivityTab` puts the list in the "Activity" tab of a person, organisation or commitment page; `RecordActivityPage`
// is the address `/feed/for/<kind>/<id>` (the reserved "Feed" quick link). A record the caller may not open, and one that does not exist,
// give the one not-found message (the backend's one 404): the list never says which. "Show more" pages with no repeat, as the feed does.
import { useRef, useState } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { FeedCard } from "../../shared/feed/FeedCard";
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem, type ProblemKind } from "../../shared/records/records-client";
import { Page } from "../../shared/theme-components/Page";
import { ReadStateView } from "../register/ReadStateView";
import { useRegisterRead } from "../register/useRegisterRead";
import type { RecordActivityPage as ActivityRead } from "./activity-client";
import { ACTIVITY_WORDS } from "./activity-messages";
import type { ActivityRecordKind } from "./activity-paths";
import { ItemActions } from "./FeedPage";
import { NotedBy } from "./NotedBy";
import { useActivityClient } from "./activity-session";
import "./activity.css";

const PAGE_SIZE = 20;

/** The list of one record's items, read so far. Keyed by the record, so another record starts again from the first page. */
function RecordActivityList({ kind, id }: { kind: ActivityRecordKind; id: string }) {
  const client = useActivityClient();
  // One instant for every card, so "3 days ago" agrees across the page.
  const [now] = useState(() => new Date().toISOString());
  const first = useRegisterRead(`record-activity:${kind}:${id}`, () => client.listRecordActivity(kind, id, { pageSize: PAGE_SIZE }));
  const [more, setMore] = useState<ActivityRead[]>([]);
  const [moreProblem, setMoreProblem] = useState<ProblemKind | undefined>(undefined);
  const listRef = useRef<HTMLOListElement>(null);

  async function showMore(cursor: string) {
    setMoreProblem(undefined);
    try {
      const next = await client.listRecordActivity(kind, id, { pageSize: PAGE_SIZE, cursor });
      setMore((pages) => [...pages, next]);
    } catch (problem) {
      setMoreProblem(problem instanceof RecordsProblem ? problem.kind : "unavailable");
    }
  }

  return (
    <ReadStateView state={first.state} tryAgain={first.tryAgain}>
      {(head) => {
        const pages = [head, ...more];
        const last = pages[pages.length - 1];
        const items = pages.flatMap((page) => page.items);
        return (
          <>
            {items.length === 0 ? <p data-testid="record-activity-empty">{ACTIVITY_WORDS.M02}</p> : (
              <ol className="feed-list" ref={listRef} aria-label="Activity" data-testid="record-activity-list">
                {items.map((item) => (
                  <li key={`${item.itemKind}-${item.id}`}>
                    <FeedCard item={item} now={now} actions={<ItemActions item={item} />} notedBy={<NotedBy item={item} />} />
                  </li>
                ))}
              </ol>
            )}
            {moreProblem !== undefined && <ErrorState message={problemMessage(moreProblem, "read").lines.join(" ")} />}
            {last.nextCursor !== null && (
              <p className="feed-more compact-buttons"><SecondaryButton label="Show more" onClick={() => { void showMore(last.nextCursor as string); }} /></p>
            )}
          </>
        );
      }}
    </ReadStateView>
  );
}

/** The content of the "Activity" tab of a record page. */
export function RecordActivityTab({ kind, id }: { kind: ActivityRecordKind; id: string }) {
  return <section aria-label="Activity" data-testid="record-activity"><RecordActivityList key={`${kind}:${id}`} kind={kind} id={id} /></section>;
}

/** The page at `/feed/for/<kind>/<id>`. */
export function RecordActivityPage({ kind, id }: { kind: ActivityRecordKind; id: string }) {
  return (
    <Page description="Changes to this record in the last 30 days.">
      <RecordActivityTab kind={kind} id={id} />
    </Page>
  );
}
