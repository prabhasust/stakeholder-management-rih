// Identity seed reader (FR-024, FR-026, SIM-MCK-16). Reads the seed file and checks it against
// contracts/identity-seed.schema.json. A seed that fails is refused with a plain message and the mock does not report ready.
// Two more checks apply (FR-028, FR-033): the seed is at the pack's version, and a seed in the seeds folder has an
// approved review record. A seed outside that folder, such as a test's own file, needs no review but is still at the version.
import { readFileSync } from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { DEFAULT_SEEDS_FOLDER, assertSeedPackVersion } from "../shared/seed-loader";
import { DEFAULT_GENERATION_LOG, SeedReviewRefused, assertSeedReviewed } from "../shared/seed-review-check";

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
  /** F-014 CR-F014-02: the work phones (none until a fictional range is recorded, F-003 D-001) and the unit. */
  businessPhones?: string[];
  department?: string;
  /** Days from T, as the seed holds them; the run state turns them into dates at start (FR-027). */
  joinedOffsetDays: number | null;
  leftOffsetDays: number | null;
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

/** Where the review check looks. Tests give a temporary folder and log; everything else uses the repository's. */
export interface SeedChecks {
  seedsFolder?: string;
  logPath?: string;
}

const isInside = (folder: string, path: string): boolean => {
  const inside = relative(resolve(folder), resolve(path));
  return inside !== "" && !inside.startsWith("..") && !isAbsolute(inside);
};

/** Reads the seed file and returns the users, groups and memberships in the shape the mock uses. */
export function readIdentitySeed(path: string, checks: SeedChecks = {}): IdentitySeed {
  let parsed: any; // eslint-disable-line @typescript-eslint/no-explicit-any -- checked against the schema before use
  try {
    parsed = JSON.parse(readFileSync(path, "utf8"));
  } catch {
    throw new IdentitySeedError(`The identity seed file could not be read as JSON: ${path}`);
  }
  if (!compiledSchema()(parsed)) throw new IdentitySeedError(describeProblem(path));
  try {
    assertSeedPackVersion("sys-001", parsed.packVersion);
    if (isInside(checks.seedsFolder ?? DEFAULT_SEEDS_FOLDER, path)) assertSeedReviewed(path, parsed.generationId, checks.logPath ?? DEFAULT_GENERATION_LOG);
  } catch (error) {
    // Both refusals are plain sentences; either way the identity seed is not used.
    throw new IdentitySeedError(error instanceof SeedReviewRefused || error instanceof Error ? error.message : "The identity seed was refused.");
  }

  const users: SeedUser[] = [];
  const groups: SeedGroup[] = [];
  const memberships: SeedMembership[] = [];
  for (const record of parsed.records) {
    if (record.itemKind === "user") {
      users.push({
        ...record.mockSeedForm,
        tenantKey: record.tenantKey, accountKind: record.accountKind,
        joinedOffsetDays: record.joinedOffsetDays, leftOffsetDays: record.leftOffsetDays,
      });
    } else if (record.itemKind === "group") {
      groups.push({ ...record.mockSeedForm });
    } else if (record.itemKind === "membership") {
      memberships.push({ ...record.mockSeedForm });
    }
    // The access plant and the fault fixtures are not directory data; the mock makes its own faults.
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
