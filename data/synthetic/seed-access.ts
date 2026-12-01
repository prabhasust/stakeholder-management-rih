// Seed access metadata for FR-008 and SYN-SEED-02.
import { SEEDED_USERS, type SeededUser } from "./seeded-users";
import type { Sensitivity } from "./types";

export interface MockSeedItem {
  itemId: string;
  /** Present on flow-run items (content type 26) only. */
  kind?: "flow-run";
  scope: string;
  sensitivity: Sensitivity;
  responsiblePersonId: string;
  permittedViewers: string[];
  /** Absent on flow-run items, which carry start and end offsets instead. */
  dateOffset?: number;
  startOffsetMinutes?: number;
  endOffsetMinutes?: number;
  accessPlant?: boolean;
  realInterfaceForm: Record<string, unknown>;
  mockSeedForm: Record<string, unknown>;
  sentiment?: string | null;
  rebasingRuleId: string;
  simulatedMarking: true;
  dataClass?: "public" | "general" | "general-personal" | "opinion" | "sensitive" | "restricted" | "security";
}

export interface MockSeed {
  seedName: string;
  marker?: "SIMULATED DATA";
  packId: string;
  packVersion: string;
  targetSysId: string;
  targetConId: string;
  records: MockSeedItem[];
  questionSet?: unknown[];
  /** The flows seed (SYS-007) only: the flows the mock knows. Its fault fixtures sit in records like every seed's. */
  flows?: Array<{ flowName: string; manualTriggerName: string; recurrenceTriggerName: string }>;
}

/** Creates access metadata for one seed item. */
export function createSeedAccessMetadata(
  scope: string,
  sensitivity: Sensitivity,
  responsiblePersonId = "MOCK-READONLY-PERSONA",
): { scope: string; sensitivity: Sensitivity; responsiblePersonId: string; permittedViewers: string[] } {
  return { scope, sensitivity, responsiblePersonId, permittedViewers: [responsiblePersonId] };
}

const SENSITIVITY_RANK: Record<Sensitivity, number> = { general: 0, sensitive: 1, restricted: 2 };

/** RS-09: a user sees a record only with its scope (both for a link spanning both) and clearance to its sensitivity. */
export function userMaySee(user: SeededUser, scope: string, sensitivity: Sensitivity): boolean {
  const holdsScope = scope === "hub-wide"
    ? true
    : scope === "network-and-retail-facing"
      ? user.scopes.includes("network") && user.scopes.includes("retail-facing")
      : user.scopes.some((held) => held === scope);
  return holdsScope && SENSITIVITY_RANK[user.clearance] >= SENSITIVITY_RANK[sensitivity];
}

/** Every seeded user who may see a record with this scope and sensitivity. */
export function computePermittedViewers(scope: string, sensitivity: Sensitivity): string[] {
  return SEEDED_USERS.filter((user) => userMaySee(user, scope, sensitivity)).map((user) => user.personaId);
}
