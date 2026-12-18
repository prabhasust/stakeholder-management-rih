// Something the interaction form is still reading, or could not read (F-016 FR-028, NFR-UX-10): the types, the roles,
// the topics and the person the form was opened for. Nothing is shown once it is there.
import { SecondaryButton } from "../../shared/components/SecondaryButton";

interface LoadStatusProps {
  isLoading: boolean;
  isFailed: boolean;
  loadingWords?: string;
  failedWords: string;
  /** Names what is tried again, so two failures on one form are two different buttons. */
  retryLabel: string;
  onTryAgain: () => void;
}

export function LoadStatus({ isLoading, isFailed, loadingWords, failedWords, retryLabel, onTryAgain }: LoadStatusProps) {
  if (isLoading && loadingWords !== undefined) return <p role="status" style={{ margin: 0 }}>{loadingWords}</p>;
  if (!isFailed) return null;
  return (
    <div role="alert">
      <p style={{ margin: 0 }}>{failedWords}</p>
      <SecondaryButton label={retryLabel} onClick={onTryAgain} />
    </div>
  );
}
