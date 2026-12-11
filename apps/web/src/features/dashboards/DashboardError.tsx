// F-027 T042 (FR-026, NFR-UX-10): why a dashboard could not be shown, in the screen's words. Nothing of the failed reply
// is shown.
import { useEffect, useState } from "react";
import { ErrorState } from"../../shared/components/ErrorState";
import { problemMessage } from "../../shared/records/problem-messages";
import type { RecordsProblem } from "../../shared/records/records-client";
import { DASHBOARD_WORDS, throttledWords } from "./dashboard-messages";

/** The two refusals of a report the viewer can put right: the hub's sentence is shown when it is one of these. */
const CAN_BE_PUT_RIGHT: readonly string[] = [DASHBOARD_WORDS.fileTooLarge, DASHBOARD_WORDS.badDataFromMe];

/** The words of a refusal or failure, for the view's own state and for a download that failed (T051). */
export function wordsOf({ kind, retryAfterSeconds, typeName, detail }: RecordsProblem): { words: string; canTryAgain: boolean } {
  if (typeName === "timeout") return { words: DASHBOARD_WORDS.timeout, canTryAgain: true };
  if (typeName === "bad_data") {
    return { words: detail !== undefined && CAN_BE_PUT_RIGHT.includes(detail) ? detail : DASHBOARD_WORDS.badData, canTryAgain: false };
  }
  if (kind === "not_allowed") return { words: DASHBOARD_WORDS.notAllowed, canTryAgain: false };
  if (kind === "throttled") return { words: throttledWords(retryAfterSeconds), canTryAgain: true };
  if (kind === "unavailable" || kind === "no_answer") return { words: DASHBOARD_WORDS.unavailable, canTryAgain: true };
  const message = problemMessage(kind, "read");
  return { words: message.lines.join(" "), canTryAgain: message.action === "try_again" };
}

/** True until the wait the hub asked for after "busy" is over (contracts/dashboards-ui.md: Try again after n seconds). */
function useStillWaiting({ kind, retryAfterSeconds }: RecordsProblem): boolean {
  const seconds = kind === "throttled" ? retryAfterSeconds : undefined;
  const [waiting, setWaiting] = useState(seconds !== undefined);
  useEffect(() => {
    setWaiting(seconds !== undefined);
    if (seconds === undefined) return;
    const timer = setTimeout(() => setWaiting(false), seconds * 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  return waiting;
}

export function DashboardError({ problem, onTryAgain }: { problem: RecordsProblem; onTryAgain: () => void }) {
  const { words, canTryAgain } = wordsOf(problem);
  const waiting = useStillWaiting(problem);
  return <ErrorState message={words} onTryAgain={canTryAgain ? onTryAgain : undefined} tryAgainDisabled={waiting} />;
}
