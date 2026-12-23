// The list inside the header panel (F-032 FR-014, FR-017; contracts/notification-screens-ui.md section 1 and 3). States: loading, empty,
// unread, all read, capture summary and error. An unread entry carries the word "Unread" and bold text, never colour alone (NFR-UX-04).
// Opening an entry marks it read and then goes to the record page, which checks access again (FR-012).
import { useEffect, useState } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { InAppLink } from "../../shared/components/InAppLink";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { SensitivityBadge } from "../../shared/components/SensitivityBadge";
import { Skeleton } from "../../shared/components/Skeleton";
import { formatDate, formatRelative } from "../../shared/format/date-time";
import type { IconName } from "../../shared/components/icon-name";
import { IconTile } from "../../shared/theme-components/IconTile";
import { EmptyState } from "../../shared/shell/EmptyState";
import { navigate } from "../../shared/shell/routing";
import { addressOfEntry, captureSummaryAddress } from "./notification-paths";
import { NOTIFICATION_WORDS } from "./notifications-messages";
import type { CaptureSummaryItem, NotificationItem, NotificationsClient } from "./notifications-client";
import "./notifications.css";

/** The icon of each kind of record, the same one its own pages carry. */
const RECORD_ICON: Record<NotificationItem["recordKind"], IconName> = {
  commitment: "commitments", position: "positions", risk: "risks", person: "people", organisation: "organisations",
};

type State =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "ready"; summary?: CaptureSummaryItem; items: NotificationItem[]; nextCursor?: string };

interface NotificationListProps {
  client: NotificationsClient;
  /** Called after any change to what is read, so the header's count is read again. */
  onChanged: () => void;
}

function Entry({ item, now, onOpen }: { item: NotificationItem; now: string; onOpen: (item: NotificationItem) => void }) {
  return (
    <li className="notification-entry" data-testid="notification-entry" data-read={item.read}>
      <button type="button" className="notification-open" onClick={() => onOpen(item)}>
        <IconTile icon={RECORD_ICON[item.recordKind]} />
        <span className="notification-words">
          <span className={item.read ? "notification-text" : "notification-text notification-text-unread"}>{item.whatHappened}</span>
          <span className="notification-meta">
            {NOTIFICATION_WORDS.recordKind[item.recordKind]}
            {item.dateThatMatters ? ` · ${NOTIFICATION_WORDS.due(formatDate(item.dateThatMatters))}` : ""}
            {` · ${formatRelative(item.raisedOn, now)}`}
          </span>
          <span className="notification-marks">
            {!item.read && <span className="kind-chip">{NOTIFICATION_WORDS.unreadWord}</span>}
            <SensitivityBadge level={item.sensitivity} />
          </span>
        </span>
      </button>
    </li>
  );
}

export function NotificationList({ client, onChanged }: NotificationListProps) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [now] = useState(() => new Date().toISOString());

  useEffect(() => {
    let current = true;
    setState({ status: "loading" });
    client.list().then(
      (page) => { if (current) setState({ status: "ready", summary: page.captureSummary ?? undefined, items: page.items, nextCursor: page.nextCursor }); },
      () => { if (current) setState({ status: "failed" }); },
    );
    return () => { current = false; };
  }, [client, attempt]);

  if (state.status === "loading") return <Skeleton shape="list" rows={4} />;
  if (state.status === "failed") return <ErrorState message={NOTIFICATION_WORDS.loadFailed} onTryAgain={() => setAttempt((count) => count + 1)} />;

  const { summary, items, nextCursor } = state;
  if (items.length === 0 && summary === undefined && nextCursor === undefined) {
    return <EmptyState text={NOTIFICATION_WORDS.empty} action={null} />;
  }

  async function open(item: NotificationItem) {
    // The mark is best effort: the record page decides access again, so a failed mark never stops a person opening their entry.
    if (!item.read) await client.markRead(item.notificationId).then(onChanged, () => undefined);
    navigate(addressOfEntry(item));
  }

  async function markAll() {
    await client.markAllRead().then(() => undefined, () => undefined);
    onChanged();
    setAttempt((count) => count + 1);
  }

  async function showMore(cursor: string) {
    try {
      const next = await client.list(cursor);
      setState({ status: "ready", summary, items: [...items, ...next.items], nextCursor: next.nextCursor });
    } catch {
      setState({ status: "failed" });
    }
  }

  return (
    <div data-testid="notification-list" className="notification-list">
      <ul className="notification-entries">
        {summary && (
          <li className="notification-entry" data-testid="notification-capture-summary">
            <InAppLink path={captureSummaryAddress()} className="notification-open">
              <IconTile icon="inbox" />
              <span className="notification-words">
                <span className="notification-text notification-text-unread">{NOTIFICATION_WORDS.captureWaiting(summary.waitingCount)}</span>
                <span className="notification-meta">{NOTIFICATION_WORDS.openCaptureInbox}</span>
              </span>
            </InAppLink>
          </li>
        )}
        {items.map((item) => <Entry key={item.notificationId} item={item} now={now} onOpen={(entry) => void open(entry)} />)}
      </ul>
      <div className="action-bar notification-actions compact-buttons">
        {items.some((item) => !item.read) && <SecondaryButton label={NOTIFICATION_WORDS.markAll} onClick={() => void markAll()} />}
        {nextCursor !== undefined && <SecondaryButton label={NOTIFICATION_WORDS.showMore} onClick={() => void showMore(nextCursor)} />}
      </div>
    </div>
  );
}
