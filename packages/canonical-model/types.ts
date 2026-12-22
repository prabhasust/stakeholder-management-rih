// The hub's canonical record types, one per FS section 5.2 table (FR-013, DEC-F005-08).
// Written by hand from data-model.md and kept equal to the JSON schemas in ./schemas by
// tests/unit/canonical-model.test.ts. Names are canonical: no Dataverse column appears here.

export type Scope = "network" | "retail-facing" | "network-and-retail-facing" | "hub-wide";
export type Sensitivity = "general" | "sensitive" | "restricted";
export type RecordState = "active" | "archived";
export type DataClass = "public" | "general" | "general-personal" | "opinion" | "sensitive" | "restricted" | "security";

/** Columns every table has (data-model.md section 3). A field not read is absent. */
export interface RecordBase {
  id: string;
  scope?: Scope;
  sensitivity?: Sensitivity;
  /** Set by the store from scope and sensitivity; never sent by the hub. */
  owningTeam?: string;
  state?: RecordState;
  /** The row version, sent back as If-Match on change. */
  version?: string;
  createdOn?: string;
  modifiedOn?: string;
}

/** The accountable hub user, held on stakeholders and artefacts (FR-021). */
export interface Responsible {
  responsiblePerson?: string;
}

export interface StakeholderGroup extends RecordBase {
  name?: string;
  description?: string;
  parentGroup?: string;
  liveFromRelease?: "F" | "MVP" | "R2" | "R3";
  active?: boolean;
}

export interface Organisation extends RecordBase, Responsible {
  name?: string;
  group?: string;
  parentOrganisation?: string;
  organisationType?: string;
  status?: string;
  steward?: string;
  nextReviewDate?: string;
  /** F-031 CR-F031-02: set only by the recertify write (RS-46); a user write naming it alone is refused. */
  lastRecertifiedOn?: string;
  /** F-014 CR-F014-01 D: where the record came from (an import, the register). */
  source?: string;
  /** F-014 CR-F014-01 D: false until a data steward confirms it (FR-025); a record stored without it reads as true. */
  verified?: boolean;
  /** F-014 CR-F014-01 D: the name before the last rename, and the day of that rename (FR-021). */
  earlierName?: string | null;
  nameChangedOn?: string | null;
}

/** A person has no role: the role is held on the link to an interaction (decision D2). */
export interface Person extends RecordBase, Responsible {
  givenName?: string;
  familyName?: string;
  fullName?: string;
  organisation?: string;
  positionTitle?: string;
  branch?: string;
  workEmail?: string;
  workPhone?: string;
  personType?: "external" | "internal";
  personStatus?: "active" | "moved" | "left";
  steward?: string;
  nextReviewDate?: string;
  lastRecertifiedOn?: string;
  source?: string;
  verified?: boolean;
  hubUser?: string;
}

export interface Role extends RecordBase {
  name?: string;
  side?: "stakeholder" | "client";
  description?: string;
  active?: boolean;
  order?: number;
}

export interface Interaction extends RecordBase, Responsible {
  subject?: string;
  /** A code from the setting `interaction.types` (ADR-F016-03): lower case letters, digits and hyphens, at most 50. */
  interactionType?: string;
  occurredAt?: string;
  sourceType?: string;
  sourceLink?: string;
  status?: "draft" | "confirmed";
  /** F-031 CR-F031-02: the moment the status became confirmed; set in that same write and never changed (RS-46). */
  confirmedOn?: string;
  summary?: string;
  decisions?: string;
  outcomes?: string;
  notes?: string | null;
  stakeholderViews?: string | null;
  /** F-034 CR-03: a code of an active `rating-value` row of scale `sentiment` (RS-21), no longer a fixed three. */
  sentiment?: string | null;
  /** Why the interaction is out of the default lists; empty while it is active (FR-035). Written with `state`. */
  removal?: "archived" | "soft-deleted" | null;
  /** F-018: a SHA-256 of the meeting's or email's own identity, so a second capture of it is recognised. */
  sharedIdentity?: string;
}

export interface Link extends RecordBase {
  person?: string;
  artefact?: string;
  linkType?: string;
  role?: string;
  roleSource?: "user" | "ai-confirmed";
  linkDate?: string;
}

export interface Issue extends RecordBase, Responsible {
  title?: string;
  issueType?: "issue" | "opportunity" | "sensitivity" | "emerging-topic";
  category?: string;
  stateOfPlay?: string;
  description?: string;
  /** F-022 CR-F022-02: open or closed (an "open issue" is `status === "open"`). */
  status?: "open" | "closed";
  /** F-031 CR-F031-02: the hub user who looks after the record's data quality. */
  steward?: string;
}

/** F-022 FR-010: the four kinds of library item. */
export type PositionType = "position-statement" | "key-message" | "template" | "question-handling-note";

export interface Position extends RecordBase, Responsible {
  title?: string;
  positionType?: PositionType;
  issue?: string;
  currentApprovedVersion?: string;
  /** F-022 FR-014: the stored lifecycle; the status a viewer sees is worked out from the versions. */
  status?: "never-approved" | "approved" | "retired";
  approver?: string;
  nextReviewDate?: string;
  /** F-022 R-01: the hub users who may see a never-approved position's draft; set by the store only. */
  audience?: string[];
  retiredBy?: string;
  retiredOn?: string;
  lastRecertifiedOn?: string;
  steward?: string;
}

export interface PositionVersion extends RecordBase {
  position?: string;
  versionNumber?: number;
  body?: string;
  proposedTitle?: string;
  proposedType?: PositionType;
  proposedIssue?: string;
  status?: "draft" | "in-review" | "approved" | "discarded";
  locked?: boolean;
  /** F-022 A-04: every hub user who changed the content; set by the store. */
  authors?: string[];
  audience?: string[];
  submittedBy?: string;
  submittedOn?: string;
  submittedFingerprint?: string;
  submissionNumber?: number;
  approvedBy?: string;
  approvedOn?: string;
  returnComment?: string;
  returnedBy?: string;
  returnedOn?: string;
  returnKind?: "approver-return" | "owner-return";
  discardedBy?: string;
  discardedOn?: string;
}

/** F-022 CR-F022-11: one row per issue and interaction pair. */
export interface IssueInteraction extends RecordBase {
  issue?: string;
  interaction?: string;
}

/** F-045 data-model 1.1: one policy item or consultation found by the policy watch read. Plain text only (FR-015). */
export interface WatchItem extends RecordBase, Responsible {
  kind?: "policy_item" | "consultation";
  sourceId?: string;
  sourceItemId?: string;
  title?: string;
  organisationName?: string;
  publishedAt?: string;
  link?: string;
  opensAt?: string;
  closesAt?: string;
  questions?: string[];
  paperLink?: string;
  paperTitle?: string;
  paperPublishedAt?: string;
  lastSeenAt?: string;
}

/** F-045 data-model 1.2: a watch link to an issue. Removal archives the row (US2-6). */
export interface WatchItemIssue extends RecordBase {
  watchItem?: string;
  issue?: string;
  linkSource?: "suggestion" | "by_hand";
  linkedBy?: string;
  linkedOn?: string;
  removedBy?: string;
  removedOn?: string;
}

/** F-045 data-model 1.4: the outcome of one link suggestion. One row per watch item and target; never changed. */
export interface WatchDecision extends RecordBase {
  watchItem?: string;
  targetKind?: "person" | "issue";
  target?: string;
  outcome?: "accepted" | "rejected";
  decidedBy?: string;
  decidedOn?: string;
  link?: string;
}

/** F-045 data-model 1.5: a submission receipt as shown on a consultation watch item. */
export interface WatchReceipt extends RecordBase {
  watchItem?: string;
  receiptId?: string;
  lodgedAt?: string;
  status?: "received" | "under_review" | "closed";
  lastCheckedAt?: string;
  recordedBy?: string;
  recordedOn?: string;
  statusStoredBy?: string;
}

/** F-045 data-model 1.6: where the policy watch read stopped, and how the last read went. */
export interface WatchReadPosition extends RecordBase {
  sourceId?: string;
  feed?: "policy_items";
  since?: string;
  seenAtSince?: string[];
  lastSuccessAt?: string;
  lastAttemptAt?: string;
  lastOutcome?: "succeeded" | "failed";
  lastFailureCategory?: string;
}

/** F-022 CR-F022-11: the audited record of one return; no signed-in user reads it. */
export interface PositionReturn extends RecordBase {
  position?: string;
  positionVersion?: string;
  submissionNumber?: number;
  returnKind?: "approver-return" | "owner-return";
  comment?: string;
  returnedBy?: string;
  returnedOn?: string;
}

/** The four statuses a commitment may hold (F-021 FR-007). "Overdue" is worked out from the due date and never stored. */
export type CommitmentStatus = "open" | "in-progress" | "done" | "cancelled";

export interface Commitment extends RecordBase, Responsible {
  title?: string;
  madeBy?: "client" | "stakeholder";
  description?: string;
  closureNote?: string;
  dueDate?: string;
  status?: CommitmentStatus;
  sourceInteraction?: string;
  /** Why the commitment is out of the default lists; empty while it is active. Written with `state` (CR-F021-01 part A). */
  removal?: "archived" | "soft-deleted" | null;
  /** The date the current due date was set, so a reminder date before it is never due. Written by the backend only. */
  dueDateSetOn?: string;
  /** Who closed the commitment (Done or Cancelled), and when; both empty again on a reopen. */
  closedBy?: string | null;
  closedOn?: string | null;
}

/** One change of a commitment's due date, owner or status. Created and read, never changed (RS-22). */
export interface CommitmentHistory extends RecordBase {
  commitment?: string;
  field?: "due-date" | "owner" | "status";
  fromValue?: string | null;
  toValue?: string | null;
  /** The note given when the status became Done or Cancelled; kept after a reopen. */
  closureNote?: string | null;
  actedBy?: string;
  actedOn?: string;
}

/** The tables a feed item, a follow, a mention or a noted mark can be about (F-035 data-model §1). */
export type ActivityRecordTable = "person" | "organisation" | "issue" | "commitment";

/** One change to a record, as the hub wrote it. Created and read, never changed (RS-36). No value of any field is kept. */
export interface Activity extends RecordBase {
  recordTable?: ActivityRecordTable;
  record?: string;
  change?: "created" | "owner-added" | "owner-removed" | "moved-organisation" | "interaction-confirmed" | "details-updated"
    | "status-changed" | "due-date-changed" | "owner-changed" | "text-updated" | "stakeholder-linked" | "archived";
  occurredOn?: string;
  /** The hub user who made the change; null for an entry the hub wrote itself. */
  actor?: string | null;
  actorName?: string | null;
  fieldNames?: string | null;
  newValue?: string | null;
  person?: string | null;
  ownerRole?: "primary" | "secondary" | null;
  relatedTable?: "organisation" | "interaction" | "person" | null;
  related?: string | null;
}

/** A user following a record. Only that user reads it (RS-37). */
export interface Follow extends RecordBase {
  follower?: string;
  recordTable?: "person" | "organisation" | "issue";
  record?: string;
  following?: boolean;
  since?: string;
  stoppedOn?: string | null;
}

/** One notice to one colleague. No free text. Created and read, never changed (RS-36); read only by its two parties (RS-37). */
export interface Mention extends RecordBase {
  mentionKey?: string;
  author?: string;
  authorName?: string;
  recipient?: string;
  recordTable?: ActivityRecordTable;
  record?: string;
  sentOn?: string;
}

/** A user's "Noted" on a feed item. Read by the one who noted and by the item's author (RS-37). */
export interface NotedMark extends RecordBase {
  notedBy?: string;
  itemAuthor?: string | null;
  itemKind?: "change" | "commitment-change" | "overdue" | "mention";
  itemId?: string;
  recordTable?: ActivityRecordTable;
  record?: string;
  noted?: boolean;
  notedOn?: string;
}

/** The six kinds of notification (F-032 data-model §2). Risk escalation cannot be turned off for Teams (FS 6.17). */
export type NotificationKindName = "commitment-reminder" | "position-submitted" | "position-approved" | "position-returned" | "risk-escalated" | "owner-changed";

/**
 * One in-hub notification and its Teams delivery state, per event and recipient (F-032 CR-F032-01, RS-47 to RS-50). It holds
 * references only, never a title, name, date other than the event time, or comment. Only the recipient reads it (RS-48).
 */
export interface Notification extends RecordBase {
  eventKey?: string;
  kind?: NotificationKindName;
  recordTable?: "commitment" | "position" | "risk" | "person" | "organisation";
  record?: string;
  recipient?: string;
  /** The user whose action raised it; null for a reminder the job raised. */
  raisedBy?: string | null;
  raisedOn?: string;
  teamsAllowed?: "yes" | "no";
  teamsState?: "pending" | "sending" | "sent" | "not-sent" | "held-aside" | "outcome-unknown" | "discarded";
  notSentReason?: "muted" | "teams-not-allowed" | "not-a-hub-user" | "stale" | null;
  teamsSentOn?: string | null;
  readOn?: string | null;
}

/** One user's Teams choice for one kind of notification. Own rows only (RS-51); never `risk-escalated`. */
export interface NotificationChoice extends RecordBase {
  user?: string;
  kind?: Exclude<NotificationKindName, "risk-escalated">;
  teams?: boolean;
  changedOn?: string;
}

export interface Risk extends RecordBase, Responsible {
  title?: string;
  category?: string;
  description?: string;
  actions?: string;
  likelihood?: number;
  consequence?: number;
  /** Likelihood times consequence, worked out by the store; never written (F-023 FR-003). */
  rating?: number | null;
  status?: string;
  escalated?: boolean;
  /** The level the risk is escalated to; a clear empties this and the two below. */
  escalatedTo?: EscalationLevel | null;
  escalatedBy?: string | null;
  escalatedOn?: string | null;
}

export type EscalationLevel = "elt" | "board";

/** One line of a risk's escalation history (F-023 FR-011). The store lets it be created and read only. */
export interface RiskEscalation extends RecordBase {
  risk?: string;
  entryType?: "set" | "clear";
  level?: EscalationLevel;
  actedBy?: string;
  actedOn?: string;
  /** Why the escalation was cleared; a "set" line has none. */
  note?: string;
}

/** What F-032 reads to tell people about an escalation (F-023 FR-013). `recipients` is a JSON list of hub user ids. */
export interface EscalationEvent extends RecordBase {
  risk?: string;
  riskTitle?: string;
  riskRating?: number;
  level?: EscalationLevel;
  flaggedBy?: string;
  flaggedOn?: string;
  recipients?: string;
  notNotifiedCount?: number;
}

/** A risk's relation to an issue or an interaction (F-023 FR-016). */
export interface RiskRelation extends RecordBase {
  risk?: string;
  relatedTable?: "srih_issue" | "srih_interaction";
  relatedRecord?: string;
}

export interface Document extends RecordBase, Responsible {
  title?: string;
  url?: string;
  /** The SharePoint drive (document library) that holds the file; with `driveItemId` it names the file (ADR-002, F-007). */
  driveId?: string;
  driveItemId?: string;
  documentType?: string;
  sensitivityLabel?: string;
  documentDate?: string;
  /** F-024 CR-F024-01 A: the record the document is stored with. Set at create and never changed (RS-25). */
  parentTable?: DocumentParentTable;
  parentRecord?: string;
  /** The retention label's display name; empty when it was not applied. */
  retentionLabel?: string;
  /** Whether both labels were applied. A row without it reads as `not_applied`. */
  labelState?: "applied" | "not_applied";
  /** The name the user chose, without the id prefix SharePoint holds. */
  fileName?: string;
  /** Bytes, 1 to 4,194,304. */
  fileSize?: number;
  /** Soft delete and archive are one store action: `state` archived, with the kind here (F-024 DEC-F024-05). */
  removal?: "soft-deleted" | "archived" | null;
}

/** The record kinds a document can be stored with, as the store names them (F-024 data-model section 1). */
export type DocumentParentTable = "contact" | "account" | "srih_interaction" | "srih_commitment" | "srih_risk" | "srih_issue" | "srih_position";

/** A document linked to a further record (not a person: a person is linked by `link` with a role). Ended by archive. */
export interface DocumentLink extends RecordBase {
  document?: string;
  linkedTable?: Exclude<DocumentParentTable, "contact">;
  linkedRecord?: string;
}

export type DocumentHistoryAction =
  "uploaded" | "changed" | "linked" | "unlinked" | "person-linked" | "person-unlinked" | "responsible-changed" | "soft-deleted" | "archived" | "label-retried";

/** One change of a document. Created and read, never changed (RS-27). */
export interface DocumentHistory extends RecordBase {
  document?: string;
  action?: DocumentHistoryAction;
  field?: "title" | "documentType" | "documentDate" | "topics" | "responsiblePerson" | null;
  fromValue?: string | null;
  toValue?: string | null;
  linkedTable?: DocumentParentTable | null;
  linkedRecord?: string | null;
  actedBy?: string;
  actedOn?: string;
}

export interface RelationshipAssignment extends RecordBase {
  stakeholder?: string;
  internalUser?: string;
  assignmentType?: "primary-owner" | "secondary" | "steward";
  start?: string;
  end?: string;
}

export interface Assessment extends RecordBase {
  stakeholder?: string;
  statusRating?: "strong" | "steady" | "cooling" | "at-risk" | null;
  /** F-034 CR-03: a code of an active `rating-value` row of scale `sentiment` (RS-21), no longer a fixed three. */
  sentiment?: string | null;
  power?: number | null;
  proximity?: number | null;
  interest?: number | null;
  urgency?: number | null;
  /** Calculated by F-025; this build holds the read-only column. */
  priorityScore?: number | null;
  comment?: string | null;
  assessedBy?: string;
  assessedOn?: string;
}

export interface CaptureItem extends RecordBase {
  sourceType?: string;
  sourceReference?: string;
  /** A OneNote page's title (F-033 CR-F033-03): sensitive; emptied at dismiss and confirm. Absent for other sources. */
  sourceTitle?: string | null;
  /** A OneNote page's last-changed time (F-033 CR-F033-03). Absent for other sources. */
  sourceChangedAt?: string | null;
  proposedMatches?: string;
  proposedSummaryAndFields?: string;
  status?: "new" | "confirmed" | "dismissed";
  /** The owner: the only hub user who may see the row (F-018 FR-041). */
  user?: string;
  /** The interaction the item became, set at confirm. */
  interaction?: string | null;
  sharedIdentity?: string | null;
  /** The user's typed note: opinion text, hidden from a user without the column profile. */
  noteText?: string | null;
  /** F-020: the state of the AI proposal as JSON (`AiProposalState`); never a suggested value. Empty when there is none. */
  aiProposal?: string | null;
}

// The four tables F-018 adds beside the capture item (data-model §3 to §6). Each row belongs to one user.

/** One calendar matching decision. A new decision is a new row; a row is only ever archived. */
export interface CalendarOptIn extends RecordBase {
  user?: string;
  decision?: "on" | "off";
  decidedAt?: string;
  recordedBy?: "user" | "access_changed" | "no_readable_record";
  /** The user's access when deciding, so a later change of access turns matching off. */
  decidedUnderAccess?: string;
}

/** How far calendar matching has read for one user. */
export interface CalendarReadPoint extends RecordBase {
  user?: string;
  optIn?: string;
  readUpTo?: string | null;
  failedRuns?: number;
}

/** One matched meeting, counted once for the capture rate. */
export interface CaptureRate extends RecordBase {
  user?: string;
  captureItem?: string;
  countedOn?: string;
  confirmed?: boolean;
}

/** An email attachment still to be stored. It holds references only, never content. */
export interface WaitingAttachment extends RecordBase {
  user?: string;
  interaction?: string;
  messageRef?: string;
  /** Empty on a remainder row, which holds `pendingFileKeys` instead of one file. */
  attachmentRef?: string;
  attachmentName?: string;
  hubDocumentId?: string | null;
  pendingFileKeys?: string | null;
  attachmentState?: "waiting" | "label_not_applied" | "stored" | "email_gone" | "retries_used_up" | "interaction_closed";
  attempts?: number;
  countedFailures?: number;
  nextAttemptAt?: string;
  delayAlerted?: boolean;
  labelAlerted?: boolean;
}

/** F-027 CR-F027-01: one user's saved filters for one list screen (data-model section 8.1). */
export interface PersonalViewRow extends RecordBase, Responsible {
  listId?: string;
  name?: string;
  /** The saved filter values as a JSON array of `{name, value, recordTable?}`. */
  filters?: string;
  chartColumn?: string | null;
}

/** F-031 CR-F031-02: one user's choice of channel and day for the weekly digest; only its user may see it. */
export interface DigestChoiceRow extends RecordBase {
  user?: string;
  channel?: "teams" | "email";
  day?: "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";
}

export interface BriefingPack extends RecordBase {
  subject?: string;
  timeFrame?: string;
  roleFilter?: string;
  status?: "ai-draft" | "reviewed";
  generatedBy?: string;
  generatedOn?: string;
  exportLink?: string;
  body?: string;
}

export interface BriefingSource extends RecordBase {
  briefingPack?: string;
  sourceRecord?: string;
  quotedLineReference?: string;
}

export interface AiSuggestion extends RecordBase {
  targetRecord?: string;
  field?: string;
  /** F-015 RS-31: the person a role suggestion is about. Needed when `field` is "roles"; never changed after create. */
  suggestedPerson?: string;
  /** Takes the data class of the target field named by targetRecord and field. */
  suggestedValue?: string | null;
  sources?: string;
  action?: "accepted" | "edited" | "rejected" | null;
  user?: string;
  time?: string;
}

export interface KnowledgeSession extends RecordBase {
  participant?: string;
  facilitator?: string;
  date?: string;
  recordsProposed?: number;
  recordsConfirmed?: number;
  transcriptLink?: string;
  /** F-033 CR-F033-01 part C (data-model 3.1). */
  title?: string;
  heldOn?: string;
  status?: SessionStatus;
  spotCheckBy?: string | null;
  spotCheckAt?: string | null;
  spotCheckNote?: string | null;
}

/** The states of a knowledge session, in order (data-model 3.1). */
export type SessionStatus = "planned" | "held" | "proposed" | "confirmed" | "closed";

export type MigrationSource = "aria-extract" | "se-master-spreadsheet";
export type MigrationFileKind = "organisations" | "people" | "history" | "contacts";
export type MigrationBatchStatus = "staged" | "checking" | "checked" | "loading" | "loaded" | "signed-off";

/** One import of one file or workbook table (data-model 1.1). F-033 CR-F033-01 part A. */
export interface MigrationBatch extends RecordBase {
  source?: MigrationSource;
  status?: MigrationBatchStatus;
  templateCode?: string;
  fileKind?: MigrationFileKind;
  sourceName?: string;
  startedBy?: string;
  rowCount?: number;
  /** A JSON list of the names of the columns left out; never a value (FR-003). */
  discardedColumns?: string;
  signedOffBy?: string | null;
  signedOffAt?: string | null;
  /** A JSON `ReconciliationReport`, written once at sign-off. */
  reconciliation?: string | null;
}

export type MigrationCheckResult = "unchecked" | "passed" | "exception";
export type MigrationExceptionReason = "organisation-not-matched" | "duplicate-ambiguous";
export type MigrationOutcome = "loaded" | "merged" | "rejected";
export type MigrationRejectReason =
  | "person-has-left" | "outside-your-scope" | "required-field-missing" | "organisation-not-matched"
  | "duplicate-ambiguous" | "interaction-incomplete" | "rejected-by-steward";
export type StewardAction = "accept" | "merge" | "reject";

/** One row of a batch (data-model 1.2). F-033 CR-F033-01 part B. */
export interface MigrationRow extends RecordBase {
  migrationBatch?: string;
  /** Kept for compatibility with the table as F-005 made it; F-033 does not use it. */
  status?: string;
  matchResult?: string;
  verified?: boolean;
  rowData?: string;
  rowNumber?: number;
  sourceKey?: string;
  checkResult?: MigrationCheckResult;
  exceptionReason?: MigrationExceptionReason | null;
  outcome?: MigrationOutcome | null;
  reason?: MigrationRejectReason | null;
  stewardAction?: StewardAction | null;
  stewardActionBy?: string | null;
  stewardActionAt?: string | null;
  stewardNote?: string | null;
  chosenOrganisation?: string | null;
  mergeTarget?: string | null;
  loadedRecord?: string | null;
  conflicts?: string | null;
}

export type SessionProposalKind = "person" | "interaction" | "issue" | "state-of-play";
export type SessionProposalStatus = "open" | "accepted" | "edited" | "rejected";

/** One thing the AI proposes from a session transcript (data-model 3.2). F-033 CR-F033-01 part D. */
export interface SessionProposal extends RecordBase {
  knowledgeSession?: string;
  proposalKind?: SessionProposalKind;
  proposedValues?: string;
  sourcePassage?: string | null;
  linkTo?: string | null;
  status?: SessionProposalStatus;
  decidedBy?: string | null;
  decidedAt?: string | null;
  createdRecord?: string | null;
}

export interface Topic extends RecordBase {
  name?: string;
  parent?: string;
  active?: boolean;
}

export interface Category extends RecordBase {
  name?: string;
  parent?: string;
  active?: boolean;
}

/** F-034 CR-03 (data-model 2.1): the code is what an interaction holds, the name is what a person reads. */
export interface InteractionType extends RecordBase {
  code?: string;
  name?: string;
  internalOnly?: boolean;
  active?: boolean;
}

/** F-034 CR-03 (data-model 2.2): one value of the status-rating scale or the sentiment scale. */
export interface RatingValue extends RecordBase {
  scale?: "status-rating" | "sentiment";
  code?: string;
  name?: string;
  order?: number;
  active?: boolean;
}

/** F-034 CR-04 (data-model 6): a manual success measure result; create only (RS-22). */
export interface MeasureResult extends RecordBase {
  measure?: "six-week-question" | "ai-trust-permission-tests";
  met?: boolean;
  checkedOn?: string;
  checkedBy?: string;
  note?: string;
}

/** F-034 CR-04 (data-model 5.2): one mark per week, user and kind; created only by the service identity (RS-23). */
export interface WeeklyActivity extends RecordBase {
  weekStart?: string;
  user?: string;
  mark?: "held-business-role" | "opened";
}

export interface Setting extends RecordBase {
  key?: string;
  value?: string;
  description?: string;
}

export interface AiFieldMode extends RecordBase {
  table?: string;
  column?: string;
  /** auto is held as a value but never set in this build. */
  mode?: "off" | "suggest" | "auto";
  approvedBy?: string;
  approvedOn?: string;
  /** F-020: the privacy sign-off a sentiment field mode needs (who, when, and the record that shows it). */
  privacySignOffSigner?: string;
  privacySignOffDate?: string;
  privacySignOffReference?: string;
}

// The four tables of F-008 (CR-F008-03, data-model.md section 2 of that feature). Lists are held as JSON text.
// `id` is the store's own row identifier; the hub's identifiers are `requestId`, `stepId`, `eventKey` and `feed`.
export interface ElevationRequestRow extends RecordBase {
  requestId?: string;
  requesterId?: string;
  role?: string;
  scopesOpened?: string;
  levelsOpened?: string;
  reason?: string;
  requestedMinutes?: number;
  submittedAt?: string;
}

export interface ElevationStepRow extends RecordBase {
  stepId?: string;
  requestId?: string;
  step?: string;
  at?: string;
  actorId?: string;
  detailCode?: string;
  toolRequestId?: string;
  toolDecidedAt?: string;
}

export interface SecurityEventOutboxRow extends RecordBase {
  eventKey?: string;
  event?: string;
  status?: "pending" | "delivered" | "held";
  attempts?: number;
  nextAttemptAt?: string;
  lastErrorCategory?: string | null;
}

export interface ReadCursorRow extends RecordBase {
  feed?: "requests" | "approval_attempts";
  cursor?: string | null;
  updatedAt?: string;
}

/**
 * One access log entry (F-006 data-model section 8). It has no RecordBase columns: it is append-only, written by the
 * backend service identity, and `time` and `writer` are set by the store. Every field is class security.
 */
export interface AccessLogEntryRow {
  id?: string;
  time?: string;
  writer?: string;
  actingUser?: string;
  requestId?: string;
  // ai-query: F-019 CR-F019-02, one entry per question asked of the assistant.
  action?: "read" | "export" | "create" | "edit" | "archive" | "approve" | "scope-change" | "settings-change" | "log-read" | "job-action" | "repair" | "ai-query";
  outcome?: "allowed" | "refused" | "failed" | "gap";
  receipt?: "role" | "action" | "scope" | "sensitivity" | "field";
  recordTable?: string;
  /** At most 100 ids, newline-separated (R-04). */
  recordIds?: string;
  recordCount?: number;
  partNumber?: number;
  partCount?: number;
  fieldNames?: string;
  settingKey?: string;
  /** F-034 CR-05: the values of a configuration or totals change, cut at 4,000 characters (data-model 8). */
  oldValue?: string;
  newValue?: string;
  oldValueHash?: string;
  newValueHash?: string;
  oldScope?: Scope;
  newScope?: Scope;
  oldSensitivity?: Sensitivity;
  newSensitivity?: Sensitivity;
  childrenReset?: number;
  linksReset?: number;
  documentsHeld?: number;
  queryRecord?: string;
  queryFrom?: string;
  queryTo?: string;
  entriesReturned?: number;
  detail?: string;
  page?: number;
}

/** A Document held mid-move until F-007 moves it (F-006 data-model section 13, DEC-F006-21). */
export interface IncompleteMoveRow {
  id?: string;
  documentId?: string;
  fromScope?: Scope;
  fromSensitivity?: Sensitivity;
  toScope?: "network" | "retail-facing";
  toSensitivity?: Sensitivity;
  requestId?: string;
  state?: "held" | "completed";
}

/** The table a record belongs to, by the name of its schema file. */
export interface TableTypes {
  "stakeholder-group": StakeholderGroup;
  organisation: Organisation;
  person: Person;
  role: Role;
  interaction: Interaction;
  link: Link;
  issue: Issue;
  position: Position;
  "position-version": PositionVersion;
  "issue-interaction": IssueInteraction;
  "watch-item": WatchItem;
  "watch-item-issue": WatchItemIssue;
  "watch-decision": WatchDecision;
  "watch-receipt": WatchReceipt;
  "watch-read-position": WatchReadPosition;
  "position-return": PositionReturn;
  commitment: Commitment;
  "commitment-history": CommitmentHistory;
  activity: Activity;
  follow: Follow;
  mention: Mention;
  "noted-mark": NotedMark;
  notification: Notification;
  "notification-choice": NotificationChoice;
  risk: Risk;
  "risk-escalation": RiskEscalation;
  "escalation-event": EscalationEvent;
  "risk-relation": RiskRelation;
  document: Document;
  "document-link": DocumentLink;
  "document-history": DocumentHistory;
  "relationship-assignment": RelationshipAssignment;
  assessment: Assessment;
  "capture-item": CaptureItem;
  "briefing-pack": BriefingPack;
  "briefing-source": BriefingSource;
  "ai-suggestion": AiSuggestion;
  "knowledge-session": KnowledgeSession;
  "session-proposal": SessionProposal;
  "migration-batch": MigrationBatch;
  "migration-row": MigrationRow;
  topic: Topic;
  category: Category;
  "interaction-type": InteractionType;
  "rating-value": RatingValue;
  "measure-result": MeasureResult;
  "weekly-activity": WeeklyActivity;
  setting: Setting;
  "ai-field-mode": AiFieldMode;
  "elevation-request": ElevationRequestRow;
  "elevation-step": ElevationStepRow;
  "security-event-outbox": SecurityEventOutboxRow;
  "read-cursor": ReadCursorRow;
  "access-log-entry": AccessLogEntryRow;
  "incomplete-move": IncompleteMoveRow;
  "calendar-opt-in": CalendarOptIn;
  "calendar-read-point": CalendarReadPoint;
  "capture-rate": CaptureRate;
  "waiting-attachment": WaitingAttachment;
  "personal-view": PersonalViewRow;
  "digest-choice": DigestChoiceRow;
}

export type TableName = keyof TableTypes;

export const TABLE_NAMES = [
  "stakeholder-group", "organisation", "person", "role", "interaction", "link", "issue", "position",
  "position-version", "commitment", "risk", "document", "relationship-assignment", "assessment",
  "capture-item", "briefing-pack", "briefing-source", "ai-suggestion", "knowledge-session",
  "migration-batch", "migration-row", "topic", "category", "setting", "ai-field-mode",
  // F-034 CR-03: the two reference tables that replace the fixed lists of interaction types, status ratings and sentiments.
  "interaction-type", "rating-value",
  // F-023 CR-F023-01: three business tables that hang from a risk.
  "risk-escalation", "escalation-event", "risk-relation",
  // F-021 CR-F021-01 part C: one table that hangs from a commitment.
  "commitment-history",
  // F-024 CR-F024-01 part B: two tables that hang from a document.
  "document-link", "document-history",
  // F-027 CR-F027-01: a user's saved list filters.
  "personal-view",
  // F-031 CR-F031-02: a user's choice of weekly digest channel and day.
  "digest-choice",
  // F-033 CR-F033-01 part D: one table that hangs from a knowledge session.
  "session-proposal",
  // F-035 CR-F035-01: four tables that hang from a person, an organisation, an issue or a commitment.
  "activity", "follow", "mention", "noted-mark",
  // F-032 CR-F032-01: a notification hangs from the record it is about; a choice belongs to its user alone.
  "notification", "notification-choice",
  // F-022 CR-F022-11: the many-to-many relation between an issue and an interaction.
  "issue-interaction",
  // F-045 CR-F045-02: the five tables of the policy and consultation watch.
  "watch-item", "watch-item-issue", "watch-decision", "watch-receipt", "watch-read-position",
] as const satisfies readonly TableName[];

/**
 * F-022 CR-F022-11: the audited record of each return of a position version. It is written only inside the store's
 * change action and no signed-in user reads it, so it is not in `TABLE_NAMES` (nothing lists, searches or exports it).
 */
export const POSITION_RETURN_TABLE_NAMES = ["position-return"] as const satisfies readonly TableName[];

/** The four tables F-008 adds (CR-F008-03). They are not business records, so they are not in `TABLE_NAMES`. */
export const SECURITY_TABLE_NAMES = [
  "elevation-request", "elevation-step", "security-event-outbox", "read-cursor",
] as const satisfies readonly TableName[];

/** The four tables F-018 adds (CR-F018-01 C). They are one user's working rows, so they are not in `TABLE_NAMES`. */
export const CAPTURE_TABLE_NAMES = [
  "calendar-opt-in", "calendar-read-point", "capture-rate", "waiting-attachment",
] as const satisfies readonly TableName[];

/** The two tables F-034 adds for usage and manual results (CR-04). They are not business records, so they are not in `TABLE_NAMES`. */
export const ADMIN_TABLE_NAMES = ["measure-result", "weekly-activity"] as const satisfies readonly TableName[];

/** Every table the record store port knows: the business tables, the four security tables, F-018's four and F-034's two. */
export const ALL_TABLE_NAMES: readonly TableName[] = [...TABLE_NAMES, ...SECURITY_TABLE_NAMES, ...CAPTURE_TABLE_NAMES, ...ADMIN_TABLE_NAMES];

/**
 * The two tables F-006 adds (data-model sections 8 and 13). They are not in `ALL_TABLE_NAMES`: no user operation of
 * the port reads or writes them. The log is reached only through the service operations, and a held move only
 * through its Document.
 */
export const ACCESS_TABLE_NAMES = ["access-log-entry", "incomplete-move"] as const satisfies readonly TableName[];

/**
 * Lists the fields of one table and fails to compile if the list leaves out a field of the
 * type, or names one the type does not have. The test then compares the list with the schema.
 */
function fieldsOf<Record>() {
  return <const Fields extends readonly (keyof Record)[]>(
    fields: Fields & (Exclude<keyof Record, Fields[number]> extends never ? unknown : never),
  ): readonly string[] => fields as readonly string[];
}

const BASE_FIELDS = ["id", "scope", "sensitivity", "owningTeam", "state", "version", "createdOn", "modifiedOn"] as const;

export const TABLE_FIELDS: Record<TableName, readonly string[]> = {
  "stakeholder-group": fieldsOf<StakeholderGroup>()([...BASE_FIELDS, "name", "description", "parentGroup", "liveFromRelease", "active"]),
  organisation: fieldsOf<Organisation>()([...BASE_FIELDS, "responsiblePerson", "name", "group", "parentOrganisation", "organisationType", "status", "steward", "nextReviewDate", "lastRecertifiedOn", "source", "verified", "earlierName", "nameChangedOn"]),
  person: fieldsOf<Person>()([...BASE_FIELDS, "responsiblePerson", "givenName", "familyName", "fullName", "organisation", "positionTitle", "branch", "workEmail", "workPhone", "personType", "personStatus", "steward", "nextReviewDate", "lastRecertifiedOn", "source", "verified", "hubUser"]),
  role: fieldsOf<Role>()([...BASE_FIELDS, "name", "side", "description", "active", "order"]),
  interaction: fieldsOf<Interaction>()([...BASE_FIELDS, "responsiblePerson", "subject", "interactionType", "occurredAt", "sourceType", "sourceLink", "status", "confirmedOn", "summary", "decisions", "outcomes", "notes", "stakeholderViews", "sentiment", "removal", "sharedIdentity"]),
  link: fieldsOf<Link>()([...BASE_FIELDS, "person", "artefact", "linkType", "role", "roleSource", "linkDate"]),
  issue: fieldsOf<Issue>()([...BASE_FIELDS, "responsiblePerson", "title", "issueType", "category", "stateOfPlay", "description", "status", "steward"]),
  position: fieldsOf<Position>()([...BASE_FIELDS, "responsiblePerson", "title", "positionType", "issue", "currentApprovedVersion", "status", "approver", "nextReviewDate", "audience", "retiredBy", "retiredOn", "lastRecertifiedOn", "steward"]),
  "position-version": fieldsOf<PositionVersion>()([...BASE_FIELDS, "position", "versionNumber", "body", "proposedTitle", "proposedType", "proposedIssue", "status", "locked", "authors", "audience", "submittedBy", "submittedOn", "submittedFingerprint", "submissionNumber", "approvedBy", "approvedOn", "returnComment", "returnedBy", "returnedOn", "returnKind", "discardedBy", "discardedOn"]),
  "issue-interaction": fieldsOf<IssueInteraction>()([...BASE_FIELDS, "issue", "interaction"]),
  "watch-item": fieldsOf<WatchItem>()([...BASE_FIELDS, "responsiblePerson", "kind", "sourceId", "sourceItemId", "title", "organisationName", "publishedAt", "link", "opensAt", "closesAt", "questions", "paperLink", "paperTitle", "paperPublishedAt", "lastSeenAt"]),
  "watch-item-issue": fieldsOf<WatchItemIssue>()([...BASE_FIELDS, "watchItem", "issue", "linkSource", "linkedBy", "linkedOn", "removedBy", "removedOn"]),
  "watch-decision": fieldsOf<WatchDecision>()([...BASE_FIELDS, "watchItem", "targetKind", "target", "outcome", "decidedBy", "decidedOn", "link"]),
  "watch-receipt": fieldsOf<WatchReceipt>()([...BASE_FIELDS, "watchItem", "receiptId", "lodgedAt", "status", "lastCheckedAt", "recordedBy", "recordedOn", "statusStoredBy"]),
  "watch-read-position": fieldsOf<WatchReadPosition>()([...BASE_FIELDS, "sourceId", "feed", "since", "seenAtSince", "lastSuccessAt", "lastAttemptAt", "lastOutcome", "lastFailureCategory"]),
  "position-return": fieldsOf<PositionReturn>()([...BASE_FIELDS, "position", "positionVersion", "submissionNumber", "returnKind", "comment", "returnedBy", "returnedOn"]),
  commitment: fieldsOf<Commitment>()([...BASE_FIELDS, "responsiblePerson", "title", "madeBy", "description", "closureNote", "dueDate", "status", "sourceInteraction", "removal", "dueDateSetOn", "closedBy", "closedOn"]),
  "commitment-history": fieldsOf<CommitmentHistory>()([...BASE_FIELDS, "commitment", "field", "fromValue", "toValue", "closureNote", "actedBy", "actedOn"]),
  activity: fieldsOf<Activity>()([...BASE_FIELDS, "recordTable", "record", "change", "occurredOn", "actor", "actorName", "fieldNames", "newValue", "person", "ownerRole", "relatedTable", "related"]),
  follow: fieldsOf<Follow>()([...BASE_FIELDS, "follower", "recordTable", "record", "following", "since", "stoppedOn"]),
  mention: fieldsOf<Mention>()([...BASE_FIELDS, "mentionKey", "author", "authorName", "recipient", "recordTable", "record", "sentOn"]),
  "noted-mark": fieldsOf<NotedMark>()([...BASE_FIELDS, "notedBy", "itemAuthor", "itemKind", "itemId", "recordTable", "record", "noted", "notedOn"]),
  notification: fieldsOf<Notification>()([...BASE_FIELDS, "eventKey", "kind", "recordTable", "record", "recipient", "raisedBy", "raisedOn", "teamsAllowed", "teamsState", "notSentReason", "teamsSentOn", "readOn"]),
  "notification-choice": fieldsOf<NotificationChoice>()([...BASE_FIELDS, "user", "kind", "teams", "changedOn"]),
  risk: fieldsOf<Risk>()([...BASE_FIELDS, "responsiblePerson", "title", "category", "description", "actions", "likelihood", "consequence", "rating", "status", "escalated", "escalatedTo", "escalatedBy", "escalatedOn"]),
  "risk-escalation": fieldsOf<RiskEscalation>()([...BASE_FIELDS, "risk", "entryType", "level", "actedBy", "actedOn", "note"]),
  "escalation-event": fieldsOf<EscalationEvent>()([...BASE_FIELDS, "risk", "riskTitle", "riskRating", "level", "flaggedBy", "flaggedOn", "recipients", "notNotifiedCount"]),
  "risk-relation": fieldsOf<RiskRelation>()([...BASE_FIELDS, "risk", "relatedTable", "relatedRecord"]),
  document: fieldsOf<Document>()([...BASE_FIELDS, "responsiblePerson", "title", "url", "driveId", "driveItemId", "documentType", "sensitivityLabel", "documentDate", "parentTable", "parentRecord", "retentionLabel", "labelState", "fileName", "fileSize", "removal"]),
  "document-link": fieldsOf<DocumentLink>()([...BASE_FIELDS, "document", "linkedTable", "linkedRecord"]),
  "document-history": fieldsOf<DocumentHistory>()([...BASE_FIELDS, "document", "action", "field", "fromValue", "toValue", "linkedTable", "linkedRecord", "actedBy", "actedOn"]),
  "relationship-assignment": fieldsOf<RelationshipAssignment>()([...BASE_FIELDS, "stakeholder", "internalUser", "assignmentType", "start", "end"]),
  assessment: fieldsOf<Assessment>()([...BASE_FIELDS, "stakeholder", "statusRating", "sentiment", "power", "proximity", "interest", "urgency", "priorityScore", "comment", "assessedBy", "assessedOn"]),
  "capture-item": fieldsOf<CaptureItem>()([...BASE_FIELDS, "sourceType", "sourceReference", "sourceTitle", "sourceChangedAt", "proposedMatches", "proposedSummaryAndFields", "status", "user", "interaction", "sharedIdentity", "noteText", "aiProposal"]),
  "briefing-pack": fieldsOf<BriefingPack>()([...BASE_FIELDS, "subject", "timeFrame", "roleFilter", "status", "generatedBy", "generatedOn", "exportLink", "body"]),
  "briefing-source": fieldsOf<BriefingSource>()([...BASE_FIELDS, "briefingPack", "sourceRecord", "quotedLineReference"]),
  "ai-suggestion": fieldsOf<AiSuggestion>()([...BASE_FIELDS, "targetRecord", "field", "suggestedPerson", "suggestedValue", "sources", "action", "user", "time"]),
  "knowledge-session": fieldsOf<KnowledgeSession>()([...BASE_FIELDS, "participant", "facilitator", "date", "recordsProposed", "recordsConfirmed", "transcriptLink", "title", "heldOn", "status", "spotCheckBy", "spotCheckAt", "spotCheckNote"]),
  "session-proposal": fieldsOf<SessionProposal>()([...BASE_FIELDS, "knowledgeSession", "proposalKind", "proposedValues", "sourcePassage", "linkTo", "status", "decidedBy", "decidedAt", "createdRecord"]),
  "migration-batch": fieldsOf<MigrationBatch>()([...BASE_FIELDS, "source", "status", "templateCode", "fileKind", "sourceName", "startedBy", "rowCount", "discardedColumns", "signedOffBy", "signedOffAt", "reconciliation"]),
  "migration-row": fieldsOf<MigrationRow>()([...BASE_FIELDS, "migrationBatch", "status", "matchResult", "verified", "rowData", "rowNumber", "sourceKey", "checkResult", "exceptionReason", "outcome", "reason", "stewardAction", "stewardActionBy", "stewardActionAt", "stewardNote", "chosenOrganisation", "mergeTarget", "loadedRecord", "conflicts"]),
  topic: fieldsOf<Topic>()([...BASE_FIELDS, "name", "parent", "active"]),
  category: fieldsOf<Category>()([...BASE_FIELDS, "name", "parent", "active"]),
  "interaction-type": fieldsOf<InteractionType>()([...BASE_FIELDS, "code", "name", "internalOnly", "active"]),
  "rating-value": fieldsOf<RatingValue>()([...BASE_FIELDS, "scale", "code", "name", "order", "active"]),
  "measure-result": fieldsOf<MeasureResult>()([...BASE_FIELDS, "measure", "met", "checkedOn", "checkedBy", "note"]),
  "weekly-activity": fieldsOf<WeeklyActivity>()([...BASE_FIELDS, "weekStart", "user", "mark"]),
  setting: fieldsOf<Setting>()([...BASE_FIELDS, "key", "value", "description"]),
  "ai-field-mode": fieldsOf<AiFieldMode>()([...BASE_FIELDS, "table", "column", "mode", "approvedBy", "approvedOn", "privacySignOffSigner", "privacySignOffDate", "privacySignOffReference"]),
  "elevation-request": fieldsOf<ElevationRequestRow>()([...BASE_FIELDS, "requestId", "requesterId", "role", "scopesOpened", "levelsOpened", "reason", "requestedMinutes", "submittedAt"]),
  "elevation-step": fieldsOf<ElevationStepRow>()([...BASE_FIELDS, "stepId", "requestId", "step", "at", "actorId", "detailCode", "toolRequestId", "toolDecidedAt"]),
  "security-event-outbox": fieldsOf<SecurityEventOutboxRow>()([...BASE_FIELDS, "eventKey", "event", "status", "attempts", "nextAttemptAt", "lastErrorCategory"]),
  "read-cursor": fieldsOf<ReadCursorRow>()([...BASE_FIELDS, "feed", "cursor", "updatedAt"]),
  "access-log-entry": fieldsOf<AccessLogEntryRow>()([
    "id", "time", "writer", "actingUser", "requestId", "action", "outcome", "receipt", "recordTable", "recordIds",
    "recordCount", "partNumber", "partCount", "fieldNames", "settingKey", "oldValue", "newValue", "oldValueHash", "newValueHash", "oldScope",
    "newScope", "oldSensitivity", "newSensitivity", "childrenReset", "linksReset", "documentsHeld", "queryRecord",
    "queryFrom", "queryTo", "entriesReturned", "detail", "page",
  ]),
  "incomplete-move": fieldsOf<IncompleteMoveRow>()(["id", "documentId", "fromScope", "fromSensitivity", "toScope", "toSensitivity", "requestId", "state"]),
  "personal-view": fieldsOf<PersonalViewRow>()([...BASE_FIELDS, "responsiblePerson", "listId", "name", "filters", "chartColumn"]),
  "digest-choice": fieldsOf<DigestChoiceRow>()([...BASE_FIELDS, "user", "channel", "day"]),
  "calendar-opt-in": fieldsOf<CalendarOptIn>()([...BASE_FIELDS, "user", "decision", "decidedAt", "recordedBy", "decidedUnderAccess"]),
  "calendar-read-point": fieldsOf<CalendarReadPoint>()([...BASE_FIELDS, "user", "optIn", "readUpTo", "failedRuns"]),
  "capture-rate": fieldsOf<CaptureRate>()([...BASE_FIELDS, "user", "captureItem", "countedOn", "confirmed"]),
  "waiting-attachment": fieldsOf<WaitingAttachment>()([...BASE_FIELDS, "user", "interaction", "messageRef", "attachmentRef", "attachmentName", "hubDocumentId", "pendingFileKeys", "attachmentState", "attempts", "countedFailures", "nextAttemptAt", "delayAlerted", "labelAlerted"]),
};
