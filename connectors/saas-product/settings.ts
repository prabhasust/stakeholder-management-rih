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
