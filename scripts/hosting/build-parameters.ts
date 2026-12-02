// Builds parameters.json from an accepted profile, the deploy-time references and the artefacts (data model section 4).
// It copies and reshapes values only. Nothing here is specific to one environment: that is what keeps the templates thin (ADR-003).
import { JsonObject, JsonValue, isObject } from "../profile-check/types";

export const MOCK_HUB_TARGET = "mock-hub";
const COMPONENT_IDENTITY_KEYS = ["webAppIdentity", "bffIdentity", "backgroundServiceIdentity"];
const RECOVERY_NAME_KEYS = ["resourceGroup", "keyVault", "containerRegistry"];

export interface References {
  values: { [name: string]: string };
  componentPrincipals?: { [identityName: string]: string };
  mockHubConnections?: { [environmentName: string]: JsonObject };
  importedCertificates?: string[];
  mockHubLink?: JsonObject;
}

export interface BuildInput {
  profile: JsonObject;
  references: References;
  artefacts: JsonObject;
  /** An environment name in the profile, or `mock-hub`. */
  target: string;
  recovery: boolean;
}

export interface BuiltParameters {
  parameters: JsonObject;
  /** The `... PENDING: ...` lines for what a person supplies in a later pass. */
  pending: string[];
}

const referenceName = (reference: string) => reference.slice("ref:".length);

/** Every named reference inside a value, once each, in the order first met. */
export function referencesIn(value: JsonValue, found = new Set<string>()): string[] {
  if (typeof value === "string" && value.startsWith("ref:")) found.add(referenceName(value));
  else if (Array.isArray(value)) value.forEach((item) => referencesIn(item, found));
  else if (isObject(value)) Object.values(value).forEach((item) => referencesIn(item, found));
  return [...found];
}

/** Replaces each named reference by its value. A name with no value must be refused before this runs. */
function resolve(value: JsonValue, values: References["values"]): JsonValue {
  if (typeof value === "string" && value.startsWith("ref:")) return values[referenceName(value)];
  if (Array.isArray(value)) return value.map((item) => resolve(item, values));
  if (isObject(value)) return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, resolve(item, values)]));
  return value;
}

/** In the recovery region the same code runs with the recovery region and the three recovery names (FR-017, D-20). */
function forRecovery(unit: JsonObject): JsonObject {
  const recoveryNames = unit.recoveryResourceNames as JsonObject;
  const resourceNames = { ...(unit.resourceNames as JsonObject) };
  for (const key of RECOVERY_NAME_KEYS) resourceNames[key] = recoveryNames[key];
  // A region set for one resource would keep it in the failed region, so recovery moves every resource together.
  const { resourceRegions: _dropped, ...rest } = unit;
  return { ...rest, primaryRegion: unit.recoveryRegion, resourceNames };
}

export function targetUnit(profile: JsonObject, target: string): JsonObject | undefined {
  if (target === MOCK_HUB_TARGET) return isObject(profile.mockHub) ? profile.mockHub : undefined;
  return (profile.environments as JsonObject[]).find((environment) => environment.name === target);
}

/** The names of the component identities of the environments the hub serves (G-07 grants one per identity). */
export function servedComponentIdentities(profile: JsonObject): string[] {
  const served = ((profile.mockHub as JsonObject).servedEnvironments as string[]) ?? [];
  return served.flatMap((name) => {
    const names = targetUnit(profile, name)?.resourceNames as JsonObject | undefined;
    return COMPONENT_IDENTITY_KEYS.map((key) => names?.[key] as string).filter(Boolean);
  });
}

function pick(from: { [key: string]: JsonValue | undefined } | undefined, keys: string[]): JsonObject {
  return Object.fromEntries(keys.filter((key) => from?.[key] !== undefined).map((key) => [key, from![key] as JsonValue]));
}

function hubParameters(input: BuildInput, unit: JsonObject): { parameters: JsonObject; pending: string[] } {
  const pending: string[] = [];
  const served = unit.servedEnvironments as string[];
  const identities = servedComponentIdentities(input.profile);
  const principals = input.references.componentPrincipals ?? {};
  for (const identity of identities.filter((name) => principals[name] === undefined)) pending.push(`GRANT PENDING: ${identity}`);
  const connections = input.references.mockHubConnections ?? {};
  for (const name of served.filter((environment) => connections[environment] === undefined)) pending.push(`APPROVAL PENDING: ${name}`);
  return {
    parameters: {
      mockHub: unit,
      componentPrincipals: pick(principals, identities),
      mockHubConnections: pick(connections as { [key: string]: JsonValue }, served),
    },
    pending,
  };
}

function environmentParameters(input: BuildInput, unit: JsonObject): { parameters: JsonObject; pending: string[] } {
  const imported = input.references.importedCertificates ?? [];
  const entryPointEnabled = !input.recovery && imported.includes(input.target);
  // The recovery key vault is empty, so the certificate is imported again before the entry point can come back (PD-10).
  const pending = entryPointEnabled ? [] : [`CERTIFICATE PENDING: ${input.target}`];
  const parameters: JsonObject = { environment: unit, entryPointEnabled };
  if (input.profile.kind === "ust-internal" && input.references.mockHubLink) parameters.mockHubLink = input.references.mockHubLink;
  return { parameters, pending };
}

/** Builds the named parameters of data model section 4 for one target. */
export function buildParameters(input: BuildInput): BuiltParameters {
  const { profile, references, target } = input;
  const unit = targetUnit(profile, target) as JsonObject;
  const resolved = resolve(unit, references.values) as JsonObject;
  const described = input.recovery ? forRecovery(resolved) : resolved;
  const tags = unit.tags as JsonObject;
  const specific = target === MOCK_HUB_TARGET ? hubParameters(input, described) : environmentParameters(input, described);

  const parameters: JsonObject = {
    ...specific.parameters,
    profileKind: profile.kind as string,
    tenantId: references.values[referenceName(profile.tenant as string)],
    subscriptionId: references.values[referenceName(unit.subscription as string)],
    tags: {
      owner: tags.owner,
      environment: tags.environment,
      "cost-centre": tags.costCentre,
      feature: "F-011",
      "core-or-client": profile.kind === "ust-internal" ? "core" : "client",
    },
    recovery: input.recovery,
    // A deploying identity is a service principal, never a person (D-12).
    deployingIdentityKind: "ServicePrincipal",
    artefacts: input.artefacts,
  };
  return { parameters, pending: specific.pending };
}
