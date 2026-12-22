// F-045 T065 (FR-007, FR-008): one change sent to the watch. The Idempotency-Key belongs to the user's action and is kept while the same
// change is sent again, so a change the hub could not confirm is never made twice. A failure is kept as words; what the user chose stays.
import { useRef, useState } from "react";
import { writeProblemWords } from "./policy-watch-messages";
import { WatchProblemError } from "./policy-watch-write-door";

export interface WatchWrite {
  saving: boolean;
  /** The words for the last failure, or undefined. */
  problem: string | undefined;
  /** Sends the change named by `change` (its text decides whether the key is reused); the reply, or undefined when it failed. */
  send: <Reply>(change: string, run: (idempotencyKey: string) => Promise<Reply>) => Promise<Reply | undefined>;
  clear: () => void;
}

export function useWatchWrite(): WatchWrite {
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | undefined>(undefined);
  const action = useRef<{ change: string; key: string } | undefined>(undefined);

  async function send<Reply>(change: string, run: (idempotencyKey: string) => Promise<Reply>): Promise<Reply | undefined> {
    if (action.current?.change !== change) action.current = { change, key: crypto.randomUUID() };
    setSaving(true);
    setProblem(undefined);
    try {
      const reply = await run(action.current.key);
      action.current = undefined;
      return reply;
    } catch (failure) {
      setProblem(writeProblemWords(failure instanceof WatchProblemError ? failure.problem : { status: 0 }));
      return undefined;
    } finally {
      setSaving(false);
    }
  }

  return { saving, problem, send, clear: () => setProblem(undefined) };
}
