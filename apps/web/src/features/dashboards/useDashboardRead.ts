// F-027 T042 (FR-026): one read of a dashboard door: loading, failed with the whole problem (its kind and the wait the
// hub asked for), or ready. A reply to an older request is never shown as the newer one's.
import { useCallback, useEffect, useState } from "react";
import { RecordsProblem } from "../../shared/records/records-client";

export type DashboardRead<T> =
  | { status: "loading" }
  | { status: "failed"; problem: RecordsProblem }
  | { status: "ready"; value: T };

/**
 * Runs `load` whenever `key` changes.
 * @param key a text that changes exactly when the request changes
 */
export function useDashboardRead<T>(key: string, load: () => Promise<T>): { state: DashboardRead<T>; tryAgain: () => void } {
  const [attempt, setAttempt] = useState(0);
  const [read, setRead] = useState<{ forKey: string; state: DashboardRead<T> }>({ forKey: "", state: { status: "loading" } });
  const requestKey = `${key}#${attempt}`;

  useEffect(() => {
    let current = true;
    load().then(
      (value) => { if (current) setRead({ forKey: requestKey, state: { status: "ready", value } }); },
      (failure: unknown) => {
        const problem = failure instanceof RecordsProblem ? failure : new RecordsProblem("unavailable");
        if (current) setRead({ forKey: requestKey, state: { status: "failed", problem } });
      },
    );
    return () => { current = false; };
    // `requestKey` stands for every input of `load`; listing `load` itself would ask again on every render.
  }, [requestKey]);

  const tryAgain = useCallback(() => setAttempt((count) => count + 1), []);
  return { state: read.forKey === requestKey ? read.state : { status: "loading" }, tryAgain };
}
