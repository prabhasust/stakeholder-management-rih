// The header notifications control (F-032 FR-014, FR-017; contracts/notification-screens-ui.md section 1). A button whose name says how many
// are unread ("Notifications, 3 unread", "200+" when the backend says there are more), and a panel under it with the list. The count is read
// when the shell loads and after anything in the list changes. When the count cannot be read the button is not drawn, so the bar never
// hints at what the user may not see. Escape closes the panel and returns focus to the button (section 4).
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { BackendDoorOptions } from "../../shared/records/backend-door";
import { registerHeaderControl } from "../../shared/shell/header-controls";
import { createNotificationsClient, type UnreadCount } from "./notifications-client";
import { NotificationList } from "./NotificationList";
import { NOTIFICATION_WORDS } from "./notifications-messages";
import "./notifications.css";

export default function NotificationsControl({ signIn }: { signIn: BackendDoorOptions }) {
  const client = useMemo(() => createNotificationsClient(signIn), [signIn]);
  const [count, setCount] = useState<UnreadCount>();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const readCount = useCallback(() => {
    void client.count().then(setCount, () => setCount(undefined));
  }, [client]);
  useEffect(readCount, [readCount]);

  function close() {
    setOpen(false);
    buttonRef.current?.focus();
    readCount();
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") close();
  }

  useEffect(() => {
    if (count === undefined) return;
    return registerHeaderControl({
      place: "notifications",
      render: () => (
        <div className="notifications-control" onKeyDown={onKeyDown}>
          <button
            ref={buttonRef}
            type="button"
            className="header-count"
            data-testid="notifications-button"
            aria-expanded={open}
            aria-haspopup="dialog"
            onClick={() => (open ? close() : setOpen(true))}
          >
            {/* The name is made of the words on the button plus one hidden word, so it holds the visible text (WCAG 2.5.3). */}
            {NOTIFICATION_WORDS.button}{" "}
            {(count.unread > 0 || count.atLeast) && <span className="kind-chip">{count.unread}{count.atLeast ? "+" : ""}</span>}
            <span className="visually-hidden"> {count.unread > 0 || count.atLeast ? NOTIFICATION_WORDS.unreadSuffix : NOTIFICATION_WORDS.noneUnreadSuffix}</span>
          </button>
          {open && (
            <div role="dialog" aria-label={NOTIFICATION_WORDS.panelTitle} className="notifications-panel" data-testid="notifications-panel">
              <div className="panel-band">
                <h2 className="panel-band-title notifications-title">{NOTIFICATION_WORDS.panelTitle}</h2>
              </div>
              <NotificationList client={client} onChanged={readCount} />
            </div>
          )}
        </div>
      ),
    });
    // The control is registered again when the count or the open state changes, so the bar always draws the latest.
  }, [count, open, client]);

  return null;
}
