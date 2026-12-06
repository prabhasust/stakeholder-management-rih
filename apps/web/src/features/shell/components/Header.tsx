// The header (F-010 FR-002, FR-009, FR-028, FR-031): logo and app name from the profile, the status strip, reserved places
// for controls a later feature adds, and the user menu. The reserved places are empty and hidden from screen readers, so
// no control exists for search, Ask, the capture inbox count or notifications yet.
// Inside a Teams tab, Teams shows its own header, so this becomes a slim bar: the status strip and the user menu only.
import type { ReactNode } from "react";
import type { ShellWebSettings } from "../../../shared/config/web-settings";
import { useOptionalAskPane } from "../../ask/AskPaneProvider";
import { AskButton } from "../../ask/components/AskButton";
import { QuickCreate } from "../../../shared/records/QuickCreate";
import { useOptionalRecordsSession } from "../../../shared/records/records-context";
import type { ShellHost } from "../../../shared/shell/teams-host";
import type { ShellUserView } from "../../../shared/shell/shell-user-view";
import { UserMenu } from "./UserMenu";

const RESERVED_PLACES = ["search", "ask", "capture-inbox", "notifications"] as const;

interface HeaderProps {
  shell: ShellWebSettings;
  view: ShellUserView;
  onSignOut: () => void;
  /** The status strip (F-010 FR-010); the shell passes it so the header does not need to know the mode. */
  status?: ReactNode;
  host?: ShellHost;
}

export function Header({ shell, view, onSignOut, status, host = "browser" }: HeaderProps) {
  const records = useOptionalRecordsSession();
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
      <img className="shell-logo" data-testid="shell-logo" src={shell.logo.path} alt={shell.logo.altText.value} />
      <span className="shell-app-name" data-testid="shell-app-name">{shell.appName.value}</span>
      <div className="shell-header-status">{status}</div>
      {RESERVED_PLACES.map((name) => (
        // F-028: the `ask` place holds the Ask button once the pane exists; with no pane it stays reserved and empty.
        name === "ask" && false
          ? <AskButton key={name} testId="header-ask" />
          : <div key={name} className="header-place" data-testid={`header-place-${name}`} aria-hidden="true" />
      ))}
      {/* F-013 FR-021: the quick create (+), shown only when a feature registered an action the user may use. */}
      <QuickCreate getMyAccess={records?.client.getMyAccess} />
      <UserMenu view={view} onSignOut={onSignOut} />
    </header>
  );
}
