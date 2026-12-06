// The results of a user action that needed several single-record calls (F-013 FR-027; Story 4 scenario 9): which
// calls were saved and which were not, in words, never "everything was saved" when one failed, and **Try again**, which
// repeats only the failed calls.
import { SecondaryButton } from "../components/SecondaryButton";
import { problemMessage } from "./problem-messages";
import type { CallResult, SaveCall } from "./useSave";
import "./records.css";

interface MultiCallResultsProps {
  results: ReadonlyArray<{ call: SaveCall; result: CallResult }>;
  onTryAgain: () => void;
  saving: boolean;
}

function words(result: CallResult): string {
  if (result.state === "saved") return "Saved.";
  if (result.state === "waiting") return "Not sent yet.";
  return `Not saved. ${problemMessage(result.kind, "save").lines.join(" ")}`;
}

export function MultiCallResults({ results, onTryAgain, saving }: MultiCallResultsProps) {
  const failed = results.filter(({ result }) => result.state === "failed").length;
  return (
    <div data-testid="multi-call-results" role="group" aria-label="What was saved">
      <p>{failed === 0 ? "Every change was saved." : `${results.length - failed} of ${results.length} changes were saved. ${failed} were not.`}</p>
      <ul className="multi-results">
        {results.map(({ call, result }) => (
          <li key={call.id} data-testid="call-result" data-state={result.state}>{call.label}: {words(result)}</li>
        ))}
      </ul>
      {failed > 0 && <SecondaryButton label="Try again" onClick={onTryAgain} disabled={saving} />}
    </div>
  );
}
