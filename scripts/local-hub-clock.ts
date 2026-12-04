// The hub clock of the local landscape (F-009 R-08; FR-013, SIM-RT-04). The backend's pick-up schedule, the hour and
// the health check are all measured on it. Until a scenario runs it is the real clock. Each engine `tick` for a hub
// job moves it to the step's simulated time (scripts/hub-job-triggers.ts), and from there it runs on in real time.
// It never goes back: the membership record and the health check compare times, and a clock that went back would
// make a fresh read look old. Simulated mode only; a hosted backend uses the system clock.
import type { HubClock } from "../services/bff/src/directory-access/membership-record";

export interface LocalHubClock extends HubClock {
  /** Moves the clock to this time, if it is later than now. */
  moveTo(simulatedTime: Date): void;
}

export function createLocalHubClock(realNow: () => number = Date.now): LocalHubClock {
  // The simulated time last set, and the real time it was set at. Undefined: the clock is the real clock.
  let setTo: { simulatedMs: number; atRealMs: number } | undefined;

  const now = () => new Date(setTo === undefined ? realNow() : setTo.simulatedMs + (realNow() - setTo.atRealMs));

  return {
    now,
    moveTo(simulatedTime) {
      if (simulatedTime.getTime() <= now().getTime()) return;
      setTo = { simulatedMs: simulatedTime.getTime(), atRealMs: realNow() };
    },
  };
}
