// What the proxy may forward to (FR-026, FR-027, FR-029, NFR-INT-06, SIM-DIR-01): the identity service mock, and each
// service in the direct-call list setting, which is empty by default (Clarification Q3). Every target is loopback, and
// no catalogue system may be on the list: a catalogue system is reached through its connector, never by a direct call.
import { catalogueSystemIds } from "../scenario-engine/catalogue";
import { EnvironmentGuardError, assertLoopbackUrl, type SimulationSettings } from "../scenario-engine/environment-guard";

export const IDENTITY_SERVICE = "identity";

/** Service name to the base URL of its mock; null when that mock does not exist yet (the identity mock is F-004's). */
export type ProxyTargets = Map<string, string | null>;

/** Reads the targets from the settings. Throws, naming the setting, if the proxy must not start. */
export function readProxyTargets(settings: SimulationSettings): ProxyTargets {
  const targets: ProxyTargets = new Map();
  if (settings.identityServiceMockUrl !== null) assertLoopbackUrl("identityServiceMockUrl", settings.identityServiceMockUrl);
  targets.set(IDENTITY_SERVICE, settings.identityServiceMockUrl);
  const catalogue = catalogueSystemIds();
  settings.directCallList.forEach((entry, position) => {
    assertLoopbackUrl(`directCallList[${position}].targetUrl`, entry.targetUrl);
    if (entry.service === IDENTITY_SERVICE || catalogue.has(entry.service.toUpperCase())) {
      throw new EnvironmentGuardError(
        "settings_refused",
        `Direct-call list entry ${position} names a system in the integration catalogue or the identity route, which a direct call list may not (NFR-INT-06).`,
      );
    }
    targets.set(entry.service, entry.targetUrl);
  });
  return targets;
}
