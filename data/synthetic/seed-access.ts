// Seed access metadata for FR-008 and SYN-SEED-02.
import type { Sensitivity } from "./types";

export interface MockSeedItem {
  itemId: string;
  /** Present on flow-run items (content type 26) and the SYS-010 items (content types 25 and 27) only. */
  kind?: "flow-run" | "audit-event" | "document-labels";
  /** SYS-010 items only: the pack document the event or label is about, and, for an audit event, what happened. */
  objectItemId?: string;
  operation?: string;
  actorPersonId?: string;
  scope: string;
  sensitivity: Sensitivity;
  responsiblePersonId: string;
  permittedViewers: string[];
  /** Absent on flow-run items, which carry start and end offsets instead. */
  dateOffset?: number;
  startOffsetMinutes?: number;
  endOffsetMinutes?: number;
  accessPlant?: boolean;
  /** Directory items (content type 24) only; the identity seed schema names them. */
  itemKind?: "user" | "group" | "membership" | "access_plant" | "fault_fixture";
  tenantKey?: "evo-sim" | "gov-sim";
  accountKind?: string;
  personaKey?: string | null;
  storylineRole?: string | null;
  joinedOffsetDays?: number | null;
  leftOffsetDays?: number | null;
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
  /** The identity seed (SYS-001) only; contracts/identity-seed.schema.json names them. */
  generationId?: string;
  tenants?: Array<{ tenantKey: "evo-sim" | "gov-sim"; tenantId: string; mailDomain: string }>;
  nameScreening?: { status: "not_screened"; listKind: null; checkedOn: null };
}

/** Creates access metadata for one seed item. */
export function createSeedAccessMetadata(
  scope: string,
  sensitivity: Sensitivity,
  responsiblePersonId = "MOCK-READONLY-PERSONA",
): { scope: string; sensitivity: Sensitivity; responsiblePersonId: string; permittedViewers: string[] } {
  return { scope, sensitivity, responsiblePersonId, permittedViewers: [responsiblePersonId] };
}
