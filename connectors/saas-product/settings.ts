// CON-23's settings (data-model §7). No value belongs to a client. The simulated values are test-only values (Q7):
// the real ones come with a named product. What the catalogue approves is read from the catalogue each time.
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import type { ConnectorEnvironment, ConnectorMode } from "../shared/types";

export const CATALOGUE_PATH = "governance/semantics/integration-catalogue.yaml";
const SAAS_SYSTEM_ID = "SYS-017";

export interface SaasSettings {
  mode: ConnectorMode;
  environment: ConnectorEnvironment;
  /** The product's address. Missing means the connector is disabled. */
  baseUrl?: string;
  /** Where the product processes data. Only exactly `Australia` lets anything leave (FR-011). */
  processingLocation?: string;
  attemptTimeoutMilliseconds: number;
  /** The whole call with its retries and waits. */
  totalBudgetMilliseconds: number;
  retryLimit: number;
  backOffMilliseconds: number;
  breakerFailures: number;
  breakerOpenMilliseconds: number;
  requestsPerSecond: number;
  pageSize: number;
  /** The certificate to trust for a local mock. Real services use the system's trusted authorities. */
  trustedCertificatePem?: string;
}

export function simulatedSaasSettings(overrides: Partial<SaasSettings> = {}): SaasSettings {
  return {
    mode: "simulated",
    environment: "simulation",
    baseUrl: "https://127.0.0.1:3448",
    processingLocation: "Australia",
    attemptTimeoutMilliseconds: 2_000,
    totalBudgetMilliseconds: 9_000,
    retryLimit: 2,
    backOffMilliseconds: 200,
    breakerFailures: 5,
    breakerOpenMilliseconds: 30_000,
    requestsPerSecond: 10,
    pageSize: 50,
    ...overrides,
  };
}

/** The numeric settings and the variable each is set by (data-model §7). */
const LIMIT_VARIABLES = {
  attemptTimeoutMilliseconds: "CON23_ATTEMPT_TIMEOUT_MILLISECONDS",
  totalBudgetMilliseconds: "CON23_TOTAL_BUDGET_MILLISECONDS",
  retryLimit: "CON23_RETRY_LIMIT",
  backOffMilliseconds: "CON23_BACK_OFF_MILLISECONDS",
  breakerFailures: "CON23_BREAKER_FAILURES",
  breakerOpenMilliseconds: "CON23_BREAKER_OPEN_MILLISECONDS",
  requestsPerSecond: "CON23_RATE_LIMIT",
  pageSize: "CON23_PAGE_SIZE",
} as const;

type LimitName = keyof typeof LIMIT_VARIABLES;
const LIMIT_NAMES = Object.keys(LIMIT_VARIABLES) as LimitName[];

function modeOf(text: string | undefined): ConnectorMode {
  if (text === "simulated" || text === "sandbox" || text === "live") return text;
  throw new Error(`CON23_MODE must be simulated, sandbox or live; it was "${text ?? ""}".`);
}

/**
 * The settings from the `CON23_*` variables. Only simulated mode has default values: elsewhere a value not set stays
 * missing, which disables the connector, and the processing location is the catalogue's recorded residency.
 */
export function saasSettingsFromVariables(
  variables: Record<string, string | undefined>,
  environment: ConnectorEnvironment,
): SaasSettings {
  const mode = modeOf(variables.CON23_MODE);
  const simulated = mode === "simulated";
  const defaults = simulatedSaasSettings();
  const limits = Object.fromEntries(LIMIT_NAMES.map((name) => {
    const text = variables[LIMIT_VARIABLES[name]];
    return [name, text ? Number(text) : simulated ? defaults[name] : Number.NaN];
  })) as Record<LimitName, number>;
  return {
    mode,
    environment,
    baseUrl: variables.CON23_BASE_URL || (simulated ? defaults.baseUrl : undefined),
    processingLocation: simulated ? variables.CON23_PROCESSING_LOCATION || defaults.processingLocation : catalogueResidency(),
    ...limits,
  };
}

/** An address, and every limit a whole number of at least 1. Only the retry limit may be 0: no retries. */
export function hasRequiredSettings(settings: SaasSettings): boolean {
  return Boolean(settings.baseUrl) && LIMIT_NAMES.every((name) =>
    Number.isInteger(settings[name]) && settings[name] >= (name === "retryLimit" ? 0 : 1));
}

interface CatalogueSystem {
  id: string;
  data_classes?: string[];
  residency?: string;
}

function saasEntry(cataloguePath: string): CatalogueSystem | undefined {
  const catalogue = parse(readFileSync(cataloguePath, "utf8")) as Record<string, unknown>;
  const systems = Object.values(catalogue).filter(Array.isArray).flat() as CatalogueSystem[];
  return systems.find((system) => system.id === SAAS_SYSTEM_ID);
}

/** The data classes the catalogue approves for the SaaS product. No entry means none. */
export function catalogueDataClasses(cataloguePath: string = CATALOGUE_PATH): string[] {
  return saasEntry(cataloguePath)?.data_classes ?? [];
}

/** The catalogue's recorded residency, which is what sandbox and live modes go by. */
export function catalogueResidency(cataloguePath: string = CATALOGUE_PATH): string | undefined {
  return saasEntry(cataloguePath)?.residency;
}
