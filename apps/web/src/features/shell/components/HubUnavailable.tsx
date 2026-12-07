// Shown in place of the whole shell when the hub does not answer (F-010 FR-012, NFR-AVL-12, threat T-16). It shows no
// name, role or navigation, so nothing stale is on screen, and it saves or queues nothing. The status strip stays, so
// the SIMULATED DATA marker is still there (FR-010). After a 429, useShellSession ignores Try again until Retry-After.
// F-009 (FR-008, CR-F009-01): when the backend answered 503 because it cannot confirm the person's access, the words
// say that instead; the page is otherwise the same.
import { PageMessage } from "../../../shared/shell/PageMessage";
import { SHELL_MESSAGES } from "../../../shared/shell/shell-messages";
import { StatusStrip } from "./StatusStrip";

interface HubUnavailableProps {
  webMode: unknown;
  backendMode: unknown;
  /** True when the backend answered 503 `identity_unavailable`. */
  accessUnconfirmed?: boolean;
  onTryAgain: () => void;
}

export function HubUnavailable({ webMode, backendMode, accessUnconfirmed = false, onTryAgain }: HubUnavailableProps) {
  const message = accessUnconfirmed ? SHELL_MESSAGES.accessUnconfirmed : SHELL_MESSAGES.hubUnavailable;
  return (
    <div className="hub-unavailable" data-testid="hub-unavailable">
      <StatusStrip webMode={webMode} backendMode={backendMode} />
      <main id="main-content" tabIndex={-1} className="shell-page-area lone-card">
        <PageMessage
          text={message.text}
          action={<button type="button" onClick={onTryAgain}>{message.actions[0]}</button>}
        />
      </main>
    </div>
  );
}
