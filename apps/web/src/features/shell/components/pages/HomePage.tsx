// Home (F-010 FR-001, FR-008). Empty until S1 sets the real content (OI-04): one sentence and one action.
import { EmptyState } from "../../../../shared/shell/EmptyState";
import { SHELL_MESSAGES } from "../../../../shared/shell/shell-messages";

export function HomePage() {
  // The action moves the keyboard to the menu, the one place to go from an empty Home. At phone width the menu is
  // behind More, so More gets the focus there.
  function openMenu() {
    const firstLink = document.querySelector<HTMLElement>('[data-testid="shell-navigation"] a');
    const more = document.querySelector<HTMLElement>('[data-testid="bottom-bar-more"]');
    // offsetParent is null for an element the stylesheet hides at this width.
    const linkShown = firstLink !== null && firstLink.offsetParent !== null;
    const target = linkShown || more === null ? firstLink : more;
    target?.focus();
  }
  return (
    <EmptyState
      text={SHELL_MESSAGES.homeEmpty.text}
      action={<button type="button" onClick={openMenu}>{SHELL_MESSAGES.homeEmpty.actions[0]}</button>}
    />
  );
}
