// Seed access metadata for FR-008 and SYN-SEED-02.
import { isClearedForRecord, seededUsersWhoMaySee, type SeededUser } from "./seeded-users";
import type { Sensitivity } from "./types";

export interface MockSeedItem {
  itemId: string;
  /** Present on flow-run items (content type 26) and the SYS-010 items (content types 25 and 27) only. */
  kind?: "flow-run" | "audit-event" | "document-labels" | "document" | "hub-event-message" | "dynamics-account" | "dynamics-contact" | "power-app-call" | "portal-submission";
  /** Documents seed (SYS-004, F-007) items only: where the file sits, its parent record, its type, label and plant (data-model §6). */
  parentRecordId?: string;
  parentTable?: string;
  driveId?: string;
  folderPath?: string;
  graphItemId?: string;
  fileName?: string;
  documentType?: string;
  sensitivityLabelId?: string;
  /** `hiddenFromUserId`: mail and calendar access plants only (F-017), the seeded user who must not see it. */
  plant?: { kind: "access-plant" | "canary" | "injection-trap"; id: string; hiddenFromUserId?: string };
  /** SYS-010 items only: the pack document the event or label is about, and, for an audit event, what happened. */
  objectItemId?: string;
  operation?: string;
  actorPersonId?: string;
  scope: string;
  sensitivity: Sensitivity;
  responsiblePersonId: string;
  permittedViewers: string[];
  /** F-039 seeds only: who the mock lets read the record, where `permittedViewers` holds the pack item's two personas. */
  seedViewers?: string[];
  /** F-033 notes and workbooks seeds only: whose notebook or drive holds the item, and the Graph role per viewer. */
  ownerUserId?: string;
  notebookRole?: Record<string, "Owner" | "Contributor" | "Reader">;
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
  /** The reports seed (SYS-008) only (F-027, CR-F027-08 A): the report the mock describes and the row rules it applies. */
  report?: { groupId: string; reportId: string; datasetId: string; name: string; lastRefreshOffsetMinutes: number; lastRefreshStatus: "Completed" };
  rowRules?: Array<{ ruleId: string; teamScope: string; clearance: string; givesSensitivities: string[] }>;
}

/** Creates access metadata for one seed item. */
export function createSeedAccessMetadata(
  scope: string,
  sensitivity: Sensitivity,
  responsiblePersonId = "MOCK-READONLY-PERSONA",
): { scope: string; sensitivity: Sensitivity; responsiblePersonId: string; permittedViewers: string[] } {
  return { scope, sensitivity, responsiblePersonId, permittedViewers: [responsiblePersonId] };
}

/**
 * RS-09: a user sees a record only when cleared to its sensitivity for the record's scope (the hub-wide clearance for
 * `hub-wide`, both scopes for a link spanning both; F-006 T031 (a), data-model section 6).
 */
export function userMaySee(
  user: Pick<SeededUser, "clearance" | "hubWideClearance"> & Partial<Pick<SeededUser, "roles">>,
  scope: string,
  sensitivity: Sensitivity,
  entitySet?: string,
): boolean {
  // F-006 (T046): with a table named, a business row also needs a role that views business records (data-model
  // section 3, decision D5), and a configuration row needs any role (FR-006). Written here with this file's own
  // lists, apart from the mock's and the answer key's.
  const roles = user.roles ?? [];
  if (entitySet !== undefined && BUSINESS_ENTITY_SETS.has(entitySet) && !roles.some((role) => ROLES_THAT_VIEW_BUSINESS.has(role))) return false;
  if (entitySet !== undefined && CONFIGURATION_ENTITY_SETS.has(entitySet) && roles.length === 0) return false;
  return isClearedForRecord(user, scope, sensitivity);
}

const BUSINESS_ENTITY_SETS: ReadonlySet<string> = new Set([
  "accounts", "contacts", "srih_interactions", "srih_links", "srih_issues", "srih_positions", "srih_positionversions",
  "srih_commitments", "srih_risks", "srih_documents", "srih_assessments",
]);
const CONFIGURATION_ENTITY_SETS: ReadonlySet<string> = new Set(["srih_roles", "srih_settings", "srih_stakeholdergroups"]);
export const ROLES_THAT_VIEW_BUSINESS: ReadonlySet<string> = new Set(["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive"]);

/** The hub user ids of every seeded user who may see a record with this scope and sensitivity. */
export function computePermittedViewers(scope: string, sensitivity: Sensitivity): string[] {
  return seededUsersWhoMaySee(scope, sensitivity).map((user) => user.hubUserId);
}
