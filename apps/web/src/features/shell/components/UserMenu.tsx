// The user menu (F-010 FR-004, FR-020, threats T-03, T-04): the user's name, their roles as the FS §2.2 labels, and Sign out.
// It is given the view only, so it cannot show an account name or an id. React escapes the name; nothing here builds markup.
// F-051 FR-035: the button is the initials avatar (no photo). At the foot of the sidebar it also shows the name and
// role; both open the same menu.
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { HUB_ROLE_LABELS, PROFILE_PAGE } from "../../../../../../packages/navigation-catalogue";
import { initialsOf } from "../../../shared/components/initials";
import "../../../shared/components/primitives.css";
import { navigate } from "../../../shared/shell/routing";
import type { ShellUserView } from "../../../shared/shell/shell-user-view";
import { useCaptureSignIn } from "../../capture/capture-sign-in";
import { useNotificationsSignIn } from "../../notifications/notifications-session-provider";
import { useDensity } from "../hooks/useDensity";

interface UserMenuProps {
  view: ShellUserView;
  onSignOut: () => void;
  variant?: "avatar" | "sidebar";
}

export function UserMenu({ view, onSignOut, variant = "avatar" }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const { density, choose } = useDensity();
  // F-032: "Your profile" holds the notification choices, which every signed-in user has, so it is no longer for capture users alone.
  const usesProfile = useCaptureSignIn() !== undefined || useNotificationsSignIn() !== undefined;
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const firstRole = view.roles.length > 0 ? HUB_ROLE_LABELS[view.roles[0]] : "";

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
    <div className={variant === "sidebar" ? "user-menu sidebar-user" : "user-menu"}>
      <button
        ref={buttonRef}
        type="button"
        data-testid={variant === "sidebar" ? "sidebar-user-button" : "user-menu-button"}
        aria-haspopup="menu"
        aria-expanded={open}
        // The accessible name holds every word the button shows (WCAG 2.5.3).
        aria-label={variant === "sidebar" ? `Your account, ${view.displayName}, ${firstRole}` : `User menu, ${view.displayName}`}
        onClick={() => setOpen((was) => !was)}
      >
        {/* The initials are drawn by the stylesheet: as page text they would count as words missing from the name. */}
        <span className="avatar avatar-drawn" data-testid="avatar" data-initials={initialsOf(view.displayName)} aria-hidden="true" />
        {variant === "sidebar" ? (
          <span className="sidebar-user-words">
            <span className="sidebar-user-name">{view.displayName}</span>{" "}
            <span className="sidebar-user-role">{firstRole}</span>
          </span>
        ) : <span className="user-menu-name">{view.displayName}</span>}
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
          {/* F-018 (CR-F018-05): only a capture user has anything on the profile page. */}
          {usesProfile && (
            <button type="button" role="menuitem" data-testid="your-profile" onClick={() => { close(); navigate(PROFILE_PAGE.path); }}>
              {PROFILE_PAGE.title}
            </button>
          )}
          <button type="button" role="menuitem" data-testid="sign-out" onClick={onSignOut}>Sign out</button>
        </div>
      )}
    </div>
  );
}
