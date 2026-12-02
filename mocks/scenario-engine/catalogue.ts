// The system ids of the integration catalogue (governance/semantics/integration-catalogue.yaml), read once.
// The validator checks a `fault.set` system against them; the proxy refuses to front any of them.
import { existsSync, readFileSync } from "node:fs";

const CATALOGUE = "governance/semantics/integration-catalogue.yaml";

let cached: Set<string> | undefined;

/** `SYS-001` to `SYS-026`: the backends the hub reaches through a connector. */
export function catalogueSystemIds(): Set<string> {
  if (cached) return cached;
  const text = existsSync(CATALOGUE) ? readFileSync(CATALOGUE, "utf8") : "";
  cached = new Set([...text.matchAll(/^\s*-\s*id:\s*(SYS-\d{3})\s*$/gm)].map((match) => match[1]));
  return cached;
}
