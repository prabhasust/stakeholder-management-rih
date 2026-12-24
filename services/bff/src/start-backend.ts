// Starts the backend: checks the settings file first, so a bad one stops the start with a plain message (FR-005, NFR-002).
// Listens on the loopback address unless the caller says otherwise; hosted addresses are set by F-011.
// F-006 (T120, FR-011): the caller passes the access services it built for the profile's mode, or none.
// F-009 (T031, port §3): the backend starts the directory pick-up and decides every request on its membership record.
// The caller builds CON-01 and hands in its two reads, because the backend never imports the identity connector.
// F-009 (T044, FR-011, FR-025): access changes and the late pick-up event go to the F-008 outbox the caller shares; the
// health timer runs apart from the read timer, so a stopped pick-up still raises its event.
// F-019 (T022): the caller hands in CON-11 (`assistant`); the outbox is passed to the server too (the outbox gap).
import { readFileSync } from "node:fs";
import type { Server } from "node:https";
import { hasActiveElevation } from "../../../packages/security-domain/src/elevation/active-check";
import type { ElevationRecordStore, SecurityEventOutbox } from "../../../packages/security-domain/src/ports";
import type { ActiveElevationCheck, SupportAccessDependency } from "./directory-access/support-access";
import type { BackendAccessServices } from "./api/me-access-route";
import { readInterfaceSettings, type InterfaceVariables } from "./assistant-interface/settings";
import { loadEnvironmentProfile, ProfileError } from "./config/environment-profile";
import { createAccessChangeEvents } from "./directory-access/access-change-events";
import { createDirectoryPickup, type DirectoryPickup, type PickupDirectory, type PickupLogLine } from "./directory-access/directory-pickup";
import type { HubClock } from "./directory-access/membership-record";
import { createPickupHealth, type PickupHealth } from "./directory-access/pickup-health";
import { createPickupHealthTimer, type PickupHealthTimer } from "./directory-access/pickup-health-timer";
import type { JobControlServices } from "./job-control/relay";
import { businessRoleHoldersOf, createUsageMarker } from "./admin/usage-marks";
import { createBackendServer, type BackendOptions } from "./server";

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
  /** F-008's elevation services (F-013 DEC-F013-03), built by the caller for the profile's mode; absent, `/bff/` is 503. */
  elevation?: BackendOptions["elevation"];
  /** Test only (F-013 LS-08); `createBackendServer` refuses them outside a simulated test harness. */
  testRoutes?: BackendOptions["testRoutes"];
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
  /** F-009 (T034, T047): the job-control relay's services. Absent, every relay route answers 503 (fail closed). */
  jobControl?: JobControlServices;
  /**
   * F-009 (T055, FR-026, FR-028): F-008's active-elevation check, asked on the hub clock for each support
   * administrator's request. Default: F-008's `hasActiveElevation` on `elevationStore`; with neither, no elevation is
   * ever active, so a support administrator is refused (fail closed, P7).
   */
  elevationCheck?: ActiveElevationCheck;
  /** F-008's elevation store, shared with the reconcile job (T047). */
  elevationStore?: ElevationRecordStore;
  /** F-019 (T022): CON-11 and the user's assistant token, built by the caller. Absent, the ask route answers 503. */
  assistant?: BackendOptions["assistant"];
  /** F-041: CON-23 and the SaaS stores, built by the caller. Absent, every SaaS route answers 503. */
  saas?: BackendOptions["saas"];
  /** F-039: CON-19 and the user's Dynamics 365 token, built by the caller. Absent, the Dynamics routes answer 503. */
  dynamics?: BackendOptions["dynamics"];
  powerAppClientIds?: BackendOptions["powerAppClientIds"];
  /** F-029: the `CON18_*` variables. Defaults to the process environment; tests give their own. */
  interfaceVariables?: InterfaceVariables;
  appActions?: BackendOptions["appActions"];
  /** F-027: CON-10 and the viewer's reporting token, built by the caller. Absent, the dashboard routes answer 503. */
  reports?: BackendOptions["reports"];
  /** F-042: CON-25 and the person's token for the reference database, built by the caller. Absent, the reference-data routes answer `not_available`. */
  referenceData?: BackendOptions["referenceData"];
  /** F-045: CON-16 for the receipt reads, built by the caller. Absent, a receipt's status is shown as not checked. */
  receiptPortal?: BackendOptions["receiptPortal"];
  /** Test only (F-018): `createBackendServer` refuses it outside a simulated test harness. */
  calendarMatchingTestSwitch?: boolean;
  /** Test only (F-025): `createBackendServer` refuses it outside a simulated test harness. */
  relationshipClock?: () => Date;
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
  /** The support step every records path and the documents gateway take (T055): the check on the hub clock. */
  supportAccess: SupportAccessDependency;
}

/** No store and no check given: nobody is ever elevated, so support administrators are refused (fail closed). */
const NO_ELEVATION: ActiveElevationCheck = async () => ({ active: false, scopes: [], levels: [] });

function elevationCheckOf(options: Pick<StartBackendOptions, "elevationCheck" | "elevationStore">): ActiveElevationCheck {
  if (options.elevationCheck) return options.elevationCheck;
  const store = options.elevationStore;
  return store ? (directoryId, at) => hasActiveElevation(store, directoryId, at) : NO_ELEVATION;
}

const PICKUP_SETTINGS_MISSING =
  "The environment profile has no directoryPickup settings, so the backend cannot confirm anyone's access and does not start.";

const SYSTEM_CLOCK: HubClock = { now: () => new Date() };

const writePickupLine = (line: PickupLogLine) => { process.stdout.write(`${JSON.stringify(line)}\n`); };

/** Resolves when the server is listening. Rejects with a ProfileError when the settings file is not acceptable. */
export async function startBackend(options: StartBackendOptions): Promise<StartedBackend> {
  const profile = loadEnvironmentProfile(options.profilePath, { supportGroupId: options.supportGroupId, powerAppClientIds: options.powerAppClientIds });
  // F-009 (FR-010, P7): with no pick-up settings no membership can be confirmed, so the backend does not start.
  if (!profile.directoryPickup) throw new ProfileError(PICKUP_SETTINGS_MISSING);
  const settings = profile.directoryPickup;
  const clock = options.clock ?? SYSTEM_CLOCK;
  // F-029 (FR-012, FR-026, FR-027): the CON-18 mode settings, read once. A refused setting throws, so the start fails (exit 1)
  // as CON-11's does, and no interface call can be answered. The settings are never printed.
  const interfaceSettings = readInterfaceSettings(options.interfaceVariables ?? process.env);

  const events = createAccessChangeEvents({ outbox: options.securityEvents, clock });
  const health = createPickupHealth({ events, settings, processStartedAt: clock.now() });
  const directoryPickup = createDirectoryPickup({
    directory: options.pickupDirectory, settings, clock, events, health, log: options.pickupLog ?? writePickupLine,
  });

  // F-034 (D-09, D-10): the usage marks. Without the access services' create-only write there are none, and nothing else changes.
  const markWeeklyActivity = options.access?.markWeeklyActivity?.bind(options.access);
  const usageMarker = markWeeklyActivity === undefined ? undefined : createUsageMarker({
    mark: markWeeklyActivity, now: () => clock.now(), writeDiagnosticLine: (line) => { process.stdout.write(`${line}\n`); },
  });
  // D-09: after each successful pick-up, every enabled business-role holder is marked for the current week. It is not waited for.
  // Added before the first read, so the first read marks too; a mark already there is no change. Only the accounts in the
  // record are handed over, so the usage marks never reach the membership record itself (privacy threat P-01).
  if (usageMarker !== undefined) {
    directoryPickup.afterSuccessfulPickup(() => usageMarker.markHolders(businessRoleHoldersOf(directoryPickup.record().entries.values(), profile.identity.hubGroupRoles)));
  }

  const certificate = readFileSync(options.certificatePath);
  const server = createBackendServer({
    usageMarker,
    profile,
    tls: { cert: certificate, key: readFileSync(options.keyPath) },
    // The local certificate is trusted for reading the identity mock's keys, in simulated mode only.
    trustedCertificate: certificate,
    access: options.access,
    elevation: options.elevation,
    testRoutes: options.testRoutes,
    jobControl: options.jobControl,
    // F-019 (T022): the outbox this start already holds now reaches the server, for the assistant's `ai.query` events.
    assistant: options.assistant,
    interfaceSettings,
    securityEvents: options.securityEvents,
    saas: options.saas,
    dynamics: options.dynamics,
    powerAppClientIds: options.powerAppClientIds,
    appActions: options.appActions,
    reports: options.reports,
    referenceData: options.referenceData,
    receiptPortal: options.receiptPortal,
    calendarMatchingTestSwitch: options.calendarMatchingTestSwitch,
    relationshipClock: options.relationshipClock,
    membership:{ record: () => directoryPickup.record(), clock, maxAgeMinutes: settings.membershipMaxAgeMinutes },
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
  return {
    server, directoryPickup, pickupHealth: { ...healthTimer, snapshot: () => health.snapshot() },
    supportAccess: { check: elevationCheckOf(options), clock },
  };
}
