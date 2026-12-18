// F-008's elevation services for a backend started on a developer workstation in simulated mode (F-013 T013,
// DEC-F013-03). Like `simulated-access-services.ts`, it lives in scripts/, not services/, because it builds in-memory
// stand-ins: product code never imports a test store. Outside simulated mode nothing is built, so every `/bff/` call
// answers 503 (fail closed).
//
// The privileged access tool (CON-14) is not called from this start. F-008's connector refuses to be enabled until its
// processing location is recorded as Australia (NFR-003), and F-008's limits still say "client to confirm". This start
// does not record that on anyone's behalf: its port refuses every call as `unavailable`, which F-008's rules already
// answer as "the tool could not be reached" (ASSUMPTION A-T013-1 in implementation-notes.md).
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import type { PrivilegedAccessPort, SecurityEventOutbox } from "../packages/security-domain/src/ports";
import { elevationSeedOf } from "./elevation-seed";
import { loadSecuritySettings } from "../packages/security-domain/src/settings";
import type { ElevationRouteDependencies } from "../services/bff/src/api/elevation-routes";
import type { EnvironmentProfile } from "../services/bff/src/config/environment-profile";
import { createInMemoryElevationRecordStore, createInMemorySecurityEventOutbox } from "../tests/support/in-memory-elevation-store";

// F-008's simulation profile: its security settings and the label values on top (tests/support/simulation-settings.ts).
const SECURITY_PROFILE = "infra/profiles/proposed/security-settings.simulation.json";
const LABEL_PROFILE = "infra/profiles/proposed/label-settings.simulation.json";

const readJson = (path: string) => JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;

/** A failure the elevation rules read as "the tool could not be reached". */
class ToolNotReached extends Error {
  public readonly category = "unavailable";
  public constructor() {
    super("The privileged access tool is not reachable from the local start.");
  }
}

/** The privileged access port of the local start: refuses every call, so nothing is sent anywhere (fail closed). */
function unreachableTool(): PrivilegedAccessPort {
  const refuse = async (): Promise<never> => { throw new ToolNotReached(); };
  return { createRequest: refuse, readRequest: refuse, listChangedAfter: refuse, endElevation: refuse, listRefusedApprovalAttempts: refuse };
}

/**
 * Builds F-008's elevation services for the backend, or undefined for any mode other than `simulated`.
 * F-034 CR-08: the store starts with the pack's elevation inputs, in simulated mode only, so the access report has requests to show.
 * `outbox` is the hub's own, so an `access.denied` from the elevation door is queued where the hub's other events are (T-AREP-04).
 */
export function createSimulatedElevationServices(
  mode: EnvironmentProfile["mode"], outbox: SecurityEventOutbox = createInMemorySecurityEventOutbox(),
): Omit<ElevationRouteDependencies, "authenticator"> | undefined {
  if (mode !== "simulated") return undefined;
  const settings = loadSecuritySettings({ ...readJson(SECURITY_PROFILE), ...readJson(LABEL_PROFILE) });
  const rightsOf = (roleId: string) => settings.supportRoles.find((role) => role.roleId === roleId) ?? { scopes: [], levels: [] };
  return {
    store: createInMemoryElevationRecordStore(elevationSeedOf(rightsOf)),
    outbox,
    clock: { now: () => new Date() },
    newId: randomUUID,
    port: unreachableTool(),
    settings: {
      maxElevationMinutes: settings.maxElevationMinutes,
      supportRoles: settings.supportRoles,
      elevationRetentionYears: settings.elevationRetentionYears,
    },
  };
}
