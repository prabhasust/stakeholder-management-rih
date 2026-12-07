// The loader of the seeded hub users (T031; FR-019, data-model sections 6 and 11). It holds no user: it reads the
// generated file the pack generator derives from the identity seed (data/synthetic/generated/seeded-hub-users.json)
// and the alias table (seeded-user-aliases.json). The files are read on first use, so a first generation, which writes
// them, can import this module before they exist.
import { existsSync, readFileSync } from "node:fs";
import { hubWideClearanceOfFacts, SEEDED_USER_ALIAS_PROFILES } from "./seeded-user-aliases";
import type { Sensitivity } from "./types";

export type RecordScope = "network" | "retail-facing";

/**
 * One of the six alias users F-005 and F-007 name (SEED-USER-001 to -006), in the shape F-007's documents answer key
 * and tests read: one clearance level for every scope the user holds.
 */
export interface SeededUserAlias {
  /** The alias id; the documents and records mocks resolve it to its seeded hub user. */
  personaId: string;
  scopes: RecordScope[];
  clearance: Sensitivity;
  hasOpinionColumnProfile: boolean;
}

/**
 * The six alias users, kept for F-007's documents answer key and tests (pr feedback 1 item B: F-006 adapts, F-007's
 * tests stay unchanged). Built from the alias profiles, not from the generated files, so it is ready at import time.
 * A single level is exact here: every alias profile holds the same level in each of its scopes, and its hub-wide
 * clearance is that level (`general` for the alias with no scope); the module refuses to load if that stops being true.
 */
export const SEEDED_USERS: readonly SeededUserAlias[] = SEEDED_USER_ALIAS_PROFILES.map((profile) => {
  const differentLevel = profile.scopes.some((scope) => profile.clearance[scope] !== profile.hubWideClearance);
  if (differentLevel) throw new Error(`${profile.aliasId} holds different levels per scope; SEEDED_USERS cannot state it as one level.`);
  return {
    personaId: profile.aliasId,
    scopes: [...profile.scopes],
    clearance: profile.hubWideClearance,
    hasOpinionColumnProfile: profile.holdsColumnProfile,
  };
});

/** One seeded hub user as the file holds it (contracts/access-answer-key.schema.json `SeededHubUser`). */
export interface SeededHubUserEntry {
  hubUserId: string;
  /** The SIM 6.2 persona key, or the storyline role key of an account outside SIM 6.2. */
  personaKey: string;
  groupIds: string[];
  roles: string[];
  scopes: RecordScope[];
  clearance: Partial<Record<RecordScope, Sensitivity>>;
  holdsColumnProfile: boolean;
  outsideSim62: boolean;
  simulated: true;
  /** Engagers only (F-017, DEC-F017-13): whether the user has opted in to calendar capture. Seed and answer key only. */
  calendarOptIn?: boolean;
}

const USERS_PATH = "data/synthetic/generated/seeded-hub-users.json";
const ALIASES_PATH = "data/synthetic/generated/seeded-user-aliases.json";

/** A loaded seeded hub user: the file's entry plus its hub-wide clearance, which the file does not hold (G4 note 1). */
export interface SeededUser {
  hubUserId: string;
  personaKey: string;
  groupIds: string[];
  roles: string[];
  scopes: RecordScope[];
  /** Per team scope the user holds. */
  clearance: Partial<Record<RecordScope, Sensitivity>>;
  hubWideClearance: Sensitivity;
  holdsColumnProfile: boolean;
  outsideSim62: boolean;
}

let loadedUsers: readonly SeededUser[] | undefined;
let loadedAliases: ReadonlyMap<string, string> | undefined;

function readJson<T>(path: string): T {
  if (!existsSync(path)) throw new Error(`${path} is missing. Run npm run generate first.`);
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

/** The seeded hub users of the generated pack, in the identity seed's account order. */
export function seededUsers(): readonly SeededUser[] {
  loadedUsers ??= readJson<{ seededHubUsers: SeededHubUserEntry[] }>(USERS_PATH).seededHubUsers.map((entry) => ({
    hubUserId: entry.hubUserId,
    personaKey: entry.personaKey,
    groupIds: [...entry.groupIds],
    roles: [...entry.roles],
    scopes: [...entry.scopes],
    clearance: { ...entry.clearance },
    hubWideClearance: hubWideClearanceOfFacts(entry),
    holdsColumnProfile: entry.holdsColumnProfile,
    outsideSim62: entry.outsideSim62,
  }));
  return loadedUsers;
}

/** The alias table: alias id (SEED-USER-00n) to hub user id. */
function aliases(): ReadonlyMap<string, string> {
  loadedAliases ??= new Map(readJson<Array<{ aliasId: string; hubUserId: string }>>(ALIASES_PATH).map((row) => [row.aliasId, row.hubUserId]));
  return loadedAliases;
}

/** The six alias ids (SEED-USER-001 to SEED-USER-006), in the table's order. */
export function seededUserAliasIds(): string[] {
  return [...aliases().keys()];
}

/** The hub user id of a seeded user or of an alias; undefined for any other id. */
export function resolveSeededUserId(id: string): string | undefined {
  if (seededUsers().some((user) => user.hubUserId === id)) return id;
  return aliases().get(id);
}

/** The seeded user an id (hub user id or alias) names, or undefined. */
export function seededUserOf(id: string): SeededUser | undefined {
  const hubUserId = resolveSeededUserId(id);
  return hubUserId === undefined ? undefined : seededUsers().find((user) => user.hubUserId === hubUserId);
}

const LEVELS: readonly Sensitivity[] = ["general", "sensitive", "restricted"];
const isAtLeast = (level: Sensitivity | undefined, required: Sensitivity) => level !== undefined && LEVELS.indexOf(level) >= LEVELS.indexOf(required);

/**
 * Whether a user is cleared to a record's scope and level (data-model section 6, RS-09): the clearance held for the
 * record's scope, the hub-wide clearance for `hub-wide`, and both scopes for `network-and-retail-facing`. This is the
 * scope and clearance step only; the role step is the answer key's (access-answer-key.ts).
 */
export function isClearedForRecord(user: Pick<SeededUser, "clearance" | "hubWideClearance">, scope: string, sensitivity: Sensitivity): boolean {
  if (scope === "hub-wide") return isAtLeast(user.hubWideClearance, sensitivity);
  if (scope === "network-and-retail-facing") return isAtLeast(user.clearance.network, sensitivity) && isAtLeast(user.clearance["retail-facing"], sensitivity);
  if (scope === "network" || scope === "retail-facing") return isAtLeast(user.clearance[scope], sensitivity);
  return false;
}

/** The seeded users cleared for a record of this scope and sensitivity (scope and clearance step only). */
export function seededUsersWhoMaySee(scope: string, sensitivity: Sensitivity): SeededUser[] {
  return seededUsers().filter((user) => isClearedForRecord(user, scope, sensitivity));
}
