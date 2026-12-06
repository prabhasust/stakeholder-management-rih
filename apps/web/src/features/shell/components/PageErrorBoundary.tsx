// Holds a fault in one page inside the page area (F-010 FR-014, threat T-14). The header, navigation, footer and marker
// stay and keep working; the page area shows one sentence with Try again and a link to Home. The shell gives it the
// page's path as its `key`, so moving to another page starts it afresh.
//
// This is the app's one class component. React can catch a render error only in a class with getDerivedStateFromError;
// there is no hook for it (frontend standard FE-13; decision DG-07). It shows no detail of the error: no message, code,
// stack trace or record identifier reaches the screen.
import { Component, type ReactNode } from "react";
import { SHELL_MESSAGES } from "../../../shared/shell/shell-messages";
import { GoHomeLink } from "./pages/GoHomeLink";

export class PageErrorBoundary extends Component<{ children: ReactNode }, { faulted: boolean }> {
  public state = { faulted: false };

  public static getDerivedStateFromError(): { faulted: boolean } {
    return { faulted: true };
  }

  private readonly tryAgain = () => this.setState({ faulted: false });

  public render(): ReactNode {
    if (!this.state.faulted) return this.props.children;
    return (
      <div className="page-message">
        <p data-testid="page-message">{SHELL_MESSAGES.pageFault.text}</p>
        <div data-testid="message-action">
          <button type="button" onClick={this.tryAgain}>{SHELL_MESSAGES.pageFault.actions[0]}</button>{" "}
          <GoHomeLink />
        </div>
      </div>
    );
  }
}
