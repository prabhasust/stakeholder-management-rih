// The hub's scheduled work as engine job triggers (F-009 R-08; FR-013, SIM-RT-04, SIM-RT-08). A scenario's
// `tick {job: directory-pickup}` runs one directory read and `tick {job: directory-pickup-health}` one health check, at
// the step's simulated time, so a fast or step-mode run proves the hour without waiting one. No HTTP route is added:
// the triggers call the running backend's own handles (startBackend returns them).
//
// A trigger cannot be awaited by the engine (F-043's registry calls it and returns), so each one is tracked here and
// `settled()` waits for all of them; a failed job is logged by the job itself and never stops the engine.
import type { IdentityRunState } from "../mocks/identity/identity-run-state";
import type { JobTriggerRegistry } from "../mocks/scenario-engine/target-map";
import type { ElevationRecordStore, SecurityEventOutbox } from "../packages/security-domain/src/ports";
import type { InternalPeopleSync } from "../services/bff/src/directory-access/internal-people-sync";
import type { StartedBackend } from "../services/bff/src/start-backend";
import type { LocalHubClock } from "./local-hub-clock";

export interface HubJobs {
  /** Resolves when every job a tick has started so far has finished. */
  settled(): Promise<void>;
}

/** The hub's shared parts the simulation's jobs also use (F-009 T047). */
export interface LocalHub {
  clock: LocalHubClock;
  /** F-008's outbox: the backend's access-change and late pick-up events, and the elevation events. */
  securityEvents: SecurityEventOutbox;
  /** F-008's elevation store, shared by `elevation-reconcile` and the backend's active-elevation check (T055). */
  elevationStore: ElevationRecordStore;
  /** The identity mock's `default` run, the directory the pick-up reads; the PAM bridge applies changes to it (T053). */
  identityRun: () => IdentityRunState;
  directoryPickup: StartedBackend["directoryPickup"];
  pickupHealth: StartedBackend["pickupHealth"];
  /** F-014 (IPS-01): the internal-people sync, for a test that wants its counts. The job trigger runs the same one. */
  internalPeopleSync?: InternalPeopleSync;
  jobs: HubJobs;
}

/** A job the local landscape adds besides the pick-up's two (F-008's dispatch and reconcile jobs, T047). */
export type ExtraHubJob = () => Promise<unknown>;

export function registerHubJobs(
  jobs: JobTriggerRegistry,
  hub: {
    clock: LocalHubClock;
    directoryPickup: Pick<StartedBackend["directoryPickup"], "runNow">;
    pickupHealth: Pick<StartedBackend["pickupHealth"], "checkNow">;
    extra?: Record<string, ExtraHubJob>;
  },
): HubJobs {
  const running = new Set<Promise<unknown>>();

  const register = (job: string, run: () => Promise<unknown>) => {
    jobs.register(job, (simulatedTime) => {
      if (simulatedTime) hub.clock.moveTo(simulatedTime);
      const started = run().catch(() => undefined).finally(() => { running.delete(started); });
      running.add(started);
    });
  };

  register("directory-pickup", () => hub.directoryPickup.runNow());
  register("directory-pickup-health", () => hub.pickupHealth.checkNow());
  for (const [job, run] of Object.entries(hub.extra ?? {})) register(job, run);

  return {
    async settled() {
      while (running.size > 0) await Promise.all([...running]);
    },
  };
}
