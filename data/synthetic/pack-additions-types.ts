// Types for the F-008 pack additions (FR-033 to FR-037). Field names follow contracts/pack-additions.schema.json.
import type { AuditOperation, Sensitivity } from "./types";

export type { AuditOperation };

export type StaffPersona = "support_admin" | "approver" | "compliance_reviewer" | "hub_administrator" | "engager";

export interface StaffAccount {
  personId: string;
  directoryId: string;
  persona: StaffPersona;
  /** A role label such as "Support administrator 1"; never a personal name (P-F008-01). */
  roleLabel: string;
  scope: string;
  simulatedMarking: true;
}

/**
 * One Microsoft 365 audit event, as the pack-additions file lists it (content type 25). The pack holds the same event
 * as a pack item (`PackItem` with `audit`); this is the flat view of it that the schema describes.
 */
export interface AuditEventItem {
  itemId: string;
  kind: "audit-event";
  operation: AuditOperation;
  actorPersonId: string;
  objectItemId: string;
  scope: string;
  sensitivity: Sensitivity;
  responsiblePersonId: string;
  permittedViewers: string[];
  /** Whole minutes from T (SYN-TIM-01). */
  dateOffset: number;
  accessPlant: boolean;
  realInterfaceForm: Record<string, unknown>;
  mockSeedForm: Record<string, unknown>;
  simulatedMarking: true;
  dataClass: "security";
}

/** The sensitivity label of one document, as the pack-additions schema lists it (it has no seed forms). */
export interface DocumentLabelItem {
  itemId: string;
  kind: "document-labels";
  objectItemId: string;
  driveId: string;
  itemIdInDrive: string;
  sensitivity: Sensitivity;
  scope: string;
  responsiblePersonId: string;
  permittedViewers: string[];
  accessPlant: boolean;
  simulatedMarking: true;
  dataClass: "general";
}

export type SecurityEventType =
  | "signin" | "record.read" | "record.change" | "record.export" | "access.denied"
  | "permission.change" | "admin.action" | "privilege.elevated" | "ai.query" | "flow.failed";

export type AlertRuleName =
  | "mass_export" | "repeated_denials" | "privilege_elevation"
  | "admin_restricted_read" | "ai_permission_test_failure" | "flow_failure";

/** The SIM 5.2 event format (contracts/security-monitoring-mock.openapi.yaml, SecurityEvent). */
export interface SecurityEventForInput {
  time: string;
  source: "srih-hub";
  type: SecurityEventType;
  user: string;
  scope: string;
  sensitivity: Sensitivity;
  record: { table: string; id: string };
  result: "allowed" | "denied" | "failed";
  detail: string;
}

export interface SecurityEventInput {
  inputId: string;
  userStory: string;
  settings?: { exportAlertThresholdRows: number };
  events: SecurityEventForInput[];
  expectedAlerts: AlertRuleName[];
}

export type PamFault = "none" | "approval_never_arrives" | "removal_fails" | "approval_check_off";
export type SiemFault = "none" | "down" | "slow" | "throttled" | "bad_data" | "duplicate";
export type RequestOutcome = "refused_at_submission" | "awaiting_approval" | "approved" | "refused" | "approval_refused_by_hub" | "lapsed";
export type RefusalCode =
  | "role_not_on_list" | "over_maximum" | "tool_unavailable" | "approver_in_support_group"
  | "approver_not_in_approver_group" | "approver_is_requester" | "approval_after_lapse";
export type ElevationStepName =
  | "requested" | "tool_accepted" | "refused_at_submission" | "approved" | "refused" | "approval_refused_by_hub"
  | "lapsed" | "started" | "ended" | "ended_early" | "removal_failed";

export interface ElevationScenarioInput {
  inputId: string;
  userStory: string;
  requesterPersonId: string;
  request: { role: string; reason: string; minutes: number };
  approverPersonId?: string;
  approvalOffsetMinutes?: number;
  endEarlyOffsetMinutes?: number;
  /**
   * F-034 (CR-08, data-model 5.1a): when the request was submitted, in minutes from 00:00 UTC on the run week's Monday.
   * Always -2880 or earlier, so the request is in the past on any start day and an access report period can name it.
   */
  submittedOffsetMinutes: number;
  pamFault: PamFault;
  siemFault: SiemFault;
  expectedOutcome: RequestOutcome;
  expectedRefusalCode?: RefusalCode;
  expectedSteps: ElevationStepName[];
  expectedActiveWindowMinutes?: [number, number];
  expectedRefusedAttemptEvents?: number;
}

/** Members of the two groups, set on the privileged access mock before a scenario runs (`PUT /pam/groups`). */
export interface GroupSetup {
  approverGroupId: string;
  approverMembers: string[];
  supportGroupId: string;
  supportMembers: string[];
}

export interface FaultFixture {
  fixtureId: string;
  mock: "sys-010" | "sys-011" | "sys-012" | "sys-020";
  kind: "duplicate" | "malformed";
  payload: unknown;
}

export interface ConnectorExpectation {
  test: string;
  expected: string;
}

/** The F-008 part of the answer key; never loaded into the hub (SYN-KEY-04). */
export interface ConnectorAnswerKeyEntry {
  itemId: string;
  seededBackends: Array<"SYS-010">;
  expectedConnectorResults: ConnectorExpectation[];
}

/** Everything F-008 adds to the pack, in the shape of contracts/pack-additions.schema.json. */
export interface PackAdditions {
  packId: string;
  packVersion: string;
  staffAccounts: StaffAccount[];
  auditEventItems: AuditEventItem[];
  documentLabelItems: DocumentLabelItem[];
  securityEventInputs: SecurityEventInput[];
  elevationScenarioInputs: ElevationScenarioInput[];
  faultFixtures: FaultFixture[];
  answerKeyEntries: ConnectorAnswerKeyEntry[];
}
