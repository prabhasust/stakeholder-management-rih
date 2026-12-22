// F-006's access services for a backend started on a developer workstation in simulated mode (T120; FR-011,
// quickstart §4). It lives in scripts/, not services/, because it reads the records mock's run: product code never
// imports a mock. Constitution 1.2.0 P6: the store is called as the signed-in user, with that user's own mock token;
// the backend service identity is used for two things only, writing access log entries and the count-only query of
// the impact preview. Outside simulated mode nothing is built, so every F-006 route answers 503 (fail closed). The
// sandbox token source, the on-behalf-of exchange, is not built here (implementation-notes round 4 item 9).
import { randomUUID } from "node:crypto";
import { AUDIT_LABELS_LIMITS, AuditLabelsConnector } from "../connectors/audit-labels";
import { createDocumentStoreConnector, type DocumentLabelsPort } from "../connectors/document-store";
import { createOutlookCalendarConnector } from "../connectors/outlook-calendar";
import { createExcelWorkbooksConnector } from "../connectors/excel-workbooks";
import { createOnenoteNotesConnector } from "../connectors/onenote-notes";
import { createOutlookMailConnector } from "../connectors/outlook-mail";
import type { ConnectorDiagnostic } from "../connectors/shared/request-context";
import { createAiLogWriterCallContext, createServiceCallContext } from "../connectors/record-store/port";
import { RecordStoreConnector } from "../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS, type RecordStoreConnectorSettings } from "../connectors/record-store/settings";
import { seededUsers } from "../data/synthetic/seeded-users";
import type { StartedDocumentsMock } from "./simulated-assistant-services";
import type { OutlookCalendarMock } from "../mocks/outlook-calendar/server";
import type { OutlookMailMock } from "../mocks/outlook-mail/server";
import type { ExcelWorkbooksMock } from "../mocks/excel-workbooks/server";
import type { OnenoteNotesMock } from "../mocks/onenote-notes/server";
import type { RecordStoreRun } from "../mocks/record-store/server";
import { loadSimulationLabelSettings } from "../mocks/sys-010-audit-labels";
import { createAccessLog } from "../services/bff/src/access/access-log";
import { createOutboxSecurityEventSender } from "../services/bff/src/access/security-event-outbox-sender";
import { sendAccessEvents } from "../services/bff/src/access/security-events";
import type { BackendAccessServices } from "../services/bff/src/api/me-access-route";
import type { EnvironmentProfile } from "../services/bff/src/config/environment-profile";
import { createDocumentsGateway } from "../services/bff/src/documents/documents-gateway";
import type { SourceGateways } from "../services/bff/src/interactions/source-gateways";
import { createCalendarGateway } from "../services/bff/src/outlook/calendar-gateway";
import { createWorkbooksGateway, type UserWorkbooks } from "../services/bff/src/exports/workbooks-gateway";
import { createNotesGateway, type UserNotes } from "../services/bff/src/onenote/notes-gateway";
import { createMailGateway } from "../services/bff/src/outlook/mail-gateway";
import { createRecordsGateway } from "../services/bff/src/records/records-gateway";
import { createInMemorySecurityEventOutbox } from "../tests/support/in-memory-elevation-store";

/** The backend's own reference for its service identity, as the access log names it. */
const SERVICE_IDENTITY_REFERENCE = "BFF-SERVICE-IDENTITY";
/** The AI log writer's reference, as logs name it. */
const AI_LOG_WRITER_REFERENCE = "ai-suggestion-log-writer";

/** What the start knows about the records mock it started. */
export interface StartedRecordsMock {
  baseUrl: string;
  /** The mock's throw-away certificate: CON-08 trusts this one server and nothing else. */
  certificatePem: string;
  /**
   * The run made at start: one token per seeded hub user, and the backend service persona's token. F-014 adds the
   * directory sync identity's token, read only by the internal-people sync (IPS-03).
   */
  run: Pick<RecordStoreRun, "tokens" | "serviceToken" | "directorySyncToken" | "reminderCheckToken" | "aiLogWriterToken" | "notificationJobToken" | "policyWatchToken">;
}

/** One started Outlook mock (F-017): the mock, its run, one delegated token per seeded hub user, and its address. */
export interface StartedOutlookMock<Mock> {
  mock: Mock;
  runId: string;
  tokens: Record<string, string>;
  /** The Graph base address, ending in `/v1.0`. */
  baseUrl: string;
  /** The mock's throw-away certificate: the Outlook connectors trust this one server and nothing else. */
  certificatePem: string;
}

/** What the start knows about the two Outlook mocks it started (F-017 T019). */
export interface StartedOutlookMocks {
  mail: StartedOutlookMock<OutlookMailMock>;
  calendar: StartedOutlookMock<OutlookCalendarMock>;
}

/** What the start knows about the notes mock (SYS-005) and the workbooks mock (SYS-022) it started (F-033 T032). */
export interface StartedNotesWorkbooksMocks {
  notes: StartedOutlookMock<OnenoteNotesMock>;
  workbooks: StartedOutlookMock<ExcelWorkbooksMock>;
}

/**
 * F-033: the notes and workbooks gateways on the two mocks. Each reads as the signed-in user, with that user's own run
 * token on its mock; a user the run holds no token for gets none, and the connector refuses the call before any request.
 */
function createSimulatedNotes(mock: StartedNotesWorkbooksMocks["notes"], onDiagnostic?: ConnectorDiagnosticSink): (claims: { oid: string }, requestId: string) => UserNotes {
  const notes = createNotesGateway(
    createOnenoteNotesConnector({
      environment: "developer", mode: "simulated", simulatedUrl: mock.baseUrl, processingLocation: "Australia",
      caCertificatePem: mock.certificatePem, onDiagnostic: onDiagnostic && ((diagnostic) => onDiagnostic("onenote-notes-connector", diagnostic)),
    }),
    (claims) => (Object.hasOwn(mock.tokens, claims.oid) ? mock.tokens[claims.oid] : undefined),
  );
  return (claims, requestId) => notes.forUser({ reference: claims.oid, token: "" }, requestId);
}

function createSimulatedWorkbooks(mock: StartedNotesWorkbooksMocks["workbooks"], onDiagnostic?: ConnectorDiagnosticSink): (claims: { oid: string }, requestId: string) => UserWorkbooks {
  const workbooks = createWorkbooksGateway(
    createExcelWorkbooksConnector({
      environment: "developer", mode: "simulated", simulatedUrl: mock.baseUrl, processingLocation: "Australia",
      caCertificatePem: mock.certificatePem, onDiagnostic: onDiagnostic && ((diagnostic) => onDiagnostic("excel-workbooks-connector", diagnostic)),
    }),
    // A user the run holds no token for gets none, and the connector refuses the call before any request.
    (claims) => (Object.hasOwn(mock.tokens, claims.oid) ? mock.tokens[claims.oid] : undefined),
    "simulated",
  );
  return (claims, requestId) => workbooks.forUser({ reference: claims.oid, token: "" }, requestId);
}

/** Where a connector's one payload-free diagnostic per call goes, with the connector's name (F-033 FR-041, FR-042). */
export type ConnectorDiagnosticSink = (source: "onenote-notes-connector" | "excel-workbooks-connector", diagnostic: ConnectorDiagnostic) => void;

export function createSimulatedNotesWorkbooksGateways(mocks: StartedNotesWorkbooksMocks, onDiagnostic?: ConnectorDiagnosticSink): {
  workbooksFor: (claims: { oid: string }, requestId: string) => UserWorkbooks;
  notesFor: (claims: { oid: string }, requestId: string) => UserNotes;
} {
  return { workbooksFor: createSimulatedWorkbooks(mocks.workbooks, onDiagnostic), notesFor: createSimulatedNotes(mocks.notes, onDiagnostic) };
}

/** The mocks "View source" reads through; both are needed or the source doors answer 503. */
export interface StartedSourceMocks {
  /** F-018: with the calendar mock too, capture can read a meeting; without it, it reads none. */
  outlook: Pick<StartedOutlookMocks, "mail"> & Partial<Pick<StartedOutlookMocks, "calendar">>;
  /** The one documents mock the start made, whose run holds a token per seeded hub user. */
  documents: StartedDocumentsMock;
  /** F-018: with a labels run, a file can be stored and labelled; without it, capture stores none. */
  labels?: StartedLabelsRun;
}

/** The audit and labels mock's run (CON-12). */
export interface StartedLabelsRun {
  runId: string;
  /** The mock's address on this computer, ending in `/m365`. */
  address: string;
  /** The run's one mock credential. */
  bearer: string;
}

/** The token a signed-in user's mail or calendar call carries in simulated mode, and the mock-only kind header. */
export interface OutlookMockTokens {
  /** Always `delegated`: the user's own access, never an application-wide one (DEC-F017-16, MS-03). */
  tokenKind: "delegated";
  mailTokenFor(claims: { oid: string }): string | undefined;
  calendarTokenFor(claims: { oid: string }): string | undefined;
}

/**
 * F-017 (DEC-F017-16): maps the F-004 token's `oid`, which is the seeded hub user id, to that user's own mail and
 * calendar mock run token. A user with no token gets none, so the call fails closed. Undefined outside simulated mode,
 * so no mock token can reach a sandbox or client service.
 */
export function createSimulatedOutlookTokens(mode: EnvironmentProfile["mode"], outlook: StartedOutlookMocks): OutlookMockTokens | undefined {
  if (mode !== "simulated") return undefined;
  return {
    tokenKind: "delegated",
    // Own entries only: an `oid` such as `constructor` must find no token, not an inherited value.
    mailTokenFor: (claims) => (Object.hasOwn(outlook.mail.tokens, claims.oid) ? outlook.mail.tokens[claims.oid] : undefined),
    calendarTokenFor: (claims) => (Object.hasOwn(outlook.calendar.tokens, claims.oid) ? outlook.calendar.tokens[claims.oid] : undefined),
  };
}

/**
 * The labels port CON-05 is built with. "View source" only reads a document's details, so it never applies a label; a
 * read says no label is set, and an apply is refused outright rather than quietly done.
 */
const READ_ONLY_LABELS: DocumentLabelsPort = {
  readLabels: async () => ({ sensitivityLabelId: undefined, retentionLabelName: undefined }),
  applyLabels: async () => { throw new Error("The source reads never apply a label."); },
};

/**
 * F-016: the mail and documents gateways "View source" reads through, in simulated mode. Mail is the user's own
 * mailbox on the mail mock, with the user's own run token; documents are read with the user's own token on the
 * documents mock, and the gateway checks every folder against the user's confirmed groups first. A user with no token
 * on the documents mock gets no gateway, so the call fails closed. No calendar connector is built (DEC-F016-09).
 */
function createSimulatedSourceGateways(mocks: StartedSourceMocks, access: Pick<BackendAccessServices, "gateway">, recordsTokens: Record<string, string>): SourceGateways {
  const mail = createMailGateway(
    createOutlookMailConnector({
      environment: "developer", mode: "simulated", simulatedUrl: mocks.outlook.mail.baseUrl, processingLocation: "Australia",
      caCertificatePem: mocks.outlook.mail.certificatePem,
    }),
    (claims) => (Object.hasOwn(mocks.outlook.mail.tokens, claims.oid) ? mocks.outlook.mail.tokens[claims.oid] : undefined),
  );
  return {
    mailFor: (claims, requestId) => mail.forUser({ reference: claims.oid, token: "" }, requestId),
    documentsFor: createSimulatedDocuments(mocks.documents, access, recordsTokens, READ_ONLY_LABELS),
  };
}

/** The documents gateway as one signed-in user, on the documents mock. */
function createSimulatedDocuments(
  mock: StartedDocumentsMock, access: Pick<BackendAccessServices, "gateway">, recordsTokens: Record<string, string>,
  labels: DocumentLabelsPort,
): SourceGateways["documentsFor"] {
  const documents = createDocumentsGateway({
    documents: createDocumentStoreConnector({
      environment: "developer", mode: "simulated", simulatedUrl: mock.url, processingLocation: "Australia",
      caCertificatePem: mock.certificatePem, labels,
    }),
    records: access.gateway,
    // Nothing built here moves a document, so there is no event to send and no move to hold.
    sendSecurityEvent: () => undefined,
    raiseAlert: () => undefined,
  });
  return (claims, requestId) => {
    const { tokens } = mock.run;
    // Own entries only: an `oid` such as `constructor` must find no token.
    if (!Object.hasOwn(tokens, claims.oid)) return undefined;
    return documents.forUser({
      reference: claims.oid, token: tokens[claims.oid], recordsToken: recordsTokens[claims.oid],
      groups: claims.groups ?? [], confirmedGroups: claims.groups ?? [],
    }, requestId);
  };
}

/**
 * F-018: CON-12 as CON-05 uses it to label a stored file. The labels mock knows one credential per run, not one per
 * user, so the user's documents token is replaced by the run's. A real service takes the user's own token.
 */
function labelsConnectorOf(run: StartedLabelsRun): AuditLabelsConnector {
  return new AuditLabelsConnector({
    address: run.address, bearer: run.bearer, environment: "developer", mode: "simulated",
    limits: { ...AUDIT_LABELS_LIMITS, processingLocation: "Australia" }, clock: { now: () => new Date() },
    labels: loadSimulationLabelSettings(),
  });
}

/** F-024: F-008's retention label list, as CON-12 gives it out. It is a setting; the labels service is not asked. */
function createRetentionLabelNames(run: StartedLabelsRun): NonNullable<BackendAccessServices["retentionLabelNames"]> {
  const connector = labelsConnectorOf(run);
  return async () => (await connector.listRetentionLabels()).map((label) => label.displayName);
}

function createSimulatedLabels(run: StartedLabelsRun): DocumentLabelsPort {
  const connector = labelsConnectorOf(run);
  const caller = { userToken: run.bearer };
  return {
    applyLabels: (document, change, _caller, context) => connector.applyLabels(document, change, caller, context),
    readLabels: (document, _caller, context) => connector.readLabels(document, caller, context),
  };
}

/**
 * F-018: the signed-in user's own calendar on the calendar mock, with the user's own run token. A user with no token
 * gets an empty one, which the connector refuses before any request. Capture sets up no subscription, so the
 * notification address the connector requires is never used.
 */
function createSimulatedCalendar(mock: StartedOutlookMocks["calendar"]): NonNullable<BackendAccessServices["calendarFor"]> {
  const calendar = createCalendarGateway(
    createOutlookCalendarConnector({
      environment: "developer", mode: "simulated", simulatedUrl: mock.baseUrl, processingLocation: "Australia",
      caCertificatePem: mock.certificatePem, notificationAddress: "https://127.0.0.1/no-notifications",
    }),
    (claims) => (Object.hasOwn(mock.tokens, claims.oid) ? mock.tokens[claims.oid] : undefined),
  );
  return (claims, requestId) => calendar.forUser({ reference: claims.oid, token: "" }, requestId);
}

/**
 * Builds the backend's access services over the records mock. Returns undefined for any mode other than
 * `simulated`, so nothing that holds a mock token can reach a sandbox or client backend.
 */
export function createSimulatedAccessServices(
  mode: EnvironmentProfile["mode"],
  records: StartedRecordsMock,
  /** F-013 (FR-033): where CON-08's one payload-free diagnostic per call goes; nothing is written when absent. */
  onDiagnostic?: RecordStoreConnectorSettings["onDiagnostic"],
  /** F-016: the mail and documents mocks "View source" reads; without them the source doors answer 503. */
  sourceMocks?: StartedSourceMocks,
  /** F-033: the workbooks mock the S&E master spreadsheet stage reads; without it a workbook stage answers 503. */
  workbooksMock?: StartedNotesWorkbooksMocks["workbooks"],
  /** F-033: the notes mock the OneNote import reads; without it the notebook doors answer 503. */
  notesMock?: StartedNotesWorkbooksMocks["notes"],
  /** F-033: where the notes and workbooks connectors' diagnostics go; nothing is written when absent. */
  onConnectorDiagnostic?: ConnectorDiagnosticSink,
): BackendAccessServices | undefined {
  if (mode !== "simulated") return undefined;
  const connector = new RecordStoreConnector({
    ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: records.baseUrl, caCertificatePem: records.certificatePem, onDiagnostic,
  });
  // A log append carries its entry's request id (T102); a count gets a new one.
  const serviceContext = (requestId: string = randomUUID()) =>
    createServiceCallContext(SERVICE_IDENTITY_REFERENCE, records.run.serviceToken, { requestIdentifier: requestId });
  // ASSUMPTION: in this start the security events are queued in an outbox held in this process. F-008's dispatcher
  // and its SYS-011 mock are started by the simulation start, not by this one, so nothing sends them on.
  const eventSender = createOutboxSecurityEventSender(createInMemorySecurityEventOutbox(), { now: () => new Date() });
  const gateway = createRecordsGateway(connector);
  return {
    gateway,
    // The signed-in user's own token: the run's mock token for that user, or none, and then the request fails closed.
    storeTokenFor: (claims) => records.run.tokens[claims.oid],
    accessLog: createAccessLog({ store: connector, serviceContext, newId: randomUUID }),
    sendEvents: (facts) => sendAccessEvents({
      sender: eventSender, clock: { now: () => new Date() }, writeDiagnostic: (line) => { process.stdout.write(`${line}\n`); },
    }, facts),
    countRecords: (table, cell) => connector.countRecords(serviceContext(), table, cell),
    // F-034: the usage report's count-only reads carry the door call's request id; a mark gets a new one.
    countWhere: (table, query, requestId) => connector.countRecords(serviceContext(requestId), table, query),
    markWeeklyActivity: (mark) => connector.markWeeklyActivity(serviceContext(), mark),
    // In simulated mode the impact preview counts the seeded hub users (me-access-route.ts `impactUsers`).
    impactUsers: seededUsers().map((user) => ({ groupIds: user.groupIds })),
    scopeChanges: connector,
    accessLogEntries: connector,
    // F-014: the hierarchy queries and change sets, as the signed-in user (CR-F014-01).
    registerStore: connector,
    // F-022: the three position actions, as the signed-in user (CR-F022-03).
    positionStore: connector,
    // F-020: the AI log writer's own token, for the proposal rows only.
    aiLogWriter: {
      port: connector,
      contextFor: (requestId) => createAiLogWriterCallContext(AI_LOG_WRITER_REFERENCE, records.run.aiLogWriterToken, { requestIdentifier: requestId }),
    },
    ...(sourceMocks === undefined ? {} : { sources: createSimulatedSourceGateways(sourceMocks, { gateway }, records.run.tokens) }),
    ...(sourceMocks?.labels === undefined ? {} : {
      documentStoreFor: createSimulatedDocuments(sourceMocks.documents, { gateway }, records.run.tokens, createSimulatedLabels(sourceMocks.labels)),
      retentionLabelNames: createRetentionLabelNames(sourceMocks.labels),
    }),
    ...(sourceMocks?.outlook.calendar === undefined ? {} : { calendarFor: createSimulatedCalendar(sourceMocks.outlook.calendar) }),
    ...(workbooksMock === undefined ? {} : { workbooksFor: createSimulatedWorkbooks(workbooksMock, onConnectorDiagnostic) }),
    ...(notesMock === undefined ? {} : { notesFor: createSimulatedNotes(notesMock, onConnectorDiagnostic) }),
  };
}
