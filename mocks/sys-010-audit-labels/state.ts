// What the audit and labels mock holds for one run (data-model.md, mock-specifications.md section 1).
// It is built from the SYS-010 seed when the run's first request arrives: the audit records and each document's labels,
// with dates re-based from whole-minute offsets to the run's time (SYN-SEED-03). Reset throws the state away, so the
// next request builds it again from the seed. This copies Microsoft Graph loosely and is not Microsoft's product.
import { rebaseSeedDates } from "../shared/seed-rebase";
import type { MockSeed } from "../shared/seed-loader";
import { isLowering, levelOfSensitivityLabel, type LabelSettings } from "../../packages/security-domain/src/labels/label-mapping";
import { mayBeSeenBy, visibleTo } from "./access-copy";

/** A retention label that exists in the simulated tenant and declares a record. It is on no list: the hub never applies it (decision 5). */
export const RECORD_DECLARING_RETENTION_LABEL = "placeholder-retention-record";

export type WireRecord = Record<string, unknown>;

export interface ReceivedField {
  field: string;
  dataClass: string;
  approved: boolean;
}

// Type aliases, not interfaces, so they fit the access copy's "any other field" shape.
type AuditRow = {
  id: string;
  createdAt: number;
  permittedViewers: readonly string[];
  /** The record as Graph returns it, with `createdDateTime` added when it is served. */
  wire: WireRecord;
};

type DocumentRow = {
  sensitivityLabelId: string | undefined;
  retentionLabelName: string | undefined;
  permittedViewers: readonly string[];
};

export interface AuditQuery {
  id: string;
  displayName: string;
  filterStartDateTime: string;
  filterEndDateTime: string;
  status: "succeeded";
}

// A type alias, not an interface, so it fits the re-basing helper's "any other field" shape.
type SeedRow = {
  itemId: string;
  kind?: string;
  dateOffset?: number;
  permittedViewers?: readonly string[];
  realInterfaceForm: WireRecord;
  mockSeedForm: WireRecord;
};

/** The classes SYS-010 may receive, as the integration catalogue lists them. */
const APPROVED_CLASSES = ["general", "security"];
// The paging marker is named through a constant because the secret scan reads quoted text after "token" as a credential.
const SKIP_TOKEN_FIELD = "$skiptoken";
/** The class of each field a call can carry (contract `x-data-class`). */
const FIELD_CLASSES: Record<string, string> = {
  displayName: "security",
  filterStartDateTime: "security",
  filterEndDateTime: "security",
  $top: "security",
  [SKIP_TOKEN_FIELD]: "security", // a paging marker, not a credential
  sensitivityLabelId: "general",
  assignmentMethod: "general",
  justificationText: "general",
  name: "general",
};

const isFixture = (row: SeedRow): boolean => row.mockSeedForm.faultFixtureId !== undefined;
const documentKey = (driveId: string, itemId: string): string => `${driveId}/${itemId}`;

export type AssignResult = "applied" | "justification_required" | "label_not_found" | "document_not_found";
export type RetentionResult = "applied" | "record_label" | "label_not_found" | "document_not_found";

export class AuditLabelsState {
  private readonly auditRows: AuditRow[] = [];
  /** The rows other mocks recorded in this run (F-007), also held in auditRows. */
  private readonly addedRows: AuditRow[] = [];
  private readonly documents = new Map<string, DocumentRow>();
  private readonly queries = new Map<string, AuditQuery>();
  private readonly fields = new Map<string, ReceivedField>();
  private duplicateFixture: WireRecord | undefined;
  private malformedFixture: WireRecord | undefined;
  private changes = 0;
  private assignCalls = 0;
  private nextQuery = 1;

  public readonly seedPackVersion: string;

  public constructor(seed: MockSeed, private readonly labels: LabelSettings, startedAt: Date) {
    this.seedPackVersion = seed.packVersion ?? "";
    const rows = rebaseSeedDates((seed.records ?? []) as readonly SeedRow[], startedAt);
    for (const row of rows) {
      if (isFixture(row)) {
        if (row.mockSeedForm.fault === "duplicate") this.duplicateFixture = row.realInterfaceForm;
        else this.malformedFixture = row.mockSeedForm;
      } else if (row.kind === "audit-event") {
        this.auditRows.push({
          id: String(row.realInterfaceForm.id),
          createdAt: Date.parse(row.date ?? ""),
          permittedViewers: row.permittedViewers ?? [],
          wire: row.realInterfaceForm,
        });
      } else if (row.kind === "document-labels") {
        const form = row.mockSeedForm as { driveId: string; itemId: string; sensitivityLabelId?: string; retentionLabelName?: string };
        this.documents.set(documentKey(form.driveId, form.itemId), {
          sensitivityLabelId: form.sensitivityLabelId,
          retentionLabelName: form.retentionLabelName,
          permittedViewers: row.permittedViewers ?? [],
        });
      }
    }
    this.auditRows.sort((a, b) => a.createdAt - b.createdAt);
  }

  // --- received fields (SIM-MCK-10) ---

  /** Notes each field name received, even in a call the mock then refuses, so a test can see an unapproved one. */
  public noteFields(names: readonly string[]): void {
    for (const raw of names) {
      const field = raw.slice(0, 64);
      const dataClass = FIELD_CLASSES[field] ?? "unknown";
      this.fields.set(field, { field, dataClass, approved: APPROVED_CLASSES.includes(dataClass) });
    }
  }

  public listReceivedFields(): ReceivedField[] {
    return [...this.fields.values()];
  }

  // --- audit ---

  public createQuery(displayName: string, start: string, end: string): AuditQuery {
    const query: AuditQuery = {
      id: `query-${String(this.nextQuery).padStart(4, "0")}`,
      displayName,
      filterStartDateTime: start,
      filterEndDateTime: end,
      status: "succeeded",
    };
    this.nextQuery += 1;
    this.queries.set(query.id, query);
    return structuredClone(query);
  }

  public getQuery(id: string): AuditQuery | undefined {
    const query = this.queries.get(id);
    return query ? structuredClone(query) : undefined;
  }

  /** The records of a query that this persona may see, oldest first, as Graph returns them. */
  public recordsOf(query: AuditQuery, personaId: string): WireRecord[] {
    const start = Date.parse(query.filterStartDateTime);
    const end = Date.parse(query.filterEndDateTime);
    return visibleTo(this.auditRows, personaId)
      .filter((row) => row.createdAt >= start && row.createdAt <= end)
      .map((row) => ({ ...structuredClone(row.wire), createdDateTime: new Date(row.createdAt).toISOString() }));
  }

  /** The record a duplicate-mode reply repeats: the fixture, which carries the same id as a record the persona sees, served with its time. */
  public duplicateOf(records: readonly WireRecord[]): WireRecord | undefined {
    const fixture = this.duplicateFixture;
    const original = records.find((record) => record.id === fixture?.id);
    return fixture && original ? structuredClone(original) : undefined;
  }

  /** The malformed record a bad-data reply holds: the fixture as the seed gives it. */
  public malformedRecord(): WireRecord | undefined {
    return this.malformedFixture ? structuredClone(this.malformedFixture) : undefined;
  }

  public auditRecordCount(): number {
    return this.auditRows.length;
  }

  /**
   * F-007 (DEC-F007-18): adds an audit event another mock recorded for this run, as SharePoint feeds the Microsoft 365
   * audit log. It joins the seeded rows, so the audit query returns it; a reset drops it with the rest of the state.
   */
  public appendAuditEvent(wire: WireRecord, createdAt: number, permittedViewers: readonly string[]): void {
    const row: AuditRow = { id: String(wire.id), createdAt, permittedViewers, wire: structuredClone(wire) };
    this.auditRows.push(row);
    this.addedRows.push(row);
    // Kept oldest first, as the constructor leaves them; sort is stable, so equal times keep their order.
    this.auditRows.sort((a, b) => a.createdAt - b.createdAt);
  }

  /** The events added since the run's state was built, oldest first, each as Graph returns it. */
  public addedAuditEvents(): Array<{ record: WireRecord; permittedViewers: readonly string[] }> {
    return this.addedRows.map((row) => ({
      record: { ...structuredClone(row.wire), createdDateTime: new Date(row.createdAt).toISOString() },
      permittedViewers: row.permittedViewers,
    }));
  }

  // --- labels ---

  /**
   * F-007 (T099): learns a document another mock made during this run, with no label yet, so a label call on it is
   * answered as SharePoint would. A document the store already holds is left as it is; a reset drops the new ones.
   */
  public addRunCreatedDocument(driveId: string, itemId: string, permittedViewers: readonly string[]): void {
    const key = documentKey(driveId, itemId);
    if (this.documents.has(key)) return;
    this.documents.set(key, { sensitivityLabelId: undefined, retentionLabelName: undefined, permittedViewers });
  }

  /** The document, or undefined when the mock holds none or this persona may not see it: both read as "not found" (D-LBL). */
  private documentFor(driveId: string, itemId: string, personaId: string): DocumentRow | undefined {
    const document = this.documents.get(documentKey(driveId, itemId));
    return document && mayBeSeenBy(document, personaId) ? document : undefined;
  }

  public sensitivityLabelsOf(driveId: string, itemId: string, personaId: string): string[] | undefined {
    const document = this.documentFor(driveId, itemId, personaId);
    if (!document) return undefined;
    return document.sensitivityLabelId === undefined ? [] : [document.sensitivityLabelId];
  }

  public retentionLabelOf(driveId: string, itemId: string, personaId: string): { found: false } | { found: true; name: string | undefined } {
    const document = this.documentFor(driveId, itemId, personaId);
    return document ? { found: true, name: document.retentionLabelName } : { found: false };
  }

  /** The metered call: counted as soon as it is received (decision 4), then checked. */
  public countAssignCall(): void {
    this.assignCalls += 1;
  }

  public assign(driveId: string, itemId: string, personaId: string, labelId: string, justificationText: string | undefined): AssignResult {
    const document = this.documentFor(driveId, itemId, personaId);
    if (!document) return "document_not_found";
    if (levelOfSensitivityLabel(this.labels, labelId) === undefined) return "label_not_found";
    const lowering = document.sensitivityLabelId !== undefined && isLowering(this.labels, document.sensitivityLabelId, labelId);
    if (lowering && (justificationText === undefined || justificationText.trim() === "")) return "justification_required";
    document.sensitivityLabelId = labelId;
    this.changes += 1;
    return "applied";
  }

  public setRetention(driveId: string, itemId: string, personaId: string, name: string): RetentionResult {
    const document = this.documentFor(driveId, itemId, personaId);
    if (!document) return "document_not_found";
    // Graph needs Sites.FullControl.All to change a label that declares a record, and the hub never holds it (decision 5).
    if (name === RECORD_DECLARING_RETENTION_LABEL) return "record_label";
    if (!this.labels.retentionLabels.some((label) => label.displayName === name)) return "label_not_found";
    document.retentionLabelName = name;
    this.changes += 1;
    return "applied";
  }

  public configuredLabels(): { sensitivityLabels: Array<{ id: string; name: string }>; retentionLabels: Array<{ id: string; displayName: string }> } {
    return {
      sensitivityLabels: this.labels.sensitivityLabels.map((label) => ({ id: label.id, name: label.name })),
      retentionLabels: this.labels.retentionLabels.map((label) => ({ ...label })),
    };
  }

  // --- the status page ---

  public labelChanges(): number {
    return this.changes;
  }

  public labelAssignCalls(): number {
    return this.assignCalls;
  }

  public monthlyLabelCallCap(): number {
    return this.labels.monthlyLabelCallCap;
  }
}
