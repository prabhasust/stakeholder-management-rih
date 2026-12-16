// F-014 (T031, IPS-01): the internal-people sync of a backend started on a developer workstation. It lives in scripts/,
// not services/, because it reads the records mock's run and builds CON-01, and the backend imports neither.
//   - it runs on demand: the `internal-people-sync` job trigger (hub-job-triggers.ts) calls `runNow`;
//   - and after each successful pick-up that finishes after this is made. It is made once the backend has started and
//     read the directory, so the first read at start does not start a sync (NFR-INT-09: the start budget is unchanged).
// Only in simulated mode: any other mode has no store built (`access` is undefined), and a run then fails `unavailable`.
import type { SecretStore } from "../connectors/shared/secret-store";
import type { BackendAccessServices } from "../services/bff/src/api/me-access-route";
import type { EnvironmentProfile } from "../services/bff/src/config/environment-profile";
import type { DirectoryPickup } from "../services/bff/src/directory-access/directory-pickup";
import { createInternalPeopleSync, type InternalPeopleSync } from "../services/bff/src/directory-access/internal-people-sync";
import type { HubClock } from "../services/bff/src/directory-access/membership-record";
import type { StartedRecordsMock } from "./simulated-access-services";
import { createSyncDirectory } from "./simulated-pickup-directory";

export function startLocalInternalPeopleSync(options: {
  profile: EnvironmentProfile;
  secrets: SecretStore;
  certificate: Buffer;
  records: StartedRecordsMock;
  /** The backend's access services as started (read when a run starts, so a test may swap them after start). */
  access: () => BackendAccessServices | undefined;
  directoryPickup: Pick<DirectoryPickup, "record" | "afterSuccessfulPickup">;
  clock: HubClock;
}): InternalPeopleSync {
  const { profile, secrets, certificate, records, access, directoryPickup, clock } = options;
  const sync = createInternalPeopleSync({
    directory: createSyncDirectory(profile, secrets, certificate),
    membership: () => directoryPickup.record(),
    store: () => access()?.registerStore,
    directorySyncToken: () => records.run.directorySyncToken,
    clock,
    // Counts and categories only (IPS-04).
    log: (line) => { process.stderr.write(`internal-people-sync: ${JSON.stringify(line)}\n`); },
  });
  // F-031 (CR-F031-05): the pick-up's run is passed on, so the sync can mark a leaver Left and a rejoiner Active (IPST-01).
  directoryPickup.afterSuccessfulPickup((run) => sync.runNow(run));
  return sync;
}
