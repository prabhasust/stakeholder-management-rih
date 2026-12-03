// The left navigation (F-010 FR-006, FR-021, FR-023): the groups and items the user's roles allow, from the shared catalogue.
// The current item has `aria-current="page"` and a bar mark, so colour is never the only signal. The navigation only hides
// what a role cannot use; it is not the access control (FR-007).
//
// Widths (contracts/shell-ui.md section 4) are set in the stylesheet: at 1200 px and wider the full names show and the
// person may collapse the menu; from 768 to 1199 px only the icons show, and each link's name appears on focus or hover;
// below 768 px the bottom bar takes its place. The More panel reuses `NavigationGroups` for the same list.
import type { MouseEvent } from "react";
import { allowedGroups, type NavigationItemKey } from "../../../../../../packages/navigation-catalogue";
import { navigate } from "../../../shared/shell/routing";

interface NavigationGroupsProps {
  allowedKeys: readonly NavigationItemKey[];
  currentPath: string;
  /** Called after an item is chosen, for example to close the More panel. */
  onChoose?: () => void;
}

/** A short icon for an item: its first letter. Hidden from screen readers; the link's text names it. */
function itemIcon(title: string): string {
  return title.charAt(0).toUpperCase();
}

/** The groups of allowed items, each with its `h2` and its links. */
export function NavigationGroups({ allowedKeys, currentPath, onChoose }: NavigationGroupsProps) {
  function open(event: MouseEvent<HTMLAnchorElement>, path: string) {
    event.preventDefault();
    navigate(path);
    onChoose?.();
  }

  return (
    <>
      {allowedGroups(allowedKeys).map((group) => (
        <section key={group.groupKey} data-testid={`nav-group-${group.groupKey}`}>
          <h2 className="nav-group-title">{group.title}</h2>
          <ul>
            {group.items.map((item) => {
              const current = item.path === currentPath;
              return (
                <li key={item.itemKey}>
                  <a
                    href={item.path}
                    data-testid={`nav-item-${item.itemKey}`}
                    aria-current={current ? "page" : undefined}
                    className={current ? "nav-link nav-current" : "nav-link"}
                    onClick={(event) => open(event, item.path)}
                  >
                    {current && <span className="nav-current-mark" data-testid="nav-current-mark" aria-hidden="true" />}
                    {/* The stylesheet draws the letter from data-icon, so it is not part of the link's text or name. */}
                    <span className="nav-icon" data-icon={itemIcon(item.title)} aria-hidden="true" />
                    <span className="nav-label">{item.title}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}

interface NavigationProps {
  allowedKeys: readonly NavigationItemKey[];
  currentPath: string;
  /** The person's collapse choice (desktop width only). */
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function Navigation({ allowedKeys, currentPath, collapsed = false, onToggleCollapse }: NavigationProps) {
  return (
    <nav
      aria-label="Main"
      className={collapsed ? "shell-navigation nav-collapsed" : "shell-navigation"}
      data-testid="shell-navigation"
    >
      {onToggleCollapse && (
        <button
          type="button"
          className="nav-collapse"
          data-testid="nav-collapse"
          aria-expanded={!collapsed}
          onClick={onToggleCollapse}
        >
          {collapsed ? "Expand menu" : "Collapse menu"}
        </button>
      )}
      <NavigationGroups allowedKeys={allowedKeys} currentPath={currentPath} />
    </nav>
  );
}
