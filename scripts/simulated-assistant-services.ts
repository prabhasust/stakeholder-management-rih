// F-019: the assistant mock for a system started on a developer workstation or a CI runner, in simulated mode only
// (FR-027, SIM-MCK-14). It lives in scripts/, not services/, because it starts and reads a mock: product code never
// imports a mock (T-MCK-09). The mock trusts the identity mock's own run keys (AST-01), so the user's token for the
// assistant is a mock JWT signed by the identity mock; there is no on-behalf-of exchange in simulated mode.
// T022: it also builds what the backend's ask route needs in simulated mode: CON-11 pointed at the mock, the user's
// assistant token, and F-007's documents gateway over the documents mock for a document source's details.
import type { IdentityMockServer } from "../mocks/identity/identity-mock-server";
import { createAssistantMock, type AssistantMock } from "../mocks/assistant/server";
import { identityOfIdentityMock, type AssistantIdentity, type AssistantTokenOptions } from "../mocks/assistant/tokens";
import type { DocumentsMock, DocumentsRun } from "../mocks/document-store/server";
import type { MockRunManager } from "../mocks/shared/run-manager";
import { createAssistantConnector } from "../connectors/assistant";
import type { AssistantVariables } from "../connectors/assistant/settings";
import { createDocumentStoreConnector, type DocumentLabelsPort } from "../connectors/document-store";
import type { EnvironmentProfile } from "../services/bff/src/config/environment-profile";
import type { BackendAccessServices } from "../services/bff/src/api/me-access-route";
import type { AssistantServices } from "../services/bff/src/assistant/ask-route";
import { createDocumentsGateway } from "../services/bff/src/documents/documents-gateway";

/** What the start knows about the assistant mock it started. */
export interface StartedAssistantMock {
  mock: AssistantMock;
  runId: string;
  url: string;
  certificatePem: string;
  /** The run credential CON-11 sends in `x-srih-mock-run` (CON11_MOCK_RUN_CREDENTIAL). Never printed. */
  runCredential: string;
  /** Signs the user's token for the assistant, as the identity mock. */
  identity: AssistantIdentity;
  close(): Promise<void>;
}

/** What the start knows about the documents mock: its address, certificate and the run made with hub-user tokens. */
export interface StartedDocumentsMock {
  url: string;
  certificatePem: string;
  run: DocumentsRun;
  /** The mock itself, for the test helper's request log (F-016). */
  mock: DocumentsMock;
}

/**
 * Test harness only (F-019 T030; LS-08): what a fault test changes in the assistant part. The start refuses it
 * unless the test harness marker is set, so `npm run start:local` never uses it.
 */
export interface AssistantHarness {
  /** Extra CON11_* settings for CON-11: a shorter attempt limit (T-FLT-01) or another agent name (T-FLT-09). */
  connectorVariables?: AssistantVariables;
  /** The clock CON-11's breaker reads, so a test passes the 30,000 ms open period without waiting (T-FLT-05). */
  clock?: () => number;
  /** The mock's `throttled` Retry-After in seconds, read on each call (T-FLT-02). */
  retryAfterSeconds?: () => number;
  /** The options of the user's assistant token, read on each question: expired or without the permission (T-FLT-07). */
  tokenOptions?: () => AssistantTokenOptions | undefined;
  /** True: no assistant token for the user, as a failed on-behalf-of exchange gives; read on each question (T044). */
  withoutAssistantToken?: () => boolean;
}

/** Starts the assistant mock on the run manager every mock shares, with one run made from its seed. */
export async function startSimulatedAssistantMock(input: {
  manager: MockRunManager;
  identity: IdentityMockServer;
  identityUrl: string;
  port: number;
  harness?: AssistantHarness;
  /** The start's one simulated "now", shared with the Outlook mocks (F-020: a capture source is found by its moved time). */
  simulationNow?: Date;
}): Promise<StartedAssistantMock> {
  const identity = identityOfIdentityMock(input.identity, input.identityUrl);
  const mock = createAssistantMock({
    manager: input.manager, identity, retryAfterSeconds: input.harness?.retryAfterSeconds,
    // The Outlook mocks of this start move the seeded times by the same amount as this run does (system-definition.ts).
    matchMovedSourceTimes: input.simulationNow !== undefined,
  });
  // Making the run loads and checks the seed, so a seed of another pack version stops the start (AST-10).
  const run = mock.createRun(input.simulationNow);
  const listening = await mock.listen(input.port);
  return { mock, runId: run.runId, runCredential: run.runCredential, url: listening.url, certificatePem: listening.certificatePem, identity, close: listening.close };
}

/**
 * CON-12's labels are not wired into the local backend (F-008 owns them). A document read then shows its label
 * check as `unknown`, which the assistant does not use: only the document's title and folder are read.
 */
const LABELS_NOT_WIRED: DocumentLabelsPort = {
  async applyLabels() { throw new Error("CON-12 is not wired into the local backend."); },
  async readLabels() { throw new Error("CON-12 is not wired into the local backend."); },
};

/** Writes one payload-free connector diagnostic as a line of standard output, beside the backend's own log lines. */
const writeDiagnostic = (source: string) => (diagnostic: object) => {
  process.stdout.write(`${JSON.stringify({ source, ...diagnostic })}\n`);
};

/**
 * The ask route's services in simulated mode; undefined in any other mode, so the route answers 503 (fail closed).
 * Every call is made as the signed-in user: the assistant with the user's own assistant token, records with the
 * user's records token (F-006's access services) and documents with the user's documents token.
 */
export function createSimulatedAssistantServices(
  mode: EnvironmentProfile["mode"],
  assistant: StartedAssistantMock,
  documents: StartedDocumentsMock,
  access: BackendAccessServices | undefined,
  harness?: AssistantHarness,
): AssistantServices | undefined {
  if (mode !== "simulated" || !access) return undefined;
  const connector = createAssistantConnector({
    // The harness may add settings, never replace the mode, the address or the run credential.
    variables: { ...harness?.connectorVariables, CON11_MODE: "simulated", CON11_SIMULATED_URL: assistant.url, CON11_MOCK_RUN_CREDENTIAL: assistant.runCredential },
    trustedCertificatePem: assistant.certificatePem,
    onDiagnostic: writeDiagnostic("assistant-connector"),
    clock: harness?.clock,
  });
  const documentStore = createDocumentStoreConnector({
    environment: "developer", mode: "simulated", simulatedUrl: documents.url, processingLocation: "Australia",
    caCertificatePem: documents.certificatePem, labels: LABELS_NOT_WIRED, serviceCredential: documents.run.serviceToken,
    onDiagnostic: writeDiagnostic("document-store-connector"),
  });
  const gateway = createDocumentsGateway({
    documents: documentStore,
    records: access.gateway,
    // A details read sends no event and holds no move; these two are for moves, which the assistant never makes.
    sendSecurityEvent: () => undefined,
    raiseAlert: () => undefined,
  });
  return {
    connector,
    assistantTokenFor: (claims) => (harness?.withoutAssistantToken?.() ? undefined : assistant.identity.issueToken(claims.oid, harness?.tokenOptions?.())),
    documentDetailsFor(claims, requestId) {
      const documentsToken = documents.run.tokens[claims.oid];
      const recordsToken = access.storeTokenFor(claims);
      if (documentsToken === undefined || recordsToken === undefined) return undefined;
      const user = { reference: claims.oid, token: documentsToken, recordsToken, groups: claims.groups ?? [], confirmedGroups: claims.groups ?? [] };
      const userDocuments = gateway.forUser(user, requestId);
      return (ref) => userDocuments.readDocumentDetails(ref);
    },
  };
}
