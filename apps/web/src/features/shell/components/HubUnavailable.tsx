// Shown in place of the whole shell when the hub does not answer (F-010 FR-012, NFR-AVL-12, threat T-16). It shows no
// name, role or navigation, so nothing stale is on screen, and it saves or queues nothing. The status strip stays, so
// the SIMULATED DATA marker is still there (FR-010). After a 429, useShellSession ignores Try again until Retry-After.
import { PageMessage } from "../../../shared/shell/PageMessage";
import { SHELL_MESSAGES } from "../../../shared/shell/shell-messages";
import { StatusStrip } from "./StatusStrip";

interface HubUnavailableProps {
  webMode: unknown;
  backendMode: unknown;
  onTryAgain: () => void;
}

export function HubUnavailable({ webMode, backendMode, onTryAgain }: HubUnavailableProps) {
  return (
    <div className="hub-unavailable" data-testid="hub-unavailable">
      <StatusStrip webMode={webMode} backendMode={backendMode} />
      <main id="main-content" tabIndex={-1} className="shell-page-area">
        <PageMessage
          text={SHELL_MESSAGES.hubUnavailable.text}
          action={<button type="button" onClick={onTryAgain}>{SHELL_MESSAGES.hubUnavailable.actions[0]}</button>}
        />
      </main>
    </div>
  );
}
