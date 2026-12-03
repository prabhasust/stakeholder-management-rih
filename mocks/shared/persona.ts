// Fixed mock persona and credential behavior for FR-010 and FR-011.
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { SEEDED_USERS } from "../../data/synthetic/seeded-users";

export interface MockPersona {
  personaId: string;
  scope: string[];
  sensitivity: "synthetic";
  displayName: "SIMULATED DATA";
}

export interface MockCredential {
  credential: string;
  personaId: string;
  runId: string;
  expiresAt: number;
  scope: string[];
  sensitivity: "synthetic";
}

const FIXED_PERSONAS: readonly MockPersona[] = [
  {
    personaId: "MOCK-READONLY-PERSONA",
    scope: ["stakeholder:read"],
    sensitivity: "synthetic",
    displayName: "SIMULATED DATA",
  },
  {
    personaId: "MOCK-TEST-PERSONA",
    scope: ["stakeholder:read", "interaction:read"],
    sensitivity: "synthetic",
    displayName: "SIMULATED DATA",
  },
  // F-012: the identity the background service uses against the flows mock (CON-09, SYS-007).
  // Added here so later features find it; the flows mock reads its scope from this entry.
  {
    personaId: "MOCK-BACKGROUND-SERVICE-PERSONA",
    scope: ["flows:run", "flows:read"],
    sensitivity: "synthetic",
    displayName: "SIMULATED DATA",
  },
];

/** A synthetic hub user the records mock judges access for (data-model §6). Test configuration, not a product decision (F-006). */
export interface SeededHubUser {
  personaId: string;
  scopes: Array<"network" | "retail-facing">;
  clearance: "general" | "sensitive" | "restricted";
  hasOpinionColumnProfile: boolean;
  displayName: "SIMULATED DATA";
}

// The users come from the pack side (data/synthetic/seeded-users.ts), so the seed's
// permittedViewers and the mock's persona list cannot drift apart.
const SEEDED_HUB_USERS: readonly SeededHubUser[] = SEEDED_USERS.map((user) => ({
  personaId: user.personaId,
  scopes: [...user.scopes],
  clearance: user.clearance,
  hasOpinionColumnProfile: user.hasOpinionColumnProfile,
  displayName: "SIMULATED DATA" as const,
}));

/** Returns copies of the seeded hub users. */
export function listSeededUsers(): SeededHubUser[] {
  return SEEDED_HUB_USERS.map((user) => ({ ...user, scopes: [...user.scopes] }));
}

/** Returns one seeded hub user, or nothing for an unknown persona id. */
export function findSeededUser(personaId: string): SeededHubUser | undefined {
  return listSeededUsers().find((user) => user.personaId === personaId);
}

const SIMULATION_CAST_PATH = "data/synthetic/generated/simulation/simulation-cast.json";

interface SimulationCastPersonas {
  people: Array<{ personaId: string; scope: string }>;
  probe: { serviceIdentity: { personaId: string; scope: string } };
}

let simulationPersonas: readonly MockPersona[] | undefined;

/** Personas of the simulation cast: each invented person and the retail-side probe identity (FR-009, FR-023). */
function loadSimulationPersonas(): readonly MockPersona[] {
  if (simulationPersonas) return simulationPersonas;
  if (!existsSync(SIMULATION_CAST_PATH)) return [];
  const cast = JSON.parse(readFileSync(SIMULATION_CAST_PATH, "utf8")) as SimulationCastPersonas;
  const entries = [...cast.people, cast.probe.serviceIdentity];
  simulationPersonas = entries.map((entry) => ({
    personaId: entry.personaId,
    scope: [entry.scope],
    sensitivity: "synthetic" as const,
    displayName: "SIMULATED DATA" as const,
  }));
  return simulationPersonas;
}

/** Returns a fixed persona from the approved synthetic set, or from the simulation cast. */
export function findFixedPersona(personaId: string): MockPersona | undefined {
  return FIXED_PERSONAS.find((persona) => persona.personaId === personaId)
    ?? loadSimulationPersonas().find((persona) => persona.personaId === personaId);
}

/** Issues an opaque credential that only works for one run and mock service. */
export function issueMockCredential(personaId: string, runId: string, nowMilliseconds = Date.now()): MockCredential {
  const fixedPersona = findFixedPersona(personaId);
  const seededUser = findSeededUser(personaId);
  if (!fixedPersona && !seededUser) throw new Error("Unknown synthetic persona");
  return {
    credential: `MOCK-TOKEN-${randomUUID()}`,
    personaId,
    runId,
    expiresAt: nowMilliseconds + 60 * 60 * 1000,
    scope: fixedPersona ? [...fixedPersona.scope] : [...seededUser!.scopes],
    sensitivity: "synthetic",
  };
}

/** Refuses any credential that is not run-bound and mock-prefixed. */
export function isMockCredentialAccepted(
  credential: string | undefined,
  personaId: string,
  runId: string,
  issuedCredential?: MockCredential,
  nowMilliseconds = Date.now(),
): boolean {
  if (!credential?.startsWith("MOCK-TOKEN-")) return false;
  if (!issuedCredential) return false;
  return issuedCredential.credential === credential
    && issuedCredential.personaId === personaId
    && issuedCredential.runId === runId
    && issuedCredential.expiresAt >= nowMilliseconds;
}

export interface SyntheticMockRecord {
  scope?: string[];
  sensitivity?: "synthetic";
  [key: string]: unknown;
}

export interface ItemWithViewers {
  permittedViewers?: readonly string[];
  [key: string]: unknown;
}

/**
 * Access copy for the audit mock (SIM-MCK-16): an item goes only to a persona it names.
 * An item that names nobody goes to nobody, so a missing list fails closed.
 */
export function filterByPermittedViewers<T extends ItemWithViewers>(items: readonly T[], personaId: string): T[] {
  return items.filter((item) => item.permittedViewers?.includes(personaId) === true);
}

/** Filters records by the synthetic persona scope and sensitivity carried in the credential. */
export function filterMockRecords<T extends SyntheticMockRecord>(
  records: readonly T[],
  credential: MockCredential,
): T[] {
  return records.filter((record) => {
    if (record.sensitivity !== undefined && record.sensitivity !== credential.sensitivity) return false;
    if (!record.scope) return false;
    return record.scope.every((scope) => credential.scope.includes(scope));
  });
}
