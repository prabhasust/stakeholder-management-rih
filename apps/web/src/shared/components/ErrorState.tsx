// The error state every building block shows when its data could not be got (F-013 FR-014; NFR-UX-10): what happened
// and what to do next, from problem-messages.ts, with a **Try again** action where trying again can help. It is an
// alert, so a screen reader says it as soon as it appears. No code, status number or identifier is shown (FR-034).
import { Icon } from "./Icon";
import { SecondaryButton } from "./SecondaryButton";
import "./primitives.css";

interface ErrorStateProps {
  /** What happened and what to do next, in plain words. Shown as text. */
  message: string;
  /** Runs the request again. Without it no Try again action is shown. */
  onTryAgain?: () => void;
  /** True while Try again is shown but cannot be taken yet, such as during a wait the service asked for. */
  tryAgainDisabled?: boolean;
}

/** A plain-words error with an optional Try again action. */
export function ErrorState({ message, onTryAgain, tryAgainDisabled }: ErrorStateProps) {
  return (
    <div role="alert" className="state-panel">
      <p>
        <Icon name="error" />
        {message}
      </p>
      {onTryAgain && <SecondaryButton label="Try again" onClick={onTryAgain} disabled={tryAgainDisabled} />}
    </div>
  );
}
