// Shared F-003 synthetic pack types for FR-022 and SYN-KEY-01.

export type Sensitivity = "general" | "sensitive" | "restricted";
export type PackOutcome = "approved" | "rejected" | "pending";

export interface PackItem {
  itemId: string;
  kind: "email" | "document" | "transcript" | "meeting" | "interaction" | "commitment" | "risk" | "issue" | "export" | "flow-run";
  scope: string;
  sensitivity: Sensitivity;
  realInterfaceForm: Record<string, unknown>;
  mockSeedForm: Record<string, unknown>;
  simulatedMarking: true;
  sentiment?: string | null;
  rebasingRuleId?: string | null;
  dataClass?: "public" | "general" | "general-personal" | "opinion" | "sensitive" | "restricted" | "security";
  /** Content type 26 (flow-run) only: minutes from T, re-based when a mock run is created (SYN-SEED-03). */
  startOffsetMinutes?: number;
  endOffsetMinutes?: number;
  /** Content type 26 only: exactly one item is the access plant (FR-017). */
  accessPlant?: boolean;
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
