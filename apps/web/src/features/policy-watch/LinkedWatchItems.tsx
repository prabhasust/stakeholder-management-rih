// F-045 T065 (FR-009, FR-015, NFR-UX-10, US2-5; screen W5 `linked-watch-items`): the policy items and consultations linked to an issue or a
// person, for the issue page and the person page. The backend lists only the items the viewer may open. Each row says its kind, its
// closing date and Open or Closed in words as well as icons, and opens the item page.
import { useCallback, useEffect, useState } from "react";
import { EmptyNote } from "../../shared/theme-components/EmptyNote";
import { ErrorState } from "../../shared/components/ErrorState";
import { InAppLink } from "../../shared/components/InAppLink";
import { LoadingState } from "../../shared/components/LoadingState";
import { formatDateTime } from "../../shared/format/date-time";
import { Card } from "../../shared/theme-components/Card";
import "../../shared/theme-components/home-look.css";
import type { LinkedRecordKind, LinkedWatchItems as LinkedItems, PolicyWatchClient } from "./policy-watch-client";
import { WATCH_WORDS } from "./policy-watch-messages";
import { watchItemPath } from "./policy-watch-paths";
import { WatchKind, WatchStatus } from "./WatchItemSignals";

type View = { state: "loading" } | { state: "error" } | { state: "ready"; linked: LinkedItems };

const ERROR_WORDS = "We could not read the linked policy items just now. Try again in a minute.";

export function LinkedWatchItems({ client, recordKind, recordId }: { client: PolicyWatchClient; recordKind: LinkedRecordKind; recordId: string }) {
  const [view, setView] = useState<View>({ state: "loading" });

  const read = useCallback(async () => {
    setView({ state: "loading" });
    try {
      setView({ state: "ready", linked: await client.listLinked(recordKind, recordId) });
    } catch {
      setView({ state: "error" });
    }
  }, [client, recordKind, recordId]);
  useEffect(() => { void read(); }, [read]);

  return (
    <Card title={WATCH_WORDS.linkedHeadingOnPage}>
      <div data-testid="linked-watch-items">
        {view.state === "loading" && <LoadingState />}
        {view.state === "error" && <ErrorState message={ERROR_WORDS} onTryAgain={() => { void read(); }} />}
        {view.state === "ready" && view.linked.items.length === 0 && <EmptyNote icon="briefings" text={WATCH_WORDS.noLinkedItems} />}
        {view.state === "ready" && view.linked.items.length > 0 && (
          <ul className="line-list">
            {view.linked.items.map((item) => (
              <li key={item.id}>
                <InAppLink path={watchItemPath(item.id)}>{item.title}</InAppLink>
                <WatchKind kind={item.kind} />
                <WatchStatus status={item.consultationStatus} />
                {item.closesAt !== undefined && <p className="line-list-note">Closes {formatDateTime(item.closesAt)}</p>}
              </li>
            ))}
          </ul>
        )}
        {view.state === "ready" && view.linked.moreNotShown && <p>{WATCH_WORDS.moreLinkedItems}</p>}
      </div>
    </Card>
  );
}
