// Runs a connector call that waits (retries, a limiter, the 5,000 ms limit) on a fake clock, against real loopback
// sockets (F-037 tests of the fault modes; FR-012, FR-017). Fake timers only move when a test moves them, and a real
// reply only arrives when the event loop gets a turn. So the helper alternates: give the real I/O a short real pause,
// then jump the fake clock to the next timer. Without the pause a jump could fire a 5,000 ms limit while a reply is
// still on its way. Only `setTimeout`, `clearTimeout` and `Date` are faked, so sockets and promises run as usual.
import { vi } from "vitest";

/** The real time given to socket traffic before each jump of the fake clock. */
const REAL_PAUSE_MILLISECONDS = 20;
/** More jumps than any call here needs; a call still waiting after this many is stuck. */
const MOST_JUMPS = 2_000;

/** Starts the fake clock. Call `vi.useRealTimers()` (an `afterEach` does) when the test is over. */
export function useFakeClock(): void {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
}

/** Waits in real time without using a (faked) timer: it keeps handing the event loop to sockets until the time is up. */
async function realPause(milliseconds: number): Promise<void> {
  const startedAt = performance.now();
  do {
    await new Promise<void>((resolve) => setImmediate(resolve));
  } while (performance.now() - startedAt < milliseconds);
}

/** Moves the fake clock timer by timer until `work` settles, and returns what it returned. */
export async function runOnFakeClock<T>(work: Promise<T>): Promise<T> {
  let isSettled = false;
  const settled = work.finally(() => { isSettled = true; });
  settled.catch(() => undefined);
  for (let jump = 0; jump < MOST_JUMPS && !isSettled; jump += 1) {
    await realPause(REAL_PAUSE_MILLISECONDS);
    if (isSettled) break;
    await vi.advanceTimersToNextTimerAsync();
  }
  if (!isSettled) throw new Error("The call did not settle on the fake clock");
  return work;
}

/** Moves the fake clock forward by `milliseconds`, giving socket traffic its pause first and after. */
export async function passFakeTime(milliseconds: number): Promise<void> {
  await realPause(REAL_PAUSE_MILLISECONDS);
  await vi.advanceTimersByTimeAsync(milliseconds);
  await realPause(REAL_PAUSE_MILLISECONDS);
}
