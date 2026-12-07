// Compiles an entry template with the pinned Bicep CLI, for the structural tests (npm run test:infra).
// When the CLI is missing or is not the pinned version, the suites are skipped and reported `not run`; a person runs them.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

export type ArmNode = { [key: string]: unknown };

export interface ArmResource extends ArmNode {
  type: string;
  name?: string;
  properties?: ArmNode;
  tags?: unknown;
}

export interface ArmTemplate extends ArmNode {
  resources?: unknown;
}

export const PINNED_BICEP: string = (JSON.parse(readFileSync("infra/tooling.json", "utf8")) as { bicep: string }).bicep;

/** The installed Bicep CLI version, or undefined when there is none. */
export function installedBicep(): string | undefined {
  const run = spawnSync("bicep", ["--version"], { encoding: "utf8" });
  return run.status === 0 ? /(\d+\.\d+\.\d+)/.exec(run.stdout)?.[1] : undefined;
}

/** True when the pinned CLI is installed. A suite uses `describe.skipIf(!bicepReady)` and so reports `not run`, never a pass. */
export const bicepReady = installedBicep() === PINNED_BICEP;

const compiled = new Map<string, ArmTemplate>();

/**
 * Compiles an entry template to the ARM template as an object.
 * A suite body runs at collection time even when the suite is skipped, so without the pinned CLI this returns an empty
 * template; the skipped tests never read it.
 */
export function compileTemplate(entry: string): ArmTemplate {
  if (!bicepReady) return { resources: [] };
  const cached = compiled.get(entry);
  if (cached) return cached;
  const run = spawnSync("bicep", ["build", entry, "--stdout"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (run.status !== 0) throw new Error(`bicep build ${entry} failed: ${run.stderr}`);
  const template = JSON.parse(run.stdout) as ArmTemplate;
  compiled.set(entry, template);
  return template;
}

/** True when the template is already compiled, so asking for it costs nothing. */
export function isCompiled(entry: string): boolean {
  return compiled.has(entry);
}

// Compiled as a suite loads, not inside its first test: the compiler takes seconds on a busy machine, and a test's time
// limit is for what the test checks.
for (const entry of ["infra/environment.bicep", "infra/mock-hub.bicep"]) compileTemplate(entry);

function resourceList(resources: unknown): ArmResource[] {
  if (Array.isArray(resources)) return resources as ArmResource[];
  return resources && typeof resources === "object" ? (Object.values(resources) as ArmResource[]) : [];
}

/** Every resource of the template, and of each module's nested template, flattened. Deployments are included as resources too. */
export function allResources(template: ArmTemplate): ArmResource[] {
  const found: ArmResource[] = [];
  const visit = (resources: unknown) => {
    for (const resource of resourceList(resources)) {
      found.push(resource);
      const nested = (resource.properties as ArmNode | undefined)?.template as ArmTemplate | undefined;
      if (nested) visit(nested.resources);
    }
  };
  visit(template.resources);
  return found;
}

/** Resources of one type, case-insensitively as ARM compares types. */
export function resourcesOfType(template: ArmTemplate, type: string): ArmResource[] {
  return allResources(template).filter((resource) => resource.type.toLowerCase() === type.toLowerCase());
}

/** The compiled template as text, for questions such as "does the name RT-05 appear". */
export function textOf(template: ArmTemplate): string {
  return JSON.stringify(template);
}

/** Every object anywhere in a value, so a test can ask "is there any object with this property". */
export function* everyObject(value: unknown): Generator<ArmNode> {
  if (Array.isArray(value)) {
    for (const item of value) yield* everyObject(item);
  } else if (value && typeof value === "object") {
    yield value as ArmNode;
    for (const child of Object.values(value)) yield* everyObject(child);
  }
}
