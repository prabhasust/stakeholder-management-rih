// CON-12 (connector-specifications.md): the Microsoft 365 audit log and the document labels.
// Convergence feedback 1 (OD-3, decisions 1 to 7): the audit read is the service's own (application permission).
// Every label call acts for the signed-in user and is handed that user's token by the backend-for-frontend.
// The two label lists are settings, so listing them reads the setting and calls nobody.
import type { SecurityEventType } from "./records";

export interface AuditWindow {
  start: string;
  end: string;
}

/** One audit record as the connector hands it over, with the tool's names already mapped to hub terms. */
export interface AuditRecord {
  id: string;
  at: string;
  operation: string;
  eventType: SecurityEventType;
  userId: string;
  objectId: string;
  sensitivityLabelId?: string;
  siteUrl?: string;
  /** Kept so a record maps back to the tool's form without loss (SIM-CON-07). */
  recordType?: string;
  service?: string;
}

export interface SensitivityLabelInfo {
  id: string;
  name: string;
}

export interface RetentionLabelInfo {
  id: string;
  displayName: string;
}

export interface DocumentRef {
  driveId: string;
  itemId: string;
}

export interface DocumentLabels {
  sensitivityLabelId: string | undefined;
  retentionLabelName: string | undefined;
}

/** What a caller wants applied to a document. At least one of the two labels is named. */
export interface LabelChange {
  sensitivityLabelId?: string;
  retentionLabelName?: string;
  /** Required by Microsoft to lower a sensitivity label. Text a person typed; never logged. */
  justificationText?: string;
}

/** The signed-in user the label call acts for. The token comes from the backend-for-frontend; it is never kept. */
export interface LabelCaller {
  userToken: string;
}

export interface AuditLabelsPort {
  readAuditEvents(window: AuditWindow): Promise<AuditRecord[]>;
  /** The configured list (a setting), in every mode. */
  listSensitivityLabels(): Promise<SensitivityLabelInfo[]>;
  /** The configured list (a setting), in every mode. */
  listRetentionLabels(): Promise<RetentionLabelInfo[]>;
  applyLabels(document: DocumentRef, change: LabelChange, caller: LabelCaller): Promise<void>;
  readLabels(document: DocumentRef, caller: LabelCaller): Promise<DocumentLabels>;
}
