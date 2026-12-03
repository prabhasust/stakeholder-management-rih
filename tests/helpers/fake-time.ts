// Fake timers for the move tests (SC-004: a 15-minute budget checked in seconds). Only `setTimeout`, `clearTimeout` and
// `Date` are faked, so the loopback requests to the documents mock still run on real I/O. `settle` waits while a
// request is on its way, then moves the fake clock straight to the next timer (a back-off wait, a copy poll), and
// repeats until the work is done. The mock stamps its log with the same faked clock, so a test reads the waits from
// the mock's log.
//
// Why `busy`: while a request is on its way, the only timer is that request's 8,000 ms time limit. Moving the clock
// then would cut the request off, so the clock moves only when the caller says no request is on its way.
import { vi } from "vitest";

// Taken when this file loads, before any test fakes the timers.
const realSetTimeout = globalThis.setTimeout;
const realPause = (milliseconds: number): Promise<void> => new Promise((resolve) => realSetTimeout(resolve, milliseconds));

/** Real time given to the code after a reply, so it reaches its next request or its next wait. */
const PAUSE_MILLISECONDS = 5;

export function useFakeTime(): void {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
}

export function useRealTime(): void {
  vi.useRealTimers();
}

/** Runs the work to its end under fake time and returns its value and how much fake time it took. */
export async function settle<T>(work: () => Promise<T>, busy: () => boolean): Promise<{ value: T; elapsedMilliseconds: number }> {
  const startedAt = Date.now();
  let done = false;
  let value: T | undefined;
  let failure: unknown;
  let failed = false;
  void work().then(
    (result) => { value = result; done = true; },
    (error: unknown) => { failure = error; failed = true; done = true; },
  );
  while (!done) {
    await realPause(PAUSE_MILLISECONDS);
    if (done || busy()) continue;
    // Quiet twice in a row before the clock moves: the code has finished with the last reply and is waiting on a timer.
    await realPause(PAUSE_MILLISECONDS);
    if (done || busy()) continue;
    if (vi.getTimerCount() > 0) await vi.advanceTimersToNextTimerAsync();
  }
  if (failed) throw failure;
  return { value: value as T, elapsedMilliseconds: Date.now() - startedAt };
}
