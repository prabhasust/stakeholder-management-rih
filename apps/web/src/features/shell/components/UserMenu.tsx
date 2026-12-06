// The user menu (F-010 FR-004, FR-020, threats T-03, T-04): the user's name, their roles as the FS §2.2 labels, and Sign out.
// It is given the view only, so it cannot show an account name or an id. React escapes the name; nothing here builds markup.
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { HUB_ROLE_LABELS } from "../../../../../../packages/navigation-catalogue";
import type { ShellUserView } from "../../../shared/shell/shell-user-view";
import { useDensity } from "../hooks/useDensity";

export function UserMenu({ view, onSignOut }: { view: ShellUserView; onSignOut: () => void }) {
  const [open, setOpen] = useState(false);
  const { density, choose } = useDensity();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // On open, focus moves to the first item so the keyboard can use the menu at once.
  useEffect(() => {
    if (open) menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [open]);

  function close() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") return close();
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"], [role="menuitem"]') ?? []);
    const at = items.indexOf(document.activeElement as HTMLElement);
    const step = event.key === "ArrowDown" ? 1 : -1;
    items[(at + step + items.length) % items.length]?.focus();
  }

  return (
    <div className="user-menu">
      <button
        ref={buttonRef}
        type="button"
        data-testid="user-menu-button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`User menu, ${view.displayName}`}
        onClick={() => setOpen((was) => !was)}
      >
        <span className="user-menu-name">{view.displayName}</span>
      </button>
      {open && (
        <div ref={menuRef} role="menu" data-testid="user-menu" onKeyDown={onKeyDown}>
          <p className="user-menu-full-name">{view.displayName}</p>
          {/* Plain blocks, not a list: a menu may not hold a list (axe aria-required-children). */}
          <div className="user-menu-roles">
            {view.roles.map((role) => (
              <div key={role} data-testid="user-menu-role">{HUB_ROLE_LABELS[role]}</div>
            ))}
          </div>
          {/* F-050 FR-007: how close together the screens are drawn. Held for this session only; sign-out clears it. */}
          <div role="group" aria-label="Spacing" className="user-menu-density">
            {(["comfortable", "compact"] as const).map((choice) => (
              <button
                key={choice}
                type="button"
                role="menuitemradio"
                aria-checked={density === choice}
                data-testid={`density-${choice}`}
                onClick={() => {
                  choose(choice);
                  // The page changes behind the menu at once, so the menu closes and focus returns to its button.
                  close();
                }}
              >
                {choice === "comfortable" ? "Comfortable" : "Compact"}
              </button>
            ))}
          </div>
          <button type="button" role="menuitem" data-testid="sign-out" onClick={onSignOut}>Sign out</button>
        </div>
      )}
    </div>
  );
}
