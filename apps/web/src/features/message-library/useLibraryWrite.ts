// F-022 (FR-025; F-013 FR-024): one change sent to an issue or library door. One Idempotency-Key for the user's action, kept
// while the same change is sent again, so a change the hub could not confirm is never made twice. A failure is kept as the
// problem the screen words (`libraryProblemMessage`); what the user typed is never cleared by it.
import { useRef, useState } from "react";
import { problemOfFailure } from "./library-door";
import type { LibraryProblem } from "./library-messages";

export interface LibraryWriteState {
  saving: boolean;
  problem: LibraryProblem | undefined;
  /** Sends the change named by `change` (its text decides whether the key is reused); the reply, or undefined when it failed. */
  send: <Reply>(change: string, run: (idempotencyKey: string) => Promise<Reply>) => Promise<Reply | undefined>;
  clear: () => void;
}

export function useLibraryWrite(): LibraryWriteState {
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<LibraryProblem | undefined>(undefined);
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
      setProblem(problemOfFailure(failure));
      return undefined;
    } finally {
      setSaving(false);
    }
  }

  return { saving, problem, send, clear: () => setProblem(undefined) };
}
