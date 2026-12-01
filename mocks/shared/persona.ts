// Fixed mock persona and credential behavior for FR-010 and FR-011.
import { randomUUID } from "node:crypto";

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
];

/** Returns a fixed persona from the approved synthetic set. */
export function findFixedPersona(personaId: string): MockPersona | undefined {
  return FIXED_PERSONAS.find((persona) => persona.personaId === personaId);
}

/** Issues an opaque credential that only works for one run and mock service. */
export function issueMockCredential(personaId: string, runId: string, nowMilliseconds = Date.now()): MockCredential {
  const persona = findFixedPersona(personaId);
  if (!persona) throw new Error("Unknown synthetic persona");
  return {
    credential: `MOCK-TOKEN-${randomUUID()}`,
    personaId,
    runId,
    expiresAt: nowMilliseconds + 60 * 60 * 1000,
    scope: [...persona.scope],
    sensitivity: persona.sensitivity,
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
