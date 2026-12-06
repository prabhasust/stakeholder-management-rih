// F-019: the assistant mock for a system started on a developer workstation or a CI runner, in simulated mode only
// (FR-027, SIM-MCK-14). It lives in scripts/, not services/, because it starts and reads a mock: product code never
// imports a mock (T-MCK-09). The mock trusts the identity mock's own run keys (AST-01), so the user's token for the
// assistant is a mock JWT signed by the identity mock; there is no on-behalf-of exchange in simulated mode.
// T022: it also builds what the backend's ask route needs in simulated mode: CON-11 pointed at the mock, the user's
// assistant token, and F-007's documents gateway over the documents mock for a document source's details.
import type { IdentityMockServer } from "../mocks/identity/identity-mock-server";
import { createAssistantMock, type AssistantMock } from "../mocks/assistant/server";
import { identityOfIdentityMock, type AssistantIdentity } from "../mocks/assistant/tokens";
import type { DocumentsRun } from "../mocks/document-store/server";
import type { MockRunManager } from "../mocks/shared/run-manager";
import { createAssistantConnector } from "../connectors/assistant";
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
}

/** Starts the assistant mock on the run manager every mock shares, with one run made from its seed. */
export async function startSimulatedAssistantMock(input: {
  manager: MockRunManager;
  identity: IdentityMockServer;
  identityUrl: string;
  port: number;
}): Promise<StartedAssistantMock> {
  const identity = identityOfIdentityMock(input.identity, input.identityUrl);
  const mock = createAssistantMock({ manager: input.manager, identity });
  // Making the run loads and checks the seed, so a seed of another pack version stops the start (AST-10).
  const run = mock.createRun();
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
): AssistantServices | undefined {
  if (mode !== "simulated" || !access) return undefined;
  const connector = createAssistantConnector({
    variables: { CON11_MODE: "simulated", CON11_SIMULATED_URL: assistant.url, CON11_MOCK_RUN_CREDENTIAL: assistant.runCredential },
    trustedCertificatePem: assistant.certificatePem,
    onDiagnostic: writeDiagnostic("assistant-connector"),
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
    assistantTokenFor: (claims) => assistant.identity.issueToken(claims.oid),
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
