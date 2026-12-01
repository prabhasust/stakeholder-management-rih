// Reads facts about each connector from the integration catalogue: who it acts as (FR-003, NFR-SEC-A11)
// and where its target processes data (FR-008, NFR-INT-08). The catalogue is read as text, as the F-003
// generator does, so no YAML package is needed.
import { readFileSync } from "node:fs";
import type { ActsAsLookup } from "../domain/job";

const DEFAULT_CATALOGUE_PATH = "governance/semantics/integration-catalogue.yaml";

function catalogueBlocks(cataloguePath: string): string[] {
  return readFileSync(cataloguePath, "utf8").split(/\n\s+- id: /).slice(1);
}

/** Returns a lookup from a `CON-…` id to its `acts_as` text, e.g. `service` or `signed-in user`. */
export function createCatalogueActsAs(cataloguePath: string = DEFAULT_CATALOGUE_PATH): ActsAsLookup {
  const actsAsByConnector = new Map<string, string>();
  for (const block of catalogueBlocks(cataloguePath)) {
    const connectorId = block.match(/connector: "(CON-[0-9]+)"/)?.[1];
    const actsAs = block.match(/acts_as: "([^"]*)"/)?.[1];
    if (connectorId && actsAs) actsAsByConnector.set(connectorId, actsAs);
  }
  return (connectorId) => actsAsByConnector.get(connectorId);
}

/** Returns a lookup from a `CON-…` id to the `residency` text of its target, e.g. `Australia geography`. */
export function createCatalogueResidency(cataloguePath: string = DEFAULT_CATALOGUE_PATH): (connectorId: string) => string | undefined {
  const residencyByConnector = new Map<string, string>();
  for (const block of catalogueBlocks(cataloguePath)) {
    const connectorId = block.match(/connector: "(CON-[0-9]+)"/)?.[1];
    const residency = block.match(/residency: "([^"]*)"/)?.[1];
    if (connectorId && residency) residencyByConnector.set(connectorId, residency);
  }
  return (connectorId) => residencyByConnector.get(connectorId);
}
