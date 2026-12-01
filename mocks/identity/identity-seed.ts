// Identity seed reader (FR-024, FR-026, SIM-MCK-16). Reads the seed file and checks it against
// contracts/identity-seed.schema.json. A seed that fails is refused with a plain message and the mock does not report ready.
// The pack-version check is added by T119; the review-record check by T125.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

export type TenantKey = "evo-sim" | "gov-sim";
export type AccountKind = "hub_user_active" | "no_hub_group" | "disabled_leaver" | "gov_sim_mailbox";

export interface SeedUser {
  id: string;
  tenantKey: TenantKey;
  accountKind: AccountKind;
  displayName: string;
  givenName: string;
  surname: string;
  userPrincipalName: string;
  mail: string;
  jobTitle: string;
  accountEnabled: boolean;
}

export interface SeedGroup {
  id: string;
  displayName: string;
}

export interface SeedMembership {
  groupObjectId: string;
  memberObjectId: string;
}

export interface SeedTenant {
  tenantKey: TenantKey;
  tenantId: string;
  mailDomain: string;
}

export interface IdentitySeed {
  packVersion: string;
  generationId: string;
  tenants: SeedTenant[];
  nameScreeningStatus: "not_screened" | "test_list_only" | "real_list";
  users: SeedUser[];
  groups: SeedGroup[];
  memberships: SeedMembership[];
}

/** A refusal with a plain message; the seed's values are never in it. */
export class IdentitySeedError extends Error {}

// Found from this file's own folder so the mock starts from any working directory.
const SCHEMA_PATH = resolve(__dirname, "../../specs/004-sign-in-with-entra/contracts/identity-seed.schema.json");

// Strict for unknown keywords and formats. `strictTypes` and `strictRequired` are off for the same
// reason as in the profile loader: the approved schema puts `required` inside `if/then`.
const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false, allErrors: true });
addFormats(ajv);
let validateSeed: ReturnType<typeof ajv.compile> | undefined;

function compiledSchema() {
  if (!validateSeed) {
    try {
      validateSeed = ajv.compile(JSON.parse(readFileSync(SCHEMA_PATH, "utf8")) as object);
    } catch {
      throw new IdentitySeedError("The identity seed schema could not be read, so the seed cannot be checked.");
    }
  }
  return validateSeed;
}

/** Names the first problem by its place in the file, without quoting a value. */
function describeProblem(path: string): string {
  const problem = compiledSchema().errors?.[0];
  if (!problem) return `The identity seed ${path} is not valid.`;
  const place = problem.instancePath.split("/").filter(Boolean).join(".") || "(top level)";
  if (problem.keyword === "additionalProperties") {
    return `The identity seed ${path} has a field it does not allow at ${place}: ${String(problem.params.additionalProperty)}.`;
  }
  return `The identity seed ${path} is not valid at ${place}: it ${problem.message}.`;
}

/** Reads the seed file and returns the users, groups and memberships in the shape the mock uses. */
export function readIdentitySeed(path: string): IdentitySeed {
  let parsed: any; // eslint-disable-line @typescript-eslint/no-explicit-any -- checked against the schema before use
  try {
    parsed = JSON.parse(readFileSync(path, "utf8"));
  } catch {
    throw new IdentitySeedError(`The identity seed file could not be read as JSON: ${path}`);
  }
  if (!compiledSchema()(parsed)) throw new IdentitySeedError(describeProblem(path));

  const users: SeedUser[] = [];
  const groups: SeedGroup[] = [];
  const memberships: SeedMembership[] = [];
  for (const record of parsed.records) {
    if (record.itemKind === "user") {
      users.push({ ...record.mockSeedForm, tenantKey: record.tenantKey, accountKind: record.accountKind });
    } else if (record.itemKind === "group") {
      groups.push({ ...record.mockSeedForm });
    } else {
      memberships.push({ ...record.mockSeedForm });
    }
  }
  return {
    packVersion: parsed.packVersion,
    generationId: parsed.generationId,
    tenants: parsed.tenants,
    nameScreeningStatus: parsed.nameScreening.status,
    users,
    groups,
    memberships,
  };
}
