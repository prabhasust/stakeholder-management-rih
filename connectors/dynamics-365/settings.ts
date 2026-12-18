// CON-19's settings (data-model §7). No value belongs to a client. The simulated values are test-only values (DEC-F039-11);
// the real ones are set by a person before sandbox. What the catalogue approves is read from the catalogue each time.
import { CATALOGUE_PATH, readCatalogueEntry } from "../shared/catalogue-entry";
import { hasRequiredLimits, limitsFromVariables, SIMULATED_LIMITS, type DataverseLimits } from "../shared/dataverse-kit";
import type { ConnectorEnvironment, ConnectorMode } from "../shared/types";

export { CATALOGUE_PATH };
export const DYNAMICS_SYSTEM_ID = "SYS-015";
/** The minimum TLS version the client accepts (NFR-SEC; FR-011). */
const MINIMUM_TLS_VERSION = "TLSv1.2";

export interface DynamicsSettings extends DataverseLimits {
  mode: ConnectorMode;
  environment: ConnectorEnvironment;
  /** The environment's address. Missing means the connector is disabled. */
  baseUrl?: string;
  minTlsVersion: string;
  /** The certificate to trust for a local mock. Real services use the system's trusted authorities. */
  trustedCertificatePem?: string;
}

export function simulatedDynamicsSettings(overrides: Partial<DynamicsSettings> = {}): DynamicsSettings {
  return {
    mode: "simulated",
    environment: "simulation",
    baseUrl: "https://127.0.0.1:3455",
    minTlsVersion: MINIMUM_TLS_VERSION,
    ...SIMULATED_LIMITS,
    ...overrides,
  };
}

function modeOf(text: string | undefined): ConnectorMode {
  if (text === "simulated" || text === "sandbox" || text === "live") return text;
  throw new Error(`CON19_MODE must be simulated, sandbox or live; it was "${text ?? ""}".`);
}

/**
 * The settings from the `CON19_*` variables. Only simulated mode has default values: elsewhere a value not set stays
 * missing, which disables the connector.
 */
export function dynamicsSettingsFromVariables(variables: Record<string, string | undefined>, environment: ConnectorEnvironment): DynamicsSettings {
  const mode = modeOf(variables.CON19_MODE);
  const simulated = mode === "simulated";
  return {
    mode,
    environment,
    baseUrl: variables.CON19_BASE_URL || (simulated ? simulatedDynamicsSettings().baseUrl : undefined),
    minTlsVersion: MINIMUM_TLS_VERSION,
    ...limitsFromVariables("CON19", variables, simulated),
  };
}

/** An address and every limit set. */
export function hasRequiredSettings(settings: DynamicsSettings): boolean {
  return Boolean(settings.baseUrl) && hasRequiredLimits(settings);
}

/** What the catalogue holds for SYS-015, read now: no entry means no class and no location. */
export function dynamicsCatalogueEntry(cataloguePath: string = CATALOGUE_PATH) {
  return readCatalogueEntry(DYNAMICS_SYSTEM_ID, cataloguePath);
}
