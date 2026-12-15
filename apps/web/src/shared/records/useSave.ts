// Saving one user action (F-013 FR-023 to FR-027, NFR-INT-03, NFR-AVL-12; contracts/building-blocks-ui.md "useSave").
// A user action is one press of Save. It may need several single-record calls (FR-027); each call gets one
// Idempotency-Key when the action starts, and every retry of that call reuses it (FR-024), so the record changes once.
//
// - While the calls run, `saving` is true: the Save control is disabled and reads "Saving" (FR-023).
// - A call that got no answer at all (a dropped connection) is sent once more at once, with the same key.
// - Nothing is queued or kept for later (F-005: the store keeps no queue): a failure is shown and the typed values stay
//   on screen; the user decides to try again. **Try again** repeats only the calls that failed (FR-027).
// - A problem is read from its type only (problem-messages.ts), never from its title.
// - Save again after a failure, with the same values, is the same change: each call keeps its key, so a change the hub
//   could not confirm is never applied twice (FR-024). A changed value is a new change with a new key.
// - The page's save indicator is owned here (save-indicator.tsx): cleared when any save starts, "Saved" only when
//   every call of the action was saved (FR-025).
import { useCallback, useRef, useState } from "react";
import { RecordsProblem, type ProblemKind } from "./records-client";
import { SAVED_WORDS, useSaveIndicator } from "./save-indicator";

/** One single-record call of a user action. `send` resolves on success and throws a RecordsProblem on failure. */
export interface SaveCall {
  id: string;
  /** What the call saves, in words, for the per-call results: "Title". */
  label: string;
  /** The value the call sends: the same id and value after a failure reuse the call's key. */
  value?: string;
  send: (idempotencyKey: string) => Promise<void>;
}

export type CallResult =
  | { state: "waiting" }
  | { state: "saved" }
  | { state: "failed"; kind: ProblemKind; field?: string; detail?: string };

export interface SaveState {
  saving: boolean;
  /** One result per call of the last action, in the order given. Empty before the first save. */
  results: ReadonlyArray<{ call: SaveCall; result: CallResult }>;
}

interface ActionCall {
  call: SaveCall;
  key: string;
  result: CallResult;
}

/** The problem kind of anything a call threw; an unknown error is `unavailable` (nothing is shown as saved). */
function failureOf(error: unknown): { kind: ProblemKind; field?: string; detail?: string } {
  return error instanceof RecordsProblem ? { kind: error.kind, field: error.field, detail: error.detail } : { kind: "unavailable" };
}

/** Sends one call; a call that got no answer is sent once more with the same key (Story 4 scenario 3). */
async function sendOnce(call: SaveCall, key: string): Promise<CallResult> {
  try {
    await call.send(key);
    return { state: "saved" };
  } catch (first) {
    if (!(first instanceof RecordsProblem) || first.kind !== "no_answer") return { state: "failed", ...failureOf(first) };
    try {
      await call.send(key);
      return { state: "saved" };
    } catch (second) {
      return { state: "failed", ...failureOf(second) };
    }
  }
}

/**
 * The key for a call of a new action: the key of the same call in the last action when that call failed and sends the
 * same value (the user pressed Save again on what they typed), otherwise a new one.
 */
function keyFor(call: SaveCall, last: readonly ActionCall[]): string {
  const before = last.find((entry) => entry.call.id === call.id);
  const sameChangeFailed = before !== undefined && before.result.state === "failed"
    && call.value !== undefined && before.call.value === call.value;
  return sameChangeFailed ? before.key : crypto.randomUUID();
}

export function useSave() {
  const [state, setState] = useState<SaveState>({ saving: false, results: [] });
  const showSaveStatus = useSaveIndicator();
  // The calls of the last action with their keys; Try again reuses them.
  const action = useRef<ActionCall[]>([]);
  // A second press while saving does nothing: the state may not have re-rendered yet, so a ref decides.
  const inFlight = useRef(false);

  const runCalls = useCallback(async (calls: ActionCall[]): Promise<ActionCall[]> => {
    inFlight.current = true;
    // Whatever the page said about an earlier save no longer holds once this one starts (B5).
    showSaveStatus("");
    setState({ saving: true, results: action.current.map(({ call, result }) => ({ call, result })) });
    // One after another: a later call may depend on the version an earlier one returned.
    for (const entry of calls) {
      entry.result = { state: "waiting" };
      entry.result = await sendOnce(entry.call, entry.key);
    }
    inFlight.current = false;
    setState({ saving: false, results: action.current.map(({ call, result }) => ({ call, result })) });
    if (action.current.every((entry) => entry.result.state === "saved")) showSaveStatus(SAVED_WORDS);
    return action.current;
  }, [showSaveStatus]);

  /** Starts a new user action. Resolves with every call's result. */
  const save = useCallback(async (calls: readonly SaveCall[]) => {
    if (inFlight.current) return undefined;
    const last = action.current;
    action.current = calls.map((call) => ({ call, key: keyFor(call, last), result: { state: "waiting" } as CallResult }));
    return runCalls(action.current);
  }, [runCalls]);

  /** Repeats only the calls of the last action that failed, each with its own key. */
  const tryAgain = useCallback(async () => {
    if (inFlight.current) return undefined;
    return runCalls(action.current.filter((entry) => entry.result.state === "failed"));
  }, [runCalls]);

  /** Forgets the last action (after Cancel, or once its results have been read). */
  const clear = useCallback(() => {
    action.current = [];
    setState({ saving: false, results: [] });
  }, []);

  return { state, save, tryAgain, clear };
}
