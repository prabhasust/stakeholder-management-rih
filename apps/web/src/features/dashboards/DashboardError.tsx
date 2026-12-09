// F-027 T042 (FR-026, NFR-UX-10): why a dashboard could not be shown, in the screen's words. Nothing of the failed reply
// is shown.
import { ErrorState } from "../../shared/components/ErrorState";
import { problemMessage } from "../../shared/records/problem-messages";
import type { RecordsProblem } from "../../shared/records/records-client";
import { DASHBOARD_WORDS, throttledWords } from "./dashboard-messages";

function wordsOf({ kind, retryAfterSeconds }: RecordsProblem): { words: string; canTryAgain: boolean } {
  if (kind === "not_allowed") return { words: DASHBOARD_WORDS.notAllowed, canTryAgain: false };
  if (kind === "throttled") return { words: throttledWords(retryAfterSeconds), canTryAgain: true };
  if (kind === "unavailable" || kind === "no_answer") return { words: DASHBOARD_WORDS.unavailable, canTryAgain: true };
  const message = problemMessage(kind, "read");
  return { words: message.lines.join(" "), canTryAgain: message.action === "try_again" };
}

export function DashboardError({ problem, onTryAgain }: { problem: RecordsProblem; onTryAgain: () => void }) {
  const { words, canTryAgain } = wordsOf(problem);
  return <ErrorState message={words} onTryAgain={canTryAgain ? onTryAgain : undefined} />;
}
