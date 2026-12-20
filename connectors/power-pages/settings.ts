// CON-21's settings (data-model §7). No value belongs to a client. The simulated values are test-only values (DEC-F039-11);
// the real ones are set by a person before sandbox. What the catalogue approves is read from the catalogue each time.
import { CATALOGUE_PATH, readCatalogueEntry } from "../shared/catalogue-entry";
import { hasRequiredLimits, limitsFromVariables, SIMULATED_LIMITS, type DataverseLimits } from "../shared/dataverse-kit";
import type { ConnectorEnvironment, ConnectorMode } from "../shared/types";

export { CATALOGUE_PATH };
export const PORTAL_SYSTEM_ID = "SYS-019";
const MINIMUM_TLS_VERSION = "TLSv1.2";
/** The names the simulation gives CON-21's own client (ADR-F039-02). The credential's value is in the vault, not here. */
export const SIMULATED_CLIENT_ID = "srih-sim-portal-reader";
export const SIMULATED_CREDENTIAL_NAME = "con-21-client-credential";
export const SIMULATED_AUDIENCE = "https://portal.srih-sim.example";
export const SIMULATED_ENTITY_SET = "srih_consultationsubmissions";

export interface PortalSettings extends DataverseLimits {
  mode: ConnectorMode;
  environment: ConnectorEnvironment;
  /** The site's Web API address. Missing means the connector is disabled. */
  baseUrl?: string;
  /** The table to read [Confirm with the site owner]. */
  submissionEntitySet: string;
  /** Where CON-21 asks for its own token, and for whom. Used only when no token source is given. */
  tokenUrl?: string;
  clientId: string;
  credentialName: string;
  audience: string;
  minTlsVersion: string;
  /** The certificate to trust for a local mock. Real services use the system's trusted authorities. */
  trustedCertificatePem?: string;
  /** The certificate to trust for the token address of a local identity mock. */
  tokenCertificatePem?: string;
}

export function simulatedPortalSettings(overrides: Partial<PortalSettings> = {}): PortalSettings {
  return {
    mode: "simulated",
    environment: "simulation",
    baseUrl: "https://127.0.0.1:3465",
    submissionEntitySet: SIMULATED_ENTITY_SET,
    clientId: SIMULATED_CLIENT_ID,
    credentialName: SIMULATED_CREDENTIAL_NAME,
    audience: SIMULATED_AUDIENCE,
    minTlsVersion: MINIMUM_TLS_VERSION,
    ...SIMULATED_LIMITS,
    ...overrides,
  };
}

function modeOf(text: string | undefined): ConnectorMode {
  if (text === "simulated" || text === "sandbox" || text === "live") return text;
  throw new Error(`CON21_MODE must be simulated, sandbox or live; it was "${text ?? ""}".`);
}

/**
 * The settings from the `CON21_*` variables. Only simulated mode has default values: elsewhere a value not set stays
 * missing, which disables the connector.
 */
export function portalSettingsFromVariables(variables: Record<string, string | undefined>, environment: ConnectorEnvironment): PortalSettings {
  const mode = modeOf(variables.CON21_MODE);
  const simulated = mode === "simulated";
  const defaults = simulatedPortalSettings();
  return {
    mode,
    environment,
    baseUrl: variables.CON21_BASE_URL || (simulated ? defaults.baseUrl : undefined),
    submissionEntitySet: variables.CON21_SUBMISSION_ENTITY_SET || (simulated ? defaults.submissionEntitySet : ""),
    tokenUrl: variables.CON21_TOKEN_URL || undefined,
    clientId: variables.CON21_CLIENT_ID || (simulated ? defaults.clientId : ""),
    credentialName: variables.CON21_CREDENTIAL_NAME || (simulated ? defaults.credentialName : ""),
    audience: variables.CON21_AUDIENCE || (simulated ? defaults.audience : ""),
    minTlsVersion: MINIMUM_TLS_VERSION,
    ...limitsFromVariables("CON21", variables, simulated),
  };
}

/** An address, a table, a client and every limit set. */
export function hasRequiredSettings(settings: PortalSettings): boolean {
  return Boolean(settings.baseUrl && settings.submissionEntitySet && settings.clientId && settings.credentialName && settings.audience)
    && hasRequiredLimits(settings);
}

/** What the catalogue holds for SYS-019, read now: no entry means no class and no location. */
export function portalCatalogueEntry(cataloguePath: string = CATALOGUE_PATH) {
  return readCatalogueEntry(PORTAL_SYSTEM_ID, cataloguePath);
}
