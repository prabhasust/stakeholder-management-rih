// A clock a test can move (SIM-RT-08, FR-004, FR-012). It stands still until the test advances it,
// so the 30-minute outage and the lapse at minute M run in no real time.
import type { Clock } from "../../packages/security-domain/src/ports";

export interface FakeClock extends Clock {
  advanceMinutes(minutes: number): void;
}

const MILLISECONDS_PER_MINUTE = 60 * 1000;

export function createFakeClock(start: Date): FakeClock {
  let nowMilliseconds = start.getTime();

  return {
    now: () => new Date(nowMilliseconds),
    advanceMinutes(minutes: number) {
      nowMilliseconds += minutes * MILLISECONDS_PER_MINUTE;
    },
  };
}
