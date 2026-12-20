// Shared F-003 synthetic pack types for FR-022 and SYN-KEY-01.

export type Sensitivity = "general" | "sensitive" | "restricted";
export type PackOutcome = "approved" | "rejected" | "pending";

/** Marks a pack item as a hub-only record of the records seed (SYS-006): the table it belongs to. */
export interface HubRecordMeta {
  /** Canonical table name, for example `person` (packages/canonical-model). */
  table: string;
  /** The Web API entity set of the table, for example `contacts`. */
  entitySet: string;
}

export interface PackItem {
  itemId: string;
  kind: "email" | "document" | "transcript" | "meeting" | "interaction" | "commitment" | "risk" | "issue" | "export" | "flow-run" | "directory" | "audit-event" | "document-labels"
    // F-005 hub records. A hub-only interaction or commitment is not one of the pack's counted ones (SYN-CHK-08), so it has its own kind.
    | "organisation" | "person" | "link" | "position" | "position-version" | "assessment" | "role" | "setting" | "stakeholder-group"
    | "hub-interaction" | "hub-commitment"
    // F-006 (T032): a hub-only Document row, kept apart from the pack's documents, which the files mock holds (R4).
    | "hub-document"
    // F-014 (T014): the register's owner assignments and classification values.
    | "relationship-assignment" | "category"
    // F-016 (T012): the interaction topics.
    | "topic"
    // F-023 (T017): a risk's escalation history, escalation events and related records.
    | "risk-escalation" | "escalation-event" | "risk-relation"
    // F-018: the capture records.
    | "capture-item" | "calendar-opt-in" | "calendar-read-point" | "capture-rate"
    // F-021 (T024): a commitment's history of due date, owner and status changes.
    | "commitment-history"
    // F-037 (CR-F037-05, ADR-F037-04): the public feeds (SYS-013) and the consultation portal (SYS-023).
    | "directory-change" | "policy-item" | "consultation" | "submission"
    // F-040: a record that exists only to be referred to by a message, and a message about it. Seeded to SYS-020 only.
    | "hub-event-record" | "hub-event-message"
    // F-039 (CR-F039-04): Dynamics 365 accounts and contacts (SYS-015), Power App calls (SYS-024), portal submissions (SYS-019).
    | "dynamics-account" | "dynamics-contact" | "power-app-call" | "portal-submission"
    // F-033 (CR-F033-06 A): the notes seed (SYS-005) and the workbooks seed (SYS-022). `aria-row` and `session-transcript` are
    // kinds of the migration files, which are written under generated/migration and never become a pack item or a seed record.
    | "notes-page" | "workbook" | "aria-row" | "session-transcript"
    // F-035 (T009): the feed's entries, follows, mentions and noted marks.
    | "activity" | "follow" | "mention" | "noted-mark"
    // F-034 (T015): the administration tables of CR-03 and CR-04.
    | "interaction-type" | "rating-value" | "weekly-activity" | "ai-suggestion" | "measure-result"
    // F-022 (T022): the relation of an issue to an interaction.
    | "issue-interaction"
    // F-042 (CR-F042-01): a project or site of the reference database (SYS-025, CON-25). Seeded to SYS-025 only.
    | "reference-row";
  /** `hub-event-record` only: the record and the dated facts its messages follow from (F-040). */
  hubEventRecord?: HubEventRecordDetail;
  /** `hub-event-message` only (F-040). */
  hubEventMessage?: HubEventMessageDetail;
  /** F-033: the user whose notebook or drive holds a notes page or workbook (seed schemas notes-seed and workbooks-seed). */
  ownerUserId?: string;
  /** F-033, notes pages: the Graph `userRole` per permitted viewer. */
  notebookRole?: Record<string, "Owner" | "Contributor" | "Reader">;
  /** F-033: the id of the injection trap this notes page carries (seed `plant.kind` is `injection-trap`). */
  trapId?: string;
  /** F-034 (FS-MIG-01, FS-MIG-03): set on the one commitment with no due date, which the pack says came from the old system. Not a store column. */
  migratedLegacy?: true;
  /** Present only on the hub-only records F-005 adds, which seed SYS-006 and no other target (ADR-004). */
  hubRecord?: HubRecordMeta;
  /** The seeded hub user accountable for a hub-only record (FR-021). */
  responsiblePersonId?: string;
  scope: string;
  sensitivity: Sensitivity;
  realInterfaceForm: Record<string, unknown>;
  mockSeedForm: Record<string, unknown>;
  simulatedMarking: true;
  sentiment?: string | null;
  rebasingRuleId?: string | null;
  dataClass?: "public" | "general" | "general-personal" | "opinion" | "sensitive" | "restricted" | "security";
  // Local pack fields (pack contract 2.0.0, data-model §1.4).
  dateOffsetDays: number;
  seedTargets: string[];
  permittedViewers: string[];
  interaction?: InteractionDetail;
  commitment?: CommitmentDetail;
  /** `hiddenFromUserId`: F-033's notes and workbooks access plants only, the seeded user who must not see it. */
  plant?: { plantKind: "access" | "filter"; plantId: string; hiddenFromUserId?: string };
  /** Content type 26 (flow-run) only: minutes from T, re-based when a mock run is created (SYN-SEED-03). */
  startOffsetMinutes?: number;
  endOffsetMinutes?: number;
  /** Content type 26 only: exactly one item is the access plant (FR-017). */
  accessPlant?: boolean;
  /** Content type 24 (directory) only: the identity fields F-004 adds to a user, group or membership (FR-024). */
  directory?: DirectoryDetail;
  /** Content type 25 (audit-event) only: what the audit event says happened (F-008, FR-033). */
  audit?: AuditDetail;
  /** Content type 27 (document-labels) only: which document the label belongs to (F-008, FR-033). */
  documentLabel?: DocumentLabelDetail;
}

/** A commitment, position or risk a message may be about. It holds no title or text; offsets are days from T. */
export interface HubEventRecordDetail {
  recordKind: "commitment" | "position" | "risk";
  recordId: string;
  dueOffsetDays?: number;
  submittedOffsetDays?: number;
  decidedOffsetDays?: number;
  decision?: "approved" | "returned";
  escalatedOffsetDays?: number;
}

export interface HubEventMessageDetail {
  eventKind: string;
  aboutItemId: string;
  eventTimeOffsetMinutes: number;
  entityRole: "queue" | "topic";
}

export type AuditOperation ="read" | "change" | "export" | "permission_change" | "admin_action";

/** An audit event of the SYS-010 seed. A staff account is the actor; the object is a pack document. */
export interface AuditDetail {
  operation: AuditOperation;
  actorPersonId: string;
  objectItemId: string;
  responsiblePersonId: string;
  /** Whole minutes from T (SYN-TIM-01); the mock re-bases it at run start. */
  dateOffsetMinutes: number;
}

/** The sensitivity label of one pack document, as the SYS-010 seed holds it. */
export interface DocumentLabelDetail {
  objectItemId: string;
  driveId: string;
  itemIdInDrive: string;
  responsiblePersonId: string;
}

export type DirectoryAccountKind = "hub_user_active" | "no_hub_group" | "disabled_leaver" | "gov_sim_mailbox";

/** What a directory item carries beyond a normal pack item. Fields that apply only to a user are absent on the others. */
export interface DirectoryDetail {
  itemKind: "user" | "group" | "membership";
  tenantKey: "evo-sim" | "gov-sim";
  responsiblePersonId: string;
  /** Groups only: true for a hub group, false for the one group that gives no access to the hub (FR-034). */
  hubGroup?: boolean;
  accountKind?: DirectoryAccountKind;
  personaKey?: string | null;
  storylineRole?: string | null;
  joinedOffsetDays?: number | null;
  leftOffsetDays?: number | null;
}

export type InteractionType = "meeting" | "email" | "call" | "briefing" | "workshop" | "informal";
export type LinkRole = "policy-setter" | "customer-developer" | "owner" | "regulator";

export interface InteractionDetail {
  storyline: "A" | "B" | "C" | "D" | "background";
  interactionType: InteractionType;
  engagerId: string;
  links: Array<{ personId: string; role: LinkRole }>;
  sourceItemId: string | null;
}

export interface CommitmentDetail {
  interactionId: string;
  // "Overdue" is worked out from an open status and a due date before T, never stored (F-021 CR-F021-10).
  status: "done" | "open" | "in-progress";
  madeBy: "evoenergy" | "stakeholder";
  dueOffsetDays: number;
}

export interface WorldFact {
  fact: string;
  organisationId: string;
  source: string;
  checkedDate: string;
  status?: "confirmed" | "hypothetical";
}

export interface SyntheticPerson {
  personId: string;
  personKind: "government" | "evoenergy";
  organisationId: string;
  unit: string;
  shortName: string | null;
  lookAlikeGroup: string | null;
  isEngager: boolean;
  inventedName: string;
  position: string;
  scope: string;
  sensitivity: Sensitivity;
  actingRole: boolean;
  voiceProfile: Record<string, unknown>;
}

export interface WritingAuditRecord {
  itemId: string;
  writingRunId: string;
  promptText: string;
  modelSetting: string;
  sourceFactIds: string[];
  safetyDecisionIds: string[];
  generatedOutput: string;
  handEdit: string;
  actorId: string | null;
  approvedBy: string | null;
  approvedAt: string | null;
  reviewStatus: "pending" | "approved";
}

export interface PackReviewRecord {
  tier: 1;
  status: "pending" | "approved";
  reviewer?: string | null;
  outcome?: PackOutcome | null;
  organisationNamesConfirmed: boolean;
  storylineConfirmed: boolean;
  tier1SourceFactsAccepted: string[];
  tier1NameChangesAccepted: string[];
  checkedDate?: string | null;
  approvalReference?: string | null;
}

export interface SyntheticDataPack {
  packId: string;
  packKind: "local";
  packVersion: string;
  fixedSeed: string;
  calendarAnchorT: string;
  screening: ScreeningRecord;
  items: PackItem[];
  worldFacts: WorldFact[];
  organisations: OrganisationReference[];
  syntheticPersons: SyntheticPerson[];
  rebasingRules: RebasingRule[];
  review: PackReviewRecord;
}

export interface OrganisationReference {
  organisationId: string;
  officialName: string;
  shortName: string;
  type: string;
  parent: string | null;
  stakeholderGroup: string[];
  lastCheckDate: string;
  inventedUnits?: string[];
  history?: Array<Record<string, unknown>>;
  isStakeholderOrganisation: boolean;
}

export interface NameScreenCounts {
  namesScreened: number;
  rejectedTotal: number;
  // Null for a supplied list: only one total is ever shown (FR-018).
  rejectedExact: number | null;
  rejectedPartial: number | null;
  rejectedCollision: number | null;
  regenerated: number;
  entriesWithNoOrganisation: number;
}

export interface ScreeningRecord {
  listKind: "test list" | "supplied list";
  mark: "screened against a test list only" | null;
  clearedForClientShowcase: false;
  clearanceStatus: "not cleared for a client showcase";
  clearanceCheckedAt: "F-036";
  suppliedList: { listDate: string; listIdentifier: string } | null;
  counts: NameScreenCounts;
  result: "passed";
}

export interface RejectionEntry {
  personId: string;
  rejectedName: string;
  reason: "exact" | "partial" | "collision";
  partialForm: 1 | 2 | 3 | 4 | null;
  collisionKind: "replacement-matches-list" | "duplicate-full-name" | null;
  replacementName: string;
  pairRegeneration: boolean;
}

export interface RebasingRule {
  rebasingRuleId: string;
  timelineAnchor: string;
  relativeOffset: number;
  localTimeRule: "Australia/Sydney";
}

/** What a connector test should observe for one item (FR-040, SYN-KEY-06). */
export type ConnectorTestExpectation = "returned" | "not-returned" | "field-empty" | "refused-bad-data" | "listed-once" | "bad-data-reported";

export interface ConnectorTestEntry {
  testId: string;
  /** The seeded user the test acts as, when the result depends on who asks. */
  personaId?: string;
  expected: ConnectorTestExpectation;
}

/** F-007 (data-model §7): one connector test's expected result for a documents seed item, for one persona when it matters. */
export interface DocumentTestResult {
  test: string;
  persona?: string;
  expected: "returned" | "not_returned" | "forbidden" | "bad_data" | "content_unchanged" | "returned_once";
}

export interface AnswerKeyRecord {
  itemId: string;
  scope: string;
  sensitivity: Sensitivity;
  extractedPeople: string[];
  extractedOrganisations: string[];
  roles: string[];
  interactionType: string;
  topics: string[];
  sentiment: string | null;
  decisions: string[];
  commitments: string[];
  issues: string[];
  risks: string[];
  seededBackends: string[];
  /**
   * Text for most items; F-008's SYS-010 items give the test and the expected result as a pair (FR-035), and F-007's
   * documents seed items add the persona the result is for (DocumentTestResult).
   */
  expectedConnectorResults: Array<string | { test: string; requester?: string; expected: string } | DocumentTestResult>;
  /** F-007: the folder a documents seed item is in (data-model §7). */
  expectedFolder?: { driveId: string; folderPath: string };
  /** Per-test results for items in the records seed (F-005). Never loaded into the hub or a mock (SYN-KEY-04). */
  connectorTests?: ConnectorTestEntry[];
  /** The canary phrases an item carries, so a test can look for them (F-005). */
  canaries?: string[];
  hardCase?: "sarcasm" | "two-roles" | "vague-date" | "missing-context" | null;
  injectionTrap?: boolean;
}
