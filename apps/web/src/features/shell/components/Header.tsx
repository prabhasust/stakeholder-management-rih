// The top bar (F-010 FR-002, FR-009, FR-028, FR-031; F-051 FR-035, FR-036; design-system.md 4): where you are, the
// search box that opens the command palette, the status strip with the SIMULATED DATA pill, any control a later
// feature registered, quick create and the user menu. The brand is at the top of the sidebar.
// Inside a Teams tab, Teams shows its own header, so this becomes a slim bar: the status strip and the user menu only.
import type { ReactNode } from "react";
import { Icon } from "../../../shared/components/Icon";
import type { ShellWebSettings } from "../../../shared/config/web-settings";
import { useOptionalAskPane } from "../../ask/AskPaneProvider";
import { AskButton } from "../../ask/components/AskButton";
import { QuickCreate } from "../../../shared/records/QuickCreate";
import { useOptionalRecordsSession } from "../../../shared/records/records-context";
import { useHeaderControls } from "../../../shared/shell/header-controls";
import { openCommandPalette } from "../../../shared/shell/open-palette";
import type { ShellHost } from "../../../shared/shell/teams-host";
import type { ShellUserView } from "../../../shared/shell/shell-user-view";
import { Breadcrumb } from "../../../shared/theme-components/Breadcrumb";
import { UserMenu } from "./UserMenu";

// Each place is empty and hidden from screen readers until something fills it. Notifications is filled by F-032's control.
const PLACES = ["search", "ask", "capture-inbox", "notifications"] as const;

interface HeaderProps {
  shell: ShellWebSettings;
  view: ShellUserView;
  onSignOut: () => void;
  /** The status strip (F-010 FR-010); the shell passes it so the header does not need to know the mode. */
  status?: ReactNode;
  host?: ShellHost;
  /** The page's title, for the breadcrumb. */
  pageTitle?: string;
}

export function Header({ view, onSignOut, status, host = "browser", pageTitle = "" }: HeaderProps) {
  const records = useOptionalRecordsSession();
  const controls = useHeaderControls();
  const ask = useOptionalAskPane();
  if (host === "teams") {
    return (
      <header className="shell-header teams-bar" data-testid="teams-bar">
        <div className="shell-header-status">{status}</div>
        {/* F-028 FR-017: the same Ask button and pane as the browser form, so the two forms give the same result. */}
        {ask && <AskButton testId="teams-bar-ask" />}
        <UserMenu view={view} onSignOut={onSignOut} />
      </header>
    );
  }
  return (
    <header className="shell-header" data-testid="shell-header">
      <Breadcrumb current={pageTitle} />
      <button type="button" className="header-search" data-testid="header-search" onClick={openCommandPalette}>
        <Icon name="search" />
        <span className="header-search-words">Search people, records and topics</span>
        <kbd className="header-search-key">Ctrl K</kbd>
      </button>
      <div className="shell-header-status">{status}</div>
      {PLACES.map((place) => {
        // F-028: the Ask button takes the `ask` place once the pane exists; with no pane the place stays reserved.
        if (place === "ask" && ask) return <AskButton key={place} testId="header-ask" />;
        const filled = controls.filter((control) => control.place === place);
        return (
          <div key={place} className="header-place" data-testid={`header-place-${place}`} aria-hidden={filled.length === 0 ? true : undefined}>
            {filled.map((control, index) => <span key={index}>{control.render()}</span>)}
          </div>
        );
      })}
      {/* F-013 FR-021: the quick create (+), shown only when a feature registered an action the user may use. */}
      <QuickCreate getMyAccess={records?.client.getMyAccess} />
      <UserMenu view={view} onSignOut={onSignOut} />
    </header>
  );
}
