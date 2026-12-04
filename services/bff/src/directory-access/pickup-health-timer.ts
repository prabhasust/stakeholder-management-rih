// The pick-up health check's own timer (FR-025, Story 4 scenario 6; data-model §6; port §5). Once a minute on the hub
// clock, independent of the pick-up's read timer: a stopped pick-up, or a run that never returns, still raises the
// late pick-up event. The scenario engine also runs it on demand as the job trigger `directory-pickup-health` (FR-013).
import type { HubClock } from "./membership-record";
import type { PickupHealth } from "./pickup-health";

export interface PickupHealthTimer {
  /** Runs one health check at the hub clock's time now. */
  checkNow(): Promise<void>;
  start(): void;
  stop(): void;
}

const ONE_MINUTE_MILLISECONDS = 60_000;

export function createPickupHealthTimer(deps: { health: PickupHealth; clock: HubClock }): PickupHealthTimer {
  const { health, clock } = deps;
  let timer: NodeJS.Timeout | undefined;

  const checkNow = () => health.check(clock.now());

  return {
    checkNow,
    start() {
      if (timer) return;
      // A check that fails (the outbox cannot be reached) is tried again at the next minute; it never stops the timer.
      timer = setInterval(() => { checkNow().catch(() => undefined); }, ONE_MINUTE_MILLISECONDS);
      // The timer alone does not keep the process running: the server does.
      timer.unref();
    },
    stop() {
      if (timer) clearInterval(timer);
      timer = undefined;
    },
  };
}
