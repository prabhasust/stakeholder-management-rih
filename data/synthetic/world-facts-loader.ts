// World-fact loading and hypothetical marking for FR-002 and FR-005.
import { readFileSync } from "node:fs";
import type { WorldFact } from "./types";

/** Loads world facts only when source and check date are present. */
export function loadWorldFacts(path: string): WorldFact[] {
  const facts = JSON.parse(readFileSync(path, "utf8")) as WorldFact[];
  return facts.filter((fact) => fact.organisationId && fact.source && fact.checkedDate);
}
