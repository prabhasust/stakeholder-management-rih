// The one place a connector learns what the integration catalogue approves for its system: the data classes and where the
// product keeps the data (F-039 FR-013, ADR-F039-04). The file is read on every call, so a person's change to the
// catalogue is honoured on the next call, and a placeholder is never taken for Australia.
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import type { ConnectorMode } from "./types";

export const CATALOGUE_PATH = "governance/semantics/integration-catalogue.yaml";

export interface CatalogueEntry {
  dataClasses: string[];
  residency: string | undefined;
}

interface CatalogueSystem {
  id: string;
  data_classes?: string[];
  residency?: string;
}

/** The ways the catalogue writes "in Australia": two plain texts and the four Azure regions (DEC-F039-02). */
const AUSTRALIA_LOCATIONS = new Set([
  "Australia", "Australia geography", "australiaeast", "australiasoutheast", "australiacentral", "australiacentral2",
]);

/** True only for a recorded Australian location. No value, an empty value or a `<placeholder>` is false. */
export function recordedLocationIsAustralia(residency: string | undefined): boolean {
  return residency !== undefined && AUSTRALIA_LOCATIONS.has(residency);
}

/** What the catalogue holds for a system. A system it does not list has no class and no location, so nothing leaves. */
export function readCatalogueEntry(systemId: string, cataloguePath: string = CATALOGUE_PATH): CatalogueEntry {
  const catalogue = parse(readFileSync(cataloguePath, "utf8")) as Record<string, unknown>;
  const systems = Object.values(catalogue).filter(Array.isArray).flat() as CatalogueSystem[];
  const entry = systems.find((system) => system.id === systemId);
  return { dataClasses: entry?.data_classes ?? [], residency: entry?.residency };
}

/** The shape a test harness carries the view in, so start-up scripts need not name the option (T-TOV-01). */
export interface TestOnlyCatalogueView {
  testOnlyCatalogueEntry?: CatalogueEntry;
}

/** Hands a harness's view, and nothing else of the harness, to a connector's options. */
export function catalogueViewOf(harness: TestOnlyCatalogueView | undefined): TestOnlyCatalogueView {
  return { testOnlyCatalogueEntry: harness?.testOnlyCatalogueEntry };
}

/**
 * The test-only catalogue view (DEC-F039-03) replaces the catalogue's entry so a test can show what the connector does
 * once a person has approved a system. It is a code argument only. Two guards: simulated mode, and NODE_ENV=test.
 */
export function acceptTestOnlyCatalogueEntry(
  entry: CatalogueEntry | undefined,
  mode: ConnectorMode,
  nodeEnvironment: string | undefined,
): CatalogueEntry | undefined {
  if (entry === undefined) return undefined;
  if (mode !== "simulated" || nodeEnvironment !== "test") {
    throw new Error("The test-only catalogue view is refused: it is allowed only in simulated mode under NODE_ENV=test.");
  }
  return entry;
}
