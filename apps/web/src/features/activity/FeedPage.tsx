// F-035 T043 (FR-001, FR-005, FR-025, FR-027; contracts/activity-screens-ui.md UI-02, UI-05, UI-06, UI-07): the activity feed. Four
// filters as pills (the chosen one stated in words), the cards newest first, and "Show more" for the next page, which never repeats
// an item (the backend's cursor). The filter is kept in memory only, never in the address or in browser storage (F-013 rule). The
// states are the picture list of UI-05: loading, loaded, empty (M-01 or M-04), incomplete (M-08) and failed (M-05, M-06).
import { useEffect, useRef, useState } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { Icon } from "../../shared/components/Icon";
import { InAppLink } from "../../shared/components/InAppLink";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { FeedCard } from "../../shared/feed/FeedCard";
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem, type ProblemKind } from "../../shared/records/records-client";
import { EmptyState } from "../../shared/shell/EmptyState";
import { FilterPills } from "../../shared/theme-components/FilterPills";
import { Page } from "../../shared/theme-components/Page";
import { ReadStateView } from "../register/ReadStateView";
import { useRegisterRead } from "../register/useRegisterRead";
import type { FeedFilter, FeedItem, FeedPage as FeedRead, FollowKind } from "./activity-client";
import { ACTIVITY_WORDS } from "./activity-messages";
import { FOLLOWING_PATH } from "./activity-paths";
import { FollowAction } from "./FollowAction";
import { MentionAction } from "./MentionAction";
import { NotedAction } from "./NotedAction";
import { NotedBy } from "./NotedBy";
import { useActivityClient } from "./activity-session";
import "./activity.css";

const PAGE_SIZE = 20;
/** The path word of a followable record's kind, as the doors name it. */
const FOLLOW_KIND: Record<string, FollowKind> = { person: "people", organisation: "organisations", issue: "issues" };

/** The path word of a record's kind for the mention door, which takes all four kinds a feed item can name. */
const MENTION_KIND: Record<string, string> = { person: "people", organisation: "organisations", issue: "issues", commitment: "commitments" };

const FILTER_OPTIONS: ReadonlyArray<{ value: FeedFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "followed", label: "Following" },
  { value: "owned", label: "Mine" },
  { value: "mentioned", label: "Mentions" },
];

/** UI-05: the chosen filter, stated in words so it never depends on the look of a pill. */
const FILTER_WORDS: Record<FeedFilter, string> = {
  all: "Showing changes to records you follow or own, and mentions of you",
  followed: "Showing changes to records you follow",
  owned: "Showing changes to records you own",
  mentioned: "Showing mentions of you",
};

/** The actions row of UI-03 item 6: Noted when the caller may, Follow when it is offered, and Mention a colleague. */
export function ItemActions({ item }: { item: FeedItem }) {
  const mentionable = MENTION_KIND[item.record.kind];
  return (
    <>
      {item.mayNote && <NotedAction item={item} />}
      {item.follow?.offered && <FollowAction kind={FOLLOW_KIND[item.record.kind]} id={item.record.id} known={item.follow} />}
      {mentionable !== undefined && <MentionAction kind={mentionable} id={item.record.id} offered />}
    </>
  );
}

/** M-01 for the whole feed, M-04 for a narrower filter. */
function EmptyFeed({ filter }: { filter: FeedFilter }) {
  if (filter !== "all") return <p data-testid="feed-empty">{ACTIVITY_WORDS.M04}</p>;
  return (
    <div data-testid="feed-empty">
      <EmptyState text={ACTIVITY_WORDS.M01} action={<InAppLink path="/stakeholders">{ACTIVITY_WORDS.M01_ACTION}</InAppLink>} />
    </div>
  );
}

/** The pages of one filter, read so far, as cards. Keyed by the filter, so a new filter starts again from the first page. */
function FeedList({ filter }: { filter: FeedFilter }) {
  const client = useActivityClient();
  // One instant for every card, so "3 days ago" agrees across the page.
  const [now] = useState(() => new Date().toISOString());
  const first = useRegisterRead(`feed:${filter}`, () => client.listFeed({ filter, pageSize: PAGE_SIZE }));
  const [more, setMore] = useState<FeedRead[]>([]);
  const [moreProblem, setMoreProblem] = useState<ProblemKind | undefined>(undefined);
  const listRef = useRef<HTMLOListElement>(null);
  const lastLoaded = useRef(false);

  async function showMore(cursor: string) {
    setMoreProblem(undefined);
    try {
      const next = await client.listFeed({ filter, pageSize: PAGE_SIZE, cursor });
      lastLoaded.current = next.nextCursor === null;
      setMore((pages) => [...pages, next]);
    } catch (problem) {
      setMoreProblem(problem instanceof RecordsProblem ? problem.kind : "unavailable");
    }
  }

  // UI-06: after the last page, focus moves to the last item, so a keyboard user is not left on a button that has gone.
  useEffect(() => {
    if (!lastLoaded.current) return;
    lastLoaded.current = false;
    listRef.current?.querySelector<HTMLElement>("li:last-child article")?.focus();
  }, [more]);

  return (
    <ReadStateView state={first.state} tryAgain={first.tryAgain}>
      {(head) => {
        const pages = [head, ...more];
        const last = pages[pages.length - 1];
        const items = pages.flatMap((page) => page.items);
        return (
          <>
            {!head.complete && <p data-testid="feed-incomplete">{ACTIVITY_WORDS.M08}</p>}
            {items.length === 0 ? <EmptyFeed filter={filter} /> : (
              <ol className="feed-list" ref={listRef} aria-label="Activity" data-testid="feed-list">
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

/**
 * The feed's choices, in a panel with Home's header band (owner, 15 Dec 2026): the four filters, the chosen one in words,
 * and the way to the records the user follows. On a wide screen the panel stands beside the list; it comes first in the
 * page's order either way, so Tab reaches the filters before the cards.
 */
function FeedChoices({ filter, onChange }: { filter: FeedFilter; onChange: (filter: FeedFilter) => void }) {
  return (
    <div className="theme-card band-card pills-menu feed-side">
      <div className="panel-band">
        <span className="panel-band-tile" aria-hidden="true"><Icon name="list" /></span>
        <div className="panel-band-heading">
          <p className="panel-band-area">Activity</p>
          <h2 className="panel-band-title">What to show</h2>
        </div>
      </div>
      <FilterPills label="Show" value={filter} options={FILTER_OPTIONS} onChange={(value) => onChange(value as FeedFilter)} />
      <p className="feed-filter-words" data-testid="feed-filter-words">{FILTER_WORDS[filter]}</p>
      <p className="feed-following-link">
        <span className="feed-following-icon icon-alone"><Icon name="follow" /></span>
        <InAppLink path={FOLLOWING_PATH}>Records you follow</InAppLink>
      </p>
    </div>
  );
}

export function FeedPage() {
  const [filter, setFilter] = useState<FeedFilter>("all");
  return (
    <Page description="Changes to the records you follow or own, and mentions of you, from the last 30 days.">
      <div className="feed-layout page-home-look">
        <FeedChoices filter={filter} onChange={setFilter} />
        <div className="feed-main">
          <FeedList key={filter} filter={filter} />
        </div>
      </div>
    </Page>
  );
}
