// The six synthetic hub users the records seed and the records mock agree on (data-model §6, SYN §6.2).
// Test configuration, not a decision on who gets clearance in the product (that is F-006).
import type { Sensitivity } from "./types";

export type RecordScope = "network" | "retail-facing";

export interface SeededUser {
  /** The id the seed uses in permittedViewers and responsiblePersonId. */
  personaId: string;
  /** The identifier of the matching hub user row (`systemuser`) in the seed. */
  hubUserId: string;
  scopes: RecordScope[];
  clearance: Sensitivity;
  hasOpinionColumnProfile: boolean;
}

function hubUserId(number: number): string {
  return `00000000-0000-4000-8000-${String(number).padStart(12, "0")}`;
}

export const SEEDED_USERS: readonly SeededUser[] = [
  // network, cleared to sensitive
  { personaId: "SEED-USER-001", hubUserId: hubUserId(1), scopes: ["network"], clearance: "sensitive", hasOpinionColumnProfile: true },
  // network, cleared to restricted
  { personaId: "SEED-USER-002", hubUserId: hubUserId(2), scopes: ["network"], clearance: "restricted", hasOpinionColumnProfile: true },
  // retail-facing probe, cleared to sensitive
  { personaId: "SEED-USER-003", hubUserId: hubUserId(3), scopes: ["retail-facing"], clearance: "sensitive", hasOpinionColumnProfile: true },
  // executive: both scopes, cleared to restricted
  { personaId: "SEED-USER-004", hubUserId: hubUserId(4), scopes: ["network", "retail-facing"], clearance: "restricted", hasOpinionColumnProfile: true },
  // network, cleared to sensitive, without the opinion column profile
  { personaId: "SEED-USER-005", hubUserId: hubUserId(5), scopes: ["network"], clearance: "sensitive", hasOpinionColumnProfile: false },
  // UST support administrator with no scope
  { personaId: "SEED-USER-006", hubUserId: hubUserId(6), scopes: [], clearance: "general", hasOpinionColumnProfile: true },
];
