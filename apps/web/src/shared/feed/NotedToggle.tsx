// F-035 T065 (FR-019, FR-021; contracts/activity-screens-ui.md UI-03 item 6, UI-06): the "Noted" toggle of a feed item. It is a button
// with `aria-pressed` and the word "Noted"; a tick icon shows while it is on, so the state is never told by colour alone. It holds no
// state of its own and makes no request: the page that owns the action says what is saved and passes it in, so a mark is never
// shown as made before the backend has said so. It is the only way to say "seen" — there is no like, reaction or reply (FR-021).
import { Icon } from "../components/Icon";
import { SECONDARY_BUTTON_CLASS } from "../components/SecondaryButton";
import "./feed.css";

interface NotedToggleProps {
  /** Whether the caller has marked the item as noted. */
  noted: boolean;
  /** True while a request is on its way: the button cannot be pressed twice. */
  busy?: boolean;
  onToggle: () => void;
}

export function NotedToggle({ noted, busy = false, onToggle }: NotedToggleProps) {
  return (
    <button type="button" className={`${SECONDARY_BUTTON_CLASS} noted-toggle`} data-button="secondary" aria-pressed={noted} disabled={busy} onClick={onToggle} data-testid="noted-toggle">
      {noted && <Icon name="good" />}
      Noted
    </button>
  );
}
