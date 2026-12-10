// F-033 test support: a slow-mode test fakes the timers but leaves the network real, so the mock registers its delay
// a few turns of the event loop after the request is sent. Advancing the clock before that would miss the delay;
// this waits until a new fake timer exists.
import { expect, vi } from "vitest";

/** Waits, a turn of the event loop at a time, until a fake timer beyond `countBefore` has been set. */
export async function untilTimerSet(countBefore: number): Promise<void> {
  for (let turn = 0; turn < 5_000 && vi.getTimerCount() <= countBefore; turn += 1) await new Promise((resolve) => setImmediate(resolve));
  expect(vi.getTimerCount()).toBeGreaterThan(countBefore);
}
