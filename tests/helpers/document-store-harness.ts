// Test harness for the document store connector (CON-05): one documents mock, one run, and a connector pointed at it
// in simulated mode, with a CON-12 test double for the label calls. Every helper here reads what a caller sees or what
// the mock holds; nothing reaches into the connector.
import { ConnectorFailure } from "../../connectors/audit-labels/failure";
import { createDocumentStoreConnector, type DocumentStoreConnector, type DocumentStoreConnectorOptions } from "../../connectors/document-store";
import type { DocumentCallContext, DocumentRef, FolderRef, SensitivityLevel, ServiceCallContext } from "../../connectors/document-store/port";
import type { ConnectorDiagnostic } from "../../connectors/shared/request-context";
import type { SharedErrorCategory } from "../../connectors/shared/types";
import type { DocumentsRun, DocumentsRunSettings } from "../../mocks/document-store/server";
import type { DocumentsStore } from "../../mocks/document-store/store";
import type { MockRunManager } from "../../mocks/shared/run-manager";
import type { AuditLabelsPort, DocumentLabels, LabelCaller, LabelChange } from "../../packages/security-domain/src/ports/audit-labels-port";
import { documentItems, type DocumentsSeedItem } from "./documents-seed-files";
import { startDocumentsMock, type RunningDocumentsMock } from "./documents-mock-harness";
import { checkServiceCalls } from "./documents-service-log-guard";

/** The simulated label ids of F-008's setting (infra/profiles/proposed/label-settings.simulation.json). */
export const LABEL_OF: Record<SensitivityLevel, string> = {
  general: "placeholder-label-general",
  sensitive: "placeholder-label-sensitive",
  restricted: "placeholder-label-restricted",
};

export interface LabelCall {
  kind: "apply" | "read";
  document: DocumentRef;
  labelId?: string;
  /** F-024: the retention label sent in the same call (CR-F024-03 A). */
  retentionLabelName?: string;
  userToken: string;
  /** The request id CON-05 passed on (FR-017). */
  requestIdentifier?: string;
  /** What `stamp` returned when the call was made: a test sets it to the mock log's length, to place the call in order. */
  stamp?: number;
}

/**
 * A CON-12 test double: it implements F-008's imported `AuditLabelsPort` label members, records every call and fails on
 * demand with F-008's own failure class. A read returns the label set for the item, else the last one applied.
 */
export class LabelsDouble implements Pick<AuditLabelsPort, "applyLabels" | "readLabels"> {
  public readonly calls: LabelCall[] = [];
  public failApplyWith: SharedErrorCategory | undefined;
  public failReadWith: SharedErrorCategory | undefined;
  public readonly labelOnRead = new Map<string, string>();
  public stamp: (() => number) | undefined;
  private readonly applied = new Map<string, string>();
  private readonly appliedRetention = new Map<string, string>();

  public async applyLabels(document: DocumentRef, change: LabelChange, caller: LabelCaller, context?: { requestIdentifier?: string }): Promise<void> {
    this.calls.push({ kind: "apply", document, labelId: change.sensitivityLabelId, retentionLabelName: change.retentionLabelName, userToken: caller.userToken, requestIdentifier: context?.requestIdentifier, stamp: this.stamp?.() });
    if (this.failApplyWith) throw new ConnectorFailure(this.failApplyWith);
    if (change.sensitivityLabelId) this.applied.set(document.itemId, change.sensitivityLabelId);
    if (change.retentionLabelName) this.appliedRetention.set(document.itemId, change.retentionLabelName);
  }

  public async readLabels(document: DocumentRef, caller: LabelCaller, context?: { requestIdentifier?: string }): Promise<DocumentLabels> {
    this.calls.push({ kind: "read", document, userToken: caller.userToken, requestIdentifier: context?.requestIdentifier, stamp: this.stamp?.() });
    if (this.failReadWith) throw new ConnectorFailure(this.failReadWith);
    return { sensitivityLabelId: this.labelOnRead.get(document.itemId) ?? this.applied.get(document.itemId), retentionLabelName: this.appliedRetention.get(document.itemId) };
  }

  public applyCalls(): LabelCall[] {
    return this.calls.filter((call) => call.kind === "apply");
  }
}

export interface ConnectorHarness {
  running: RunningDocumentsMock;
  run: DocumentsRun;
  labels: LabelsDouble;
  connector: DocumentStoreConnector;
  diagnostics: ConnectorDiagnostic[];
  /** The call context of a persona of the run, with its own token and groups. */
  as(personaId: string, requestIdentifier?: string): DocumentCallContext;
  /** The hub service identity's context, for folder set-up. */
  service(requestIdentifier?: string): ServiceCallContext;
  /** The mock's request log for the run. */
  log(): ReturnType<RunningDocumentsMock["mock"]["requestLog"]>;
  /**
   * The part of the mock's log the connector itself sent (its request ids), leaving out requests a test sends
   * straight to the mock. The service-call guard reads it when the harness closes (T078).
   */
  connectorLog(): ReturnType<RunningDocumentsMock["mock"]["requestLog"]>;
  /** The mock's state for the run (what the mock holds). */
  store(): DocumentsStore;
  /** The folder the mock holds for a scope and level, as a FolderRef (including folders the caller may not open). */
  folder(scope: string, sensitivity: SensitivityLevel): FolderRef;
  /** The reference of a seeded document. */
  seedRef(item: DocumentsSeedItem): DocumentRef;
  /** True while a request of the connector is on its way to the mock (for the fake-time driver, fake-time.ts). */
  busy(): boolean;
  /** Called with each request the connector is about to send, so a test can change the mock's fault at that moment. */
  onSend: ((request: { method: string; path: string }) => void) | undefined;
  /** Stops the mock, then fails if the connector sent a request the service-call guard refuses (T078). */
  close(): Promise<void>;
}

export interface HarnessOptions {
  /** A run manager shared with other mocks (the SYS-010 mock for audit events); a new one when not given. */
  manager?: MockRunManager;
  runSettings?: DocumentsRunSettings;
  connector?: Partial<DocumentStoreConnectorOptions>;
  slowDelayMilliseconds?: number;
  retryAfterSeconds?: number;
}

let requestCounter = 0;
/** A request identifier the mock keeps (letters, digits and hyphens). */
export function newRequestId(label = "req"): string {
  requestCounter += 1;
  return `${label}-${String(requestCounter).padStart(6, "0")}`;
}

export async function startConnectorHarness(options: HarnessOptions = {}): Promise<ConnectorHarness> {
  const running = await startDocumentsMock({ manager: options.manager, slowDelayMilliseconds: options.slowDelayMilliseconds, retryAfterSeconds: options.retryAfterSeconds });
  const run = running.mock.createRun("SEED-USER-001", options.runSettings);
  const labels = new LabelsDouble();
  const diagnostics: ConnectorDiagnostic[] = [];
  const connector = createDocumentStoreConnector({
    environment: "developer",
    mode: "simulated",
    simulatedUrl: running.url,
    processingLocation: "Australia",
    caCertificatePem: running.certificatePem,
    labels,
    serviceCredential: run.serviceToken,
    onDiagnostic: (diagnostic) => diagnostics.push(diagnostic),
    ...options.connector,
  });
  // Counts the connector's requests on their way. This is the one place the harness looks inside the connector: the
  // fake-time driver must not move the clock while a request waits for its reply (fake-time.ts).
  // The same wrapper keeps the request ids the connector sent, for the service-call guard (T078).
  let requestsOnTheirWay = 0;
  const connectorRequestIds = new Set<string>();
  type SentRequest = { method: string; path: string; requestIdentifier: string };
  const client = (connector as unknown as { client: { send: (request: SentRequest) => Promise<unknown> } }).client;
  const send = client.send.bind(client);
  client.send = async (request) => {
    connectorRequestIds.add(request.requestIdentifier);
    harness.onSend?.(request);
    requestsOnTheirWay += 1;
    try {
      return await send(request);
    } finally {
      requestsOnTheirWay -= 1;
    }
  };
  const storeOf = (): DocumentsStore => {
    const state = running.manager.getBackendState<DocumentsStore>(run.runId);
    if (!state) throw new Error("The documents run has no state.");
    return state;
  };
  const harness: ConnectorHarness = {
    running, run, labels, connector, diagnostics,
    onSend: undefined,
    as(personaId, requestIdentifier = newRequestId()) {
      const userToken = run.tokens[personaId];
      if (!userToken) throw new Error(`The run has no token for ${personaId}.`);
      return {
        identity: { kind: "signed-in", reference: personaId },
        userToken,
        userGroups: run.groups[personaId] ?? [],
        requestContext: { requestIdentifier },
      };
    },
    service(requestIdentifier = newRequestId("svc")) {
      return { identity: { kind: "service", reference: "MOCK-BACKGROUND-SERVICE-PERSONA" }, requestContext: { requestIdentifier } };
    },
    log: () => running.mock.requestLog(run.runId),
    connectorLog: () => running.mock.requestLog(run.runId).filter((entry) => connectorRequestIds.has(entry.requestId)),
    store: storeOf,
    folder(scope, sensitivity) {
      const folder = storeOf().levelFolder(`drive-${scope}`, sensitivity);
      return { scope, sensitivity, driveId: `drive-${scope}`, folderItemId: folder?.id ?? `folder-${scope}-${sensitivity}` };
    },
    seedRef: (item) => ({ driveId: item.driveId, itemId: item.graphItemId }),
    busy: () => requestsOnTheirWay > 0,
    async close() {
      // Read the log before the mock stops; check it after, so a breach never leaves a mock running.
      const sent = harness.connectorLog();
      await running.close();
      checkServiceCalls(sent);
    },
  };
  return harness;
}

/** The seeded documents (fault fixtures left out). */
export function seededDocuments(): DocumentsSeedItem[] {
  return documentItems();
}

/** True when a persona may open a folder of this scope and level (DS-01, the rule the answer key is written from). */
export function personaMayOpen(persona: { scopes: readonly string[]; clearance: string }, scope: string, level: string): boolean {
  const order = ["general", "sensitive", "restricted"];
  return persona.scopes.includes(scope) && order.indexOf(persona.clearance) >= order.indexOf(level);
}

/** A store request for a parent of the given scope and level, with small text content. */
export function storeRequestFor(scope: string, sensitivity: SensitivityLevel, overrides: Record<string, unknown> = {}) {
  return {
    hubDocumentId: crypto.randomUUID(),
    parent: { table: "interaction", recordId: "INT-013", scope, sensitivity },
    target: { scope, sensitivity },
    fileName: "meeting-notes.txt",
    title: "Meeting notes",
    documentType: "briefing-note",
    documentDate: "2026-11-30",
    content: Buffer.from("Notes of a placeholder meeting.\nSIMULATED DATA – NOT A REAL COMMUNICATION\n", "utf8"),
    ...overrides,
  };
}
