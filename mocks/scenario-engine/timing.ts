// The three timing modes (FR-004, FR-014, NFR-001, NFR-004). Steps are scheduled against the run's start, never
// against the previous step, so the time each play takes does not add up.
import type { TimingMode } from "./types";

/** Fast timing mode compresses gaps by 208: the 104 hours from Monday 09:00 to Friday 17:00 play in 30 minutes. */
export const FAST_FACTOR = 208;

/** The real clock, injected so a test can move time without waiting. */
export interface TimingClock {
  now(): number;
  /** Resolves when real time reaches `realMs`, or at once when the signal is aborted. */
  waitUntil(realMs: number, signal?: AbortSignal): Promise<void>;
}

export function realClock(): TimingClock {
  return {
    now: () => Date.now(),
    waitUntil: (realMs, signal) => new Promise<void>((resolve) => {
      const delay = realMs - Date.now();
      if (delay <= 0 || signal?.aborted) { resolve(); return; }
      const timer = setTimeout(done, delay);
      function done(): void { clearTimeout(timer); signal?.removeEventListener("abort", done); resolve(); }
      signal?.addEventListener("abort", done);
    }),
  };
}

/** How fast a mock's simulated clock runs: 1 in live, 208 in fast, 0 in step (time stands still between triggers). */
export function clockRate(mode: TimingMode): number {
  return mode === "live" ? 1 : mode === "fast" ? FAST_FACTOR : 0;
}

/** The file's mode unless whoever starts the run chooses another (Clarification Q4). */
export function chooseTimingMode(fileMode: TimingMode, starterMode: TimingMode | undefined): TimingMode {
  return starterMode ?? fileMode;
}

/** Time order, and file order for steps at the same time (FR-014). Array.sort is stable. */
export function orderSteps<T extends { index: number; simulatedMs: number }>(steps: readonly T[]): T[] {
  return [...steps].sort((first, second) => first.simulatedMs - second.simulatedMs || first.index - second.index);
}

/** Real milliseconds after the run starts at which each step plays. A step before T has a zero offset: it plays at once. */
export function planOffsets(simulatedMs: readonly number[], startMs: number, mode: "live" | "fast"): number[] {
  if ((mode as TimingMode) === "step") throw new Error("Step timing mode has no schedule: each trigger plays one step.");
  const rate = clockRate(mode);
  return simulatedMs.map((time) => Math.max(0, time - startMs) / rate);
}

export interface ScheduledPlay {
  offsetMs: number;
  play: () => Promise<void>;
}

/** Plays each item when real time reaches start + offset; stops before the next item once the signal is aborted. */
export async function runOnSchedule(
  plan: readonly ScheduledPlay[], clock: TimingClock, startMs: number, signal?: AbortSignal,
): Promise<void> {
  for (const item of plan) {
    if (signal?.aborted) return;
    await clock.waitUntil(startMs + item.offsetMs, signal);
    if (signal?.aborted) return;
    await item.play();
  }
}
