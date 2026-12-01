// Reading a scenario file (FR-002, NFR-007, TM-01, TM-12): confined to one folder, size-capped before parsing,
// parsed with js-yaml's JSON schema only (no custom tags), and refused if it shares nodes between places.
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { JSON_SCHEMA, load } from "js-yaml";
import { ScenarioRefusal } from "./types";

export const SCENARIO_ROOT = "tests/scenarios";
export const MAX_SCENARIO_BYTES = 64 * 1024;

/** Letters, digits and hyphens in up to three path segments: no dot, so no `..`, no extension, no encoded dot. */
const SCENARIO_ID = /^[a-z0-9-]+(\/[a-z0-9-]+){0,2}$/;

export class ScenarioIdError extends Error {}
export class ScenarioNotFoundError extends Error {}

function tooLarge(): ScenarioRefusal {
  return new ScenarioRefusal("file-too-large", undefined, undefined, `The scenario file is larger than ${MAX_SCENARIO_BYTES / 1024} KB.`);
}

/**
 * A YAML alias makes two places in the file point at one node, which is how a small file expands into a huge
 * one. Scenario files need no aliases, so any node reached twice refuses the file.
 */
function assertNoSharedNodes(root: unknown): void {
  const seen = new Set<object>();
  const pending: unknown[] = [root];
  while (pending.length > 0) {
    const node = pending.pop();
    if (typeof node !== "object" || node === null) continue;
    if (seen.has(node)) {
      throw new ScenarioRefusal("schema-violation", undefined, undefined, "The scenario file uses a YAML alias, which scenario files do not allow.");
    }
    seen.add(node);
    pending.push(...Object.values(node));
  }
}

/** Parses scenario text; the result still has to pass the validator. */
export function parseScenarioText(text: string): unknown {
  if (Buffer.byteLength(text, "utf8") > MAX_SCENARIO_BYTES) throw tooLarge();
  let value: unknown;
  try {
    value = load(text, { schema: JSON_SCHEMA });
  } catch {
    throw new ScenarioRefusal("schema-violation", undefined, undefined, "The scenario file is not valid YAML, or uses a feature scenario files do not allow.");
  }
  assertNoSharedNodes(value);
  return value;
}

/** Reads `<root>/<scenarioId>.yaml`. The id is checked first and the path confirmed to be inside the root. */
export function readScenarioFile(scenarioId: string, root = SCENARIO_ROOT): unknown {
  if (!SCENARIO_ID.test(scenarioId)) throw new ScenarioIdError("The scenario id is not allowed.");
  const path = resolve(join(root, `${scenarioId}.yaml`));
  if (!path.startsWith(resolve(root) + sep)) throw new ScenarioIdError("The scenario id is not allowed.");
  if (!existsSync(path)) throw new ScenarioNotFoundError("No scenario file has that id.");
  if (statSync(path).size > MAX_SCENARIO_BYTES) throw tooLarge();
  return parseScenarioText(readFileSync(path, "utf8"));
}
