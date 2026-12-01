// Shared F-003 synthetic pack types for FR-022 and SYN-KEY-01.

export type Sensitivity = "general" | "sensitive" | "restricted";
export type PackOutcome = "approved" | "rejected" | "pending";

/** Marks a pack item as a hub record of the records seed (SYS-006): the table it belongs to and whether it is an access plant. */
export interface HubRecordMeta {
  /** Canonical table name, for example `person` (packages/canonical-model). */
  table: string;
  /** The Web API entity set of the table, for example `contacts`. */
  entitySet: string;
  /** One of the 20 access plants of FR-041: an ordinary record a test reads with one user who may and one who may not. */
  accessPlant?: boolean;
}

export interface PackItem {
  itemId: string;
  kind: "email" | "document" | "transcript" | "meeting" | "interaction" | "commitment" | "risk" | "issue" | "export"
    | "organisation" | "person" | "link" | "position" | "position-version" | "assessment" | "role" | "setting" | "stakeholder-group";
  /** Present only on the hub records F-005 adds; the other seeds never receive these items (ADR-004). */
  hubRecord?: HubRecordMeta;
  /** The day offset of the record from the simulation time T; re-based at run start (SYN-TIM-01). */
  dateOffset?: number;
  /** The seeded hub user accountable for the record (FR-021). */
  responsiblePersonId?: string;
  scope: string;
  sensitivity: Sensitivity;
  realInterfaceForm: Record<string, unknown>;
  mockSeedForm: Record<string, unknown>;
  simulatedMarking: true;
  sentiment?: string | null;
  rebasingRuleId?: string | null;
  dataClass?: "public" | "general" | "general-personal" | "opinion" | "sensitive" | "restricted" | "security";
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
  packVersion: string;
  fixedSeed: string;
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
}

export interface RebasingRule {
  rebasingRuleId: string;
  timelineAnchor: string;
  relativeOffset: number;
  localTimeRule: "Australia/Sydney";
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
  expectedConnectorResults: string[];
}
