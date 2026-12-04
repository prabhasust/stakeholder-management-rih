// Starts the backend: checks the settings file first, so a bad one stops the start with a plain message (FR-005, NFR-002).
// Listens on the loopback address unless the caller says otherwise; hosted addresses are set by F-011.
// F-006 (T120, FR-011): the caller passes the access services it built for the profile's mode, or none.
// F-009 (T031, port §3): the backend starts the directory pick-up and decides every request on its membership record.
// The caller builds CON-01 and hands in its two reads, because the backend never imports the identity connector.
// F-009 (T044, FR-011, FR-025): access changes and the late pick-up event go to the F-008 outbox the caller shares; the
// health timer runs apart from the read timer, so a stopped pick-up still raises its event.
import { readFileSync } from "node:fs";
import type { Server } from "node:https";
import type { SecurityEventOutbox } from "../../../packages/security-domain/src/ports";
import type { BackendAccessServices } from "./api/me-access-route";
import { loadEnvironmentProfile, ProfileError } from "./config/environment-profile";
import { createAccessChangeEvents } from "./directory-access/access-change-events";
import { createDirectoryPickup, type DirectoryPickup, type PickupDirectory, type PickupLogLine } from "./directory-access/directory-pickup";
import type { HubClock } from "./directory-access/membership-record";
import { createPickupHealth, type PickupHealth } from "./directory-access/pickup-health";
import { createPickupHealthTimer, type PickupHealthTimer } from "./directory-access/pickup-health-timer";
import { createBackendServer } from "./server";

export interface StartBackendOptions {
  profilePath: string;
  port: number;
  certificatePath: string;
  keyPath: string;
  host?: string;
  /**
   * F-006's access services, built by the caller for the profile's mode (T120). Absent, every F-006 route answers
   * 503 (fail closed): the backend never builds a store token source of its own.
   */
  access?: BackendAccessServices;
  /** F-008's support group (security settings), which the pick-up must never read (F-009 Q7). */
  supportGroupId?: string;
  /** F-009: CON-01's two reads, built by the caller with the support group refused. */
  pickupDirectory: PickupDirectory;
  /** F-009: F-008's security event outbox, where access changes and the late pick-up event go. */
  securityEvents: SecurityEventOutbox;
  /** The hub clock. Defaults to the system clock; the scenario engine and tests move it. */
  clock?: HubClock;
  /** Where pick-up log lines go (counts and categories only). Defaults to standard output. */
  pickupLog?: (line: PickupLogLine) => void;
}

export interface StartedBackend {
  server: Server;
  /** The running pick-up, so the scenario engine can run it on demand (FR-013). */
  directoryPickup: DirectoryPickup;
  /**
   * The pick-up health check on its own timer (FR-025): stopping the pick-up leaves it running. `checkNow` is the job
   * trigger `directory-pickup-health` (FR-013); `snapshot` shows the last success and whether its event was sent.
   */
  pickupHealth: PickupHealthTimer & Pick<PickupHealth, "snapshot">;
}

const PICKUP_SETTINGS_MISSING =
  "The environment profile has no directoryPickup settings, so the backend cannot confirm anyone's access and does not start.";

const SYSTEM_CLOCK: HubClock = { now: () => new Date() };

const writePickupLine = (line: PickupLogLine) => { process.stdout.write(`${JSON.stringify(line)}\n`); };

/** Resolves when the server is listening. Rejects with a ProfileError when the settings file is not acceptable. */
export async function startBackend(options: StartBackendOptions): Promise<StartedBackend> {
  const profile = loadEnvironmentProfile(options.profilePath, { supportGroupId: options.supportGroupId });
  // F-009 (FR-010, P7): with no pick-up settings no membership can be confirmed, so the backend does not start.
  if (!profile.directoryPickup) throw new ProfileError(PICKUP_SETTINGS_MISSING);
  const settings = profile.directoryPickup;
  const clock = options.clock ?? SYSTEM_CLOCK;

  const events = createAccessChangeEvents({ outbox: options.securityEvents, clock });
  const health = createPickupHealth({ events, settings, processStartedAt: clock.now() });
  const directoryPickup = createDirectoryPickup({
    directory: options.pickupDirectory, settings, clock, events, health, log: options.pickupLog ?? writePickupLine,
  });

  const certificate = readFileSync(options.certificatePath);
  const server = createBackendServer({
    profile,
    tls: { cert: certificate, key: readFileSync(options.keyPath) },
    // The local certificate is trusted for reading the identity mock's keys, in simulated mode only.
    trustedCertificate: certificate,
    access: options.access,
    membership: { record: () => directoryPickup.record(), clock, maxAgeMinutes: settings.membershipMaxAgeMinutes },
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(options.port, options.host ?? "127.0.0.1", resolve);
  });

  // Started only once the server listens, and stopped with it, so a failed start leaves no timer behind.
  const healthTimer = createPickupHealthTimer({ health, clock });
  directoryPickup.start();
  healthTimer.start();
  server.once("close", () => { directoryPickup.stop(); healthTimer.stop(); });
  // The start resolves once the first read has finished, so a started backend has read the directory. If that read
  // failed, the backend still starts and refuses every /api request with 503 until a read succeeds (FR-010).
  await directoryPickup.runNow();
  return { server, directoryPickup, pickupHealth: { ...healthTimer, snapshot: () => health.snapshot() } };
}
