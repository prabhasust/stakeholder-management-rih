// One register read for a screen (F-014; F-013's four states): loading, failed with F-013's problem kind, or ready.
// A reply to an older request is dropped, so a slow reply never replaces a newer one. "Try again" asks once more.
import { useCallback, useEffect, useState } from "react";
import { RecordsProblem, type ProblemKind } from "../../shared/records/records-client";

export type ReadState<T> =
  | { status: "loading" }
  | { status: "failed"; kind: ProblemKind }
  | { status: "ready"; value: T };

/**
 * Runs `load` whenever `key` changes and gives its state.
 * @param key a text that changes exactly when the request changes (the request's inputs, joined)
 */
export function useRegisterRead<T>(key: string, load: () => Promise<T>): { state: ReadState<T>; tryAgain: () => void } {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ forKey: string; value: ReadState<T> }>({ forKey: "", value: { status: "loading" } });
  const requestKey = `${key}#${attempt}`;

  useEffect(() => {
    let current = true;
    load().then(
      (value) => { if (current) setState({ forKey: requestKey, value: { status: "ready", value } }); },
      (problem: unknown) => {
        if (current) setState({ forKey: requestKey, value: { status: "failed", kind: problem instanceof RecordsProblem ? problem.kind : "unavailable" } });
      },
    );
    return () => { current = false; };
    // `requestKey` stands for every input of `load`; listing `load` itself would ask again on every render.
  }, [requestKey]);

  const tryAgain = useCallback(() => setAttempt((count) => count + 1), []);
  // Until the reply for this request arrives the screen is loading: an older reply is never shown as this one's.
  return { state: state.forKey === requestKey ? state.value : { status: "loading" }, tryAgain };
}
