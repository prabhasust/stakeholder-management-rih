// The one definition of the started system (F-013 FR-001, FR-004, research R-01, R-02, R-12; contracts/local-system.md).
// `npm run start:local` and the shared test helper both start exactly this list, in this order (LS-02). A part is a
// name, a start that resolves when it listens, a readiness check and a stop. The simulation parts start together, as
// one step, because none depends on another.
//
// One `MockRunManager` serves every mock (R-12): the flows mock makes it, and mock-control, the identity, records and
// documents mocks and F-043's simulation environment all take it, so one mock-control reset or fault reaches them all.
//
// F-009 (T031, T047, T053, T055): the backend reads the identity mock through CON-01 (the directory pick-up), shares one
// hub clock, security event outbox and elevation store with the simulation's jobs, and relays job control to the
// background service with a mock token from the one verifier both share. An elevation's support-group change in the
// privileged access mock reaches the identity mock, mock to mock.
import { randomBytes, randomUUID } from "node:crypto";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { request as httpsRequest } from "node:https";
import type { Server as SecureServer } from "node:https";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { mockSeedFileNames } from "../../data/synthetic/seed-files";
import { pickWebSettings } from "../../apps/web/src/shared/config/web-settings";
import { LocalVaultStandIn, type SecretStore } from "../../connectors/shared/secret-store";
import { DEFAULT_ASSISTANT_MOCK_PORT } from "../../mocks/assistant/server";
import { DEFAULT_REPORTS_MOCK_PORT } from "../../mocks/reports/server";
import { DEFAULT_WAREHOUSE_MOCK_PORT } from "../../mocks/data-warehouse/server";
import { DEFAULT_DATABASE_MOCK_PORT } from "../../mocks/reference-database/server";
import { DEFAULT_REPORTING_MOCK_PORT } from "../../mocks/reporting-tool/server";
import { seededUsers } from "../../data/synthetic/seeded-users";
import {
  createSimulatedWiderBackendServices, startSimulatedDatabaseMock, startSimulatedReportingMock, startSimulatedWarehouseMock,
  type StartedDatabaseMock, type StartedReportingMock, type StartedWarehouseMock,
} from "../simulated-wider-backend-services";
import { DEFAULT_MESSAGING_MOCK_PORT } from "../../mocks/azure-integration/server";
import { createDocumentsMock, DEFAULT_DOCUMENTS_MOCK_PORT } from "../../mocks/document-store/server";
import { createOutlookCalendarMock, DEFAULT_OUTLOOK_CALENDAR_MOCK_PORT } from "../../mocks/outlook-calendar/server";
import { createOutlookMailMock, DEFAULT_OUTLOOK_MAIL_MOCK_PORT } from "../../mocks/outlook-mail/server";
import { createExcelWorkbooksMock, DEFAULT_EXCEL_WORKBOOKS_MOCK_PORT } from "../../mocks/excel-workbooks/server";
import { createTeamsMock, DEFAULT_TEAMS_MOCK_PORT } from "../../mocks/teams/server";
import { createOnenoteNotesMock, DEFAULT_ONENOTE_NOTES_MOCK_PORT } from "../../mocks/onenote-notes/server";
import { createAssistantClientMock, type AssistantClientMock } from "../../mocks/assistant-client/client";
import { startProxy } from "../../mocks/direct-call-proxy/proxy-server";
import { createFlowsMock, type FlowsMock } from "../../mocks/flows/server";
import { createIdentityMockServer, type IdentityMockServer } from "../../mocks/identity/identity-mock-server";
import { createRecordStoreMock, type RecordStoreMock } from "../../mocks/record-store/server";
import { probeReady } from "../../mocks/ring-fence-probe/probe";
import { mountSaasMockControls } from "../../mocks/saas-product/control-routes";
import { createSaasProductMock, DEFAULT_SAAS_MOCK_PORT, type SaasProductMock } from "../../mocks/saas-product/server";
import { FEEDS_SERVICE_PERSONA_ID, PORTAL_SERVICE_PERSONA_ID } from "../../mocks/shared/persona";
import { DEFAULT_CONSULTATION_PORTAL_MOCK_PORT } from "../../mocks/sys-023-consultation-portal/server";
import { DEFAULT_PUBLIC_FEEDS_MOCK_PORT } from "../../mocks/sys-013-public-feeds/server";
import type { SimulationSettings } from "../../mocks/scenario-engine/environment-guard";
import { startEngineServer } from "../../mocks/scenario-engine/engine-server";
import { startSimulationEnvironment, type SimulationEnvironment } from "../../mocks/scenario-engine/local-environment";
import { loadMockControlContract, loadMockControlExtensionContract } from "../../mocks/shared/contract-loader";
import { SEEDLESS_BACKENDS, type MockRunManager, type SeedlessBackend } from "../../mocks/shared/run-manager";
import type { EnvironmentProfile } from "../../services/bff/src/config/environment-profile";
import { parsePowerAppClientIds } from "../../services/bff/src/auth/caller-application";
import { startBackend } from "../../services/bff/src/start-backend";
import { createJobActionDecision, type JobControlServices } from "../../services/bff/src/job-control/relay";
import { sharedJobTriggers } from "../../mocks/scenario-engine/target-map";
import { createInMemoryElevationRecordStore, createInMemorySecurityEventOutbox } from "../../tests/support/in-memory-elevation-store";
import { seededSettingsStore } from "../../tests/support/seeded-access-settings";
import { createMockTokenCallerVerifier, type MockTokenCallerVerifier } from "../../tests/stand-ins/mock-token-caller-verifier";
import { registerHubJobs, type LocalHub } from "../hub-job-triggers";
import { createLocalHubClock } from "../local-hub-clock";
import { localSecurityJobs } from "../local-security-jobs";
import { bridgeSupportGroupToIdentity } from "../pam-identity-bridge";
import { startSimulatedBackground, type SimulatedBackground } from "../start-background-simulated";
import { createSimulatedNotificationSend, type StartedTeamsMock } from "../simulated-notification-send";
import { createSimulatedPolicyWatch, createSimulatedReceiptPortal } from "../simulated-policy-watch";
import { createSimulatedReminderReads } from "../simulated-reminder-reads";
import { createSimulatedAccessServices, type StartedLabelsRun, type StartedNotesWorkbooksMocks, type StartedOutlookMocks, type StartedRecordsMock } from "../simulated-access-services";
import {
  createSimulatedAssistantServices, startSimulatedAssistantMock, type AssistantHarness, type StartedAssistantMock, type StartedDocumentsMock,
} from "../simulated-assistant-services";
import { createSimulatedReportsServices, startSimulatedReportsMock, type ReportsHarness, type StartedReportsMock } from "../simulated-reports-services";
import { createSimulatedElevationServices } from "../simulated-elevation-services";
import { MESSAGING_IDENTITY_CLIENT, startSimulatedMessagingMock, type StartedMessagingMock } from "../simulated-messaging-services";
import {
  createSimulatedAppActionServices, createSimulatedDynamicsServices, createSimulatedPortalServices, PORTAL_READER_IDENTITY_CLIENT, POWER_APP_CLIENT_ID, startSimulatedAppClientMock,
  startSimulatedDynamicsMock, startSimulatedPortalMock, type DynamicsHarnessOptions, type PortalHarnessOptions, type PowerAppsHarnessOptions, type SimulatedDynamicsServices,
  type SimulatedPortalServices, type StartedMock,
} from "../simulated-power-platform-services";
import { DEFAULT_DYNAMICS_MOCK_PORT, type DynamicsMock } from "../../mocks/dynamics-365/server";
import { DEFAULT_PORTAL_MOCK_PORT, type PortalMock } from "../../mocks/power-pages/server";
import { DEFAULT_APP_CLIENT_MOCK_PORT, type AppClientMock } from "../../mocks/power-apps-client/server";
import { webhookSettingsFromVariables } from "../../services/bff/src/saas/settings";
import { createSimulatedSaasServices,type SaasHarnessOptions, type SimulatedSaasServices } from "../simulated-saas-services";
import type { AccessEventFacts } from "../../services/bff/src/access/security-events";
import { startLocalInternalPeopleSync } from "../simulated-internal-people-sync";
import { createPickupDirectory } from "../simulated-pickup-directory";

const MOCK_CONTROL_CONTRACT = "specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml";
const SEEDS_FOLDER = "data/synthetic/seeds";
const VITE_CONFIG = "apps/web/vite.config.ts";
/** The persona every made-and-ended readiness run uses (F-043). */
const TEST_PERSONA = "MOCK-TEST-PERSONA";

/** Every port the started system listens on. 0 lets the computer pick a free one (the helper, LS-09). */
export interface PortPlan {
  mockControl: number;
  identity: number;
  records: number;
  documents: number;
  /** F-019: the assistant mock (DEC-F019-08: 3447, because F-017's Outlook mocks hold 3445 and 3446). */
  assistant: number;
  /** F-027: the reports mock (DEC-F027-14: 3449, because 3443 to 3448 are taken). */
  reports: number;
  /** F-040: the messaging mock (SYS-020). DEC-F040-08 chose 3448; it moved to 3451 at the base merge, as F-041 holds 3448. */
  messaging: number;
  /**F-017: the mail mock (SYS-002) and the calendar mock (SYS-021). */
  outlookMail: number;
  outlookCalendar: number;
  /**
   * F-037: the public feeds mock (SYS-013, 3452; DEC-F037-MERGE-02 moved it off 3448, which the F-041 SaaS mock holds)
   * and the consultation portal mock (SYS-023, 3450; DEC-F037-MERGE-01 moved it off 3449, which the F-027 reports mock
   * holds).
   */
  publicFeeds: number;
  consultationPortal: number;
  /**
   * F-033: the notes mock (SYS-005, 3453) and the workbooks mock (SYS-022, 3454), after the calendar mock. DEC-F033-MERGE-01
   * moved them off 3449 and 3450, which the F-027 reports mock and the F-037 portal mock hold.
   */
  onenoteNotes: number;
  excelWorkbooks: number;
  /** F-032: the Teams mock (SYS-003, 3458), after the workbooks mock. */
  teams: number;
  /** F-041: the SaaS product mock (SYS-017, DEC-F041-14). */
  saas: number;
  /** F-042: the warehouse mock (SYS-016, 3455), the reference database mock (SYS-025, 3456) and the reporting mock (SYS-026, 3457). */
  warehouse: number;
  database: number;
  reportingTool: number;
  /** F-039: the Dynamics 365 mock (SYS-015, 3464), the portal site mock (SYS-019, 3465) and the app client mock (SYS-024, 3466; DEC-F039-15). */
  dynamics: number;
  portalSite: number;
  appClient: number;
  proxy: number;
  engine: number;
  backend: number;
  flows: number;
  background: number;
  web: number;
}

/** What the parts of one start share. Each part fills in what later parts need. */
export interface SystemContext {
  ports: PortPlan;
  profilePath: string;
  profile: EnvironmentProfile;
  /** Test harness only (F-004 `assertSeedOptionAllowed`): an identity seed other than the generated one. */
  identitySeedPath?: string;
  tls: { cert: Buffer; key: Buffer; certificatePath: string; keyPath: string };
  settings: SimulationSettings;
  /** Where the simulation control credential file is written (F-043 TM-03). */
  outputFolder: string;
  /** The simulation control credential (MOCK-TOKEN-…): written to a 0600 file, never printed (TM-03). */
  simulationCredential: string;
  /** The web app's address, known before the identity mock is made so it can be registered as the redirect address. */
  webOrigin: string;
  /** Extra backend options a test harness adds (T013 `testRoutes`); never set by the command. */
  backendExtras?: Record<string, unknown>;
  /** F-019 T030: the assistant part's fault-test seams a test harness adds; never set by the command. */
  assistantHarness?: AssistantHarness;
  /** F-027 T058: the reports part's fault-test seams a test harness adds; never set by the command. */
  reportsHarness?: ReportsHarness;
  /**
   * F-020: the one simulated "now" of this start. The mail, calendar and assistant mocks make their runs from it, so a
   * seeded time is moved by the same amount in each and the assistant mock can find the source a request is about.
   */
  simulationNow?: Date;
  // Filled in by the parts, in order.
  flows?: FlowsMock;
  manager?: MockRunManager;
  environment?: SimulationEnvironment;
  identity?: IdentityMockServer;
  /** The local stand-in for the key vault; holds the CON-01 credential the identity mock and the pick-up share. */
  secrets?: SecretStore;
  /** F-009 (T047): the verifier the job-control relay mints tokens with and the background service checks them with. */
  jobVerifier?: MockTokenCallerVerifier;
  /** F-009: the hub clock, shared stores and job handles the simulation's jobs use too. */
  hub?: LocalHub;
  recordsMock?: StartedRecordsMock;
  /** The records mock itself and its run id, for the test helper's fault, log and request-log controls (F-013 T016). */
  recordStore?: { mock: RecordStoreMock; runId: string };
  /** F-019: the assistant mock, its run, and the identity that signs the users' tokens for it. */
  assistantMock?: StartedAssistantMock;
  /** F-027: the reports mock, its run, and the identity that signs the viewers' tokens for it. */
  reportsMock?: StartedReportsMock;
  /** F-040: the messaging mock, its run and CON-22's token address. */
  messagingMock?: StartedMessagingMock;
  /** F-042: the warehouse mock, its run and the identity that signs the person's token for it. */
  warehouseMock?: StartedWarehouseMock;
  /** F-042: the reference database mock, its run and the identity that signs the person's token for it. */
  databaseMock?: StartedDatabaseMock;
  /** F-042: the reporting mock, its run and the identity that signs the person's token for it. */
  reportingMock?: StartedReportingMock;
  /** F-019 (T022): the documents mock's address and run, for the backend's reads of a document source as the user. */
  documentsMock?: StartedDocumentsMock;
  /** F-018: the labels mock run that knows each file the documents mock stores, so CON-05 can label it. */
  labelsRun?: StartedLabelsRun;
  /** F-017: the mail and calendar mocks, their runs and per-user tokens, for the token map and the test helper. */
  outlook?: Partial<StartedOutlookMocks>;
  /** F-037: for each public-source mock part, its service persona's run, address and credential, for the connectors. */
  publicSources?: Record<string, { runId: string; url: string; credential: string }>;
  /** F-033: the notes and workbooks mocks, their runs and per-user tokens. */
  notesWorkbooks?: Partial<StartedNotesWorkbooksMocks>;
  /** F-032: the Teams mock, its run and the run's one service token. */
  teamsMock?: StartedTeamsMock;
  /** F-041: the SaaS mock, its run and address. */
  saasMock?: { mock: SaasProductMock; runId: string; url: string; certificatePem: string };
  /** F-041: the connector and stores the backend and the background service share. */
  saas?: SimulatedSaasServices;
  /** F-039: the three mocks, their runs and addresses. */
  dynamicsMock?: StartedMock<DynamicsMock>;
  portalMock?: StartedMock<PortalMock>;
  appClientMock?: StartedMock<AppClientMock>;
  /** F-029: the assistant client mock (SYS-018). It listens on nothing; tests and the command ask through it. */
  assistantClient?: AssistantClientMock;
  /** The environment variables the start was given; F-041 reads its settings from them. */
  env: Record<string, string | undefined>;
  /** F-041 T030 of the tests: what a harness adds to the SaaS services; never set by the command. */
  saasHarness?: SaasHarnessOptions;
  /** F-039: what a harness adds to CON-19; never set by the command. */
  dynamicsHarness?: DynamicsHarnessOptions;
  /** F-039: CON-19 and the user-token source the backend's Dynamics routes use. */
  dynamics?: SimulatedDynamicsServices;
  /** F-039: what a harness adds to CON-21; never set by the command. */
  portalHarness?: PortalHarnessOptions;
  /** F-039: CON-21, and the job that reads the portal site's submissions with it. */
  portal?: SimulatedPortalServices;
  /** F-039: what a harness adds to CON-20; never set by the command. */
  powerAppsHarness?: PowerAppsHarnessOptions;
  /** F-032 T101 of the tests: the clock the `notification-send` job raises reminders by; never set by the command. */
  reminderClock?: () => Date;
  /** Every access decision the backend sent a security event for, for tests to read. */
  accessEventFacts?: AccessEventFacts[];
  engineUrl?: string;
  background?: SimulatedBackground;
  addresses: Record<string, string>;
}

export interface StartedPart {
  name: string;
  /** The loopback address, when the part listens. */
  url?: string;
  /** Resolves when the part's own readiness check passes. */
  ready(): Promise<void>;
  stop(): Promise<void>;
}

export interface SystemPart {
  name: string;
  /** Starts the part; resolves when it listens. Throws with a plain-words reason. */
  start(context: SystemContext): Promise<StartedPart>;
}

/** One start step: a single part, or several parts started together. */
export type SystemStep = SystemPart | { together: SystemPart[] };

// ----- small helpers -----

const nothingToCheck = async () => undefined;
const nothingToStop = async () => undefined;

function listenOnLoopback(server: { listen: (port: number, host: string, done: () => void) => unknown; once: (event: "error", handler: (error: Error) => void) => unknown }, port: number): Promise<void> {
  return new Promise((done, fail) => {
    server.once("error", fail);
    server.listen(port, "127.0.0.1", done);
  });
}

function closeServer(server: { close: (done: () => void) => unknown; closeAllConnections?: () => void }): Promise<void> {
  return new Promise((done) => { server.close(() => done()); server.closeAllConnections?.(); });
}

const portOf = (server: { address: () => unknown }) => (server.address() as AddressInfo).port;

/**
 * The mock seed names under data/synthetic/seeds/, one `mock-SYS-…` part each. F-009's planned changes in the same
 * folder are the identity mock's input, not a run's seed, so they are left out.
 */
function seedNames(): string[] {
  return mockSeedFileNames(SEEDS_FOLDER).map((name) => name.replace(".json", "")).filter((name) => !SEEDS_WITH_THEIR_OWN_PART.has(name));
}

/**
 * F-019: the assistant seed is served by its own part, `assistant-mock`, not by a readiness-only `mock-SYS-009`.
 * F-041: the SaaS seed likewise, by `saas-product-mock`. F-027: the reports seed, by `reports-mock`.
 * F-037 (CR-F037-04): the feeds and portal seeds likewise, by `public-feeds-mock` and `consultation-portal-mock`.
 * F-040: the messaging seed, by `messaging-mock`.
 * F-033 (ADR-F033-07): the notes seed by `onenote-notes` and the workbooks seed by `excel-workbooks`, so no generic
 * `mock-SYS-005` or `mock-SYS-022` part is made.
 * F-039 (CR-F039-05): the Dynamics 365, portal site and app client seeds by `dynamics-365-mock`, `portal-site-mock` and
 * `app-client-mock`, so no generic `mock-SYS-015`, `mock-SYS-019` or `mock-SYS-024` part is made.
 * F-032 (ADR-F032-05): the Teams seed by `teams-mock`, so no generic `mock-SYS-003` part is made.
 */
// F-042: the warehouse seed (sys-016) by `warehouse-mock`; the database (sys-025) and reporting (sys-026) seeds join below.
// F-039's three seeds (sys-015, sys-019, sys-024) come after the base's list.
// F-032: the Teams seed (sys-003) by the Teams mock, in its place in the base's list.
const SEEDS_WITH_THEIR_OWN_PART: ReadonlySet<string> = new Set([
  "sys-003", "sys-005", "sys-008", "sys-009", "sys-013", "sys-016", "sys-017", "sys-020", "sys-022", "sys-023", "sys-025", "sys-026",
  "sys-015", "sys-019", "sys-024",
  // F-029 (CR-F029-07): the CON-18 seed (sys-018) is served by the `assistant-client` part, which listens on nothing.
  "sys-018",
]);

/** An HTTPS GET that trusts only the local certificate; resolves with the status. */
function getStatus(url: string, certificate: Buffer): Promise<number> {
  return new Promise((done, fail) => {
    const call = httpsRequest(url, { method: "GET", ca: certificate }, (reply) => { reply.resume(); done(reply.statusCode ?? 0); });
    call.once("error", fail);
    call.end();
  });
}

function writeCredentialFile(folder: string, credential: string): void {
  mkdirSync(folder, { recursive: true });
  const path = join(folder, "simulation-control-token");
  writeFileSync(path, `${credential}\n`, { mode: 0o600 });
  chmodSync(path, 0o600);
}

function needed<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`${what} did not start.`);
  return value;
}

// ----- the parts -----

/** Mock control, with the one run manager (made by the flows mock, which does not listen yet) and the F-008 mocks. */
const mockControl: SystemPart = {
  name: "mock-control",
  async start(context) {
    loadMockControlContract(MOCK_CONTROL_CONTRACT);
    loadMockControlExtensionContract();
    // F-004: a test identity seed is not the generated one, so the default run is on sys-002 (`startLocalSuite`).
    const defaultSeedName = context.identitySeedPath === undefined ? "sys-001" : "sys-002";
    const flows = createFlowsMock({ defaultRun: { personaId: TEST_PERSONA, seedName: defaultSeedName } });
    const environment = await startSimulationEnvironment({
      settings: context.settings, outputFolder: context.outputFolder, controlCredential: context.simulationCredential,
      proxy: false, mockControlPort: context.ports.mockControl, manager: flows.manager,
      // F-009 (T053): the identity mock starts after this part, so its run is looked up when a change arrives.
      onSupportGroupChange: bridgeSupportGroupToIdentity(() => needed(context.identity, "The identity mock").stateFor("default")),
    });
    writeCredentialFile(context.outputFolder, context.simulationCredential);
    Object.assign(context, { flows, manager: flows.manager, environment });
    return { name: "mock-control", url: environment.mockControlUrl, ready: nothingToCheck, stop: environment.close };
  },
};

/** F-004's identity mock: refuses a seed that is not reviewed or not of this pack (FR-033, SYN-SEED-04). */
const identityMock: SystemPart = {
  name: "identity-mock",
  async start(context) {
    const { profile } = context;
    // The CON-01 credential is made here, each start, and lives only in memory (F-004 FR-013, NFR-SEC-A06).
    // CON-22 has its own client and credential, made the same way (F-040 ADR-F040-04).
    const secrets = new LocalVaultStandIn({
      [profile.directoryConnector.credentialName]: randomUUID(),
      [MESSAGING_IDENTITY_CLIENT.credentialName]: randomUUID(),
      // F-039: CON-21 has its own client and credential, made the same way (ADR-F039-02).
      [PORTAL_READER_IDENTITY_CLIENT.credentialName]: randomUUID(),
      // F-041 (FR-002): the SaaS service key and webhook secret, 32 random bytes each, made at this start only.
      "saas-service-key": randomBytes(32).toString("base64url"),
      "saas-webhook-secret": randomBytes(32).toString("base64url"),
    });
    const identity = createIdentityMockServer({
      manager: needed(context.manager, "Mock control"), tls: context.tls, secrets,
      seedPath: context.identitySeedPath ?? join(SEEDS_FOLDER, "sys-001.json"),
      webClientId: profile.identity.webClientId,
      redirectUris: [`${context.webOrigin}/`],
      postLogoutRedirectUris: [`${context.webOrigin}/signed-out`, `${context.webOrigin}/`],
      backendAudience: profile.identity.backendAudience,
      backendScope: profile.identity.backendScope,
      sessionTimeoutMinutes: profile.session.timeoutMinutes,
      connectorClientId: profile.directoryConnector.clientId,
      connectorCredentialName: profile.directoryConnector.credentialName,
      messagingClient: MESSAGING_IDENTITY_CLIENT,
      // F-039: the Power App's user tokens and CON-21's own client (F-004 contract 1.2.0).
      powerAppClientId: POWER_APP_CLIENT_ID,
      portalReaderClient: PORTAL_READER_IDENTITY_CLIENT,
    });
    await listenOnLoopback(identity.server, context.ports.identity);
    const url = `https://127.0.0.1:${portOf(identity.server)}`;
    identity.setBaseUrl(url);
    Object.assign(context, { identity, secrets });
    return { name: "identity-mock", url, ready: nothingToCheck, stop: () => closeServer(identity.server) };
  },
};

/** F-005's records mock. Making its first run loads and checks the seed, so a bad seed stops the start. */
const recordStore: SystemPart = {
  name: "record-store",
  async start(context) {
    const mock = createRecordStoreMock({ manager: needed(context.manager, "Mock control") });
    const run = mock.createRun("SEED-USER-004");
    const listening = await mock.listen(context.ports.records);
    context.recordsMock = { baseUrl: listening.url, certificatePem: listening.certificatePem, run };
    context.recordStore = { mock, runId: run.runId };
    return {
      name: "record-store", url: listening.url, stop: listening.close,
      ready: async () => { if (!mock.seedSummary(run.runId)) throw new Error("The records mock has no seed loaded."); },
    };
  },
};

/** F-007's documents mock, on the same run manager. */
const documentStore: SystemPart = {
  name: "document-store",
  async start(context) {
    const manager = needed(context.manager, "Mock control");
    const mock = createDocumentsMock({ manager });
    // F-018: the audit and labels mock (CON-12) is already mounted on mock control. It gets its own run, which the
    // documents mock tells about each file it stores.
    const labels = manager.create("MOCK-TEST-PERSONA", "sys-010");
    const { mockControlUrl } = needed(context.environment, "Mock control");
    context.labelsRun = {
      runId: labels.runId, address: `${mockControlUrl}/v1/mock-runs/${labels.runId}/m365`, bearer: labels.credential.credential,
    };
    // F-019 (T022), F-016: the run also holds a token per seeded hub user, so the backend reads a document as the user.
    const run = mock.createRun("SEED-USER-004", { tokensForHubUsers: true, auditRunId: labels.runId });
    const listening = await mock.listen(context.ports.documents);
    context.documentsMock = { url: listening.url, certificatePem: listening.certificatePem, run, mock };
    return {
      name: "document-store", url: listening.url, stop: listening.close,
      ready: async () => { if (!mock.seedSummary(run.runId)) throw new Error("The documents mock has no seed loaded."); },
    };
  },
};

/**
 * The start's one simulated "now": taken the first time a part asks, and the same for every part after. It is a whole
 * second, because the calendar mock writes times to the second: a moved time then loses nothing and can be moved back.
 */
function simulationNowOf(context: SystemContext): Date {
  context.simulationNow ??= new Date(Math.floor(Date.now() / 1000) * 1000);
  return context.simulationNow;
}

/**
 * F-019's assistant mock (SYS-009), on the same run manager. It trusts the identity mock's run keys, so it starts after
 * the identity mock. Making its run loads and checks the seed, so a bad seed stops the start (AST-10).
 */
const assistantMock: SystemPart = {
  name: "assistant-mock",
  async start(context) {
    const started = await startSimulatedAssistantMock({
      manager: needed(context.manager, "Mock control"),
      identity: needed(context.identity, "The identity mock"),
      identityUrl: `https://127.0.0.1:${portOf(needed(context.identity, "The identity mock").server)}`,
      port: context.ports.assistant,
      harness: context.assistantHarness,
      simulationNow: simulationNowOf(context),
    });
    context.assistantMock = started;
    return {
      name: "assistant-mock", url: started.url, stop: started.close,
      ready: async () => { if (!started.mock.seedSummary(started.runId)) throw new Error("The assistant mock has no seed loaded."); },
    };
  },
};

/**
 * F-027's reports mock (SYS-008), on the same run manager. It trusts the identity mock's run keys, so it starts after
 * the identity mock. Making its run loads and checks the seed, so a bad seed stops the start (RPT-12).
 */
const reportsMock: SystemPart = {
  name: "reports-mock",
  async start(context) {
    const identity = needed(context.identity, "The identity mock");
    const started = await startSimulatedReportsMock({
      manager: needed(context.manager, "Mock control"),
      identity,
      identityUrl: `https://127.0.0.1:${portOf(identity.server)}`,
      port: context.ports.reports,
      harness: context.reportsHarness,
    });
    context.reportsMock = started;
    return {
      name: "reports-mock", url: started.url, stop: started.close,
      ready: async () => { if (!started.mock.hasRun(started.runId)) throw new Error("The reports mock has no seed loaded."); },
    };
  },
};

/**
 * F-042's warehouse mock (SYS-016). It trusts the identity mock's run keys, so it starts after the identity mock. Making
 * its run loads and checks the seed, so a seed of another pack version stops the start.
 */
const warehouseMock: SystemPart = {
  name: "warehouse-mock",
  async start(context) {
    const identity = needed(context.identity, "The identity mock");
    const started = await startSimulatedWarehouseMock({
      manager: needed(context.manager, "Mock control"),
      identity,
      identityUrl: `https://127.0.0.1:${portOf(identity.server)}`,
      port: context.ports.warehouse,
    });
    context.warehouseMock = started;
    return {
      name: "warehouse-mock", url: started.url, stop: started.close,
      ready: async () => { if (!started.mock.hasRun(started.runId)) throw new Error("The warehouse mock has no seed loaded."); },
    };
  },
};

/** F-042's reference database mock (SYS-025). It trusts the identity mock's run keys, so it starts after the identity mock. */
const databaseMock: SystemPart = {
  name: "database-mock",
  async start(context) {
    const identity = needed(context.identity, "The identity mock");
    const started = await startSimulatedDatabaseMock({
      manager: needed(context.manager, "Mock control"),
      identity,
      identityUrl: `https://127.0.0.1:${portOf(identity.server)}`,
      port: context.ports.database,
    });
    context.databaseMock = started;
    return {
      name: "database-mock", url: started.url, stop: started.close,
      ready: async () => { if (!started.mock.hasRun(started.runId)) throw new Error("The database mock has no seed loaded."); },
    };
  },
};

/** F-042's reporting mock (SYS-026). It trusts the identity mock's run keys, so it starts after the identity mock. */
const reportingMock: SystemPart = {
  name: "reporting-mock",
  async start(context) {
    const identity = needed(context.identity, "The identity mock");
    const started = await startSimulatedReportingMock({
      manager: needed(context.manager, "Mock control"),
      identity,
      identityUrl: `https://127.0.0.1:${portOf(identity.server)}`,
      port: context.ports.reportingTool,
    });
    context.reportingMock = started;
    return {
      name: "reporting-mock", url: started.url, stop: started.close,
      ready: async () => { if (!started.mock.hasRun(started.runId)) throw new Error("The reporting mock has no seed loaded."); },
    };
  },
};

/** F-040's messaging mock (SYS-020). It trusts the identity mock's run keys, so it starts after the identity mock. */
const messagingMock: SystemPart = {
  name: "messaging-mock",
  async start(context) {
    const identity = needed(context.identity, "The identity mock");
    const started = await startSimulatedMessagingMock({
      manager: needed(context.manager, "Mock control"),
      identity,
      identityUrl: `https://127.0.0.1:${portOf(identity.server)}`,
      port: context.ports.messaging,
    });
    context.messagingMock = started;
    return {
      name: "messaging-mock", url: started.url, stop: started.close,
      ready: async () => {
        const status = await getStatus(`${started.url}/_srih/health`, context.tls.cert);
        if (status !== 200) throw new Error(`The messaging mock's health check answered ${status}.`);
      },
    };
  },
};

/** The seeds the two Outlook mocks load themselves (F-017). */
const OUTLOOK_SEEDS = new Set(["sys-002", "sys-021"]);

/** F-017's mail mock (SYS-002), on the same run manager. Making its run loads and checks the seed. */
const outlookMail: SystemPart = {
  name: "outlook-mail",
  async start(context) {
    const mock = createOutlookMailMock({ manager: needed(context.manager, "Mock control") });
    const run = mock.createRun({ simulationNow: simulationNowOf(context) });
    const listening = await mock.listen(context.ports.outlookMail);
    context.outlook = { ...context.outlook, mail: { mock, ...run, baseUrl: `${listening.url}/v1.0`, certificatePem: listening.certificatePem } };
    return {
      name: "outlook-mail", url: listening.url, stop: listening.close,
      ready: async () => { if (!mock.seedSummary(run.runId)) throw new Error("The mail mock has no seed loaded."); },
    };
  },
};

/** F-017's calendar mock (SYS-021), on the same run manager. */
const outlookCalendar: SystemPart = {
  name: "outlook-calendar",
  async start(context) {
    const mock = createOutlookCalendarMock({ manager: needed(context.manager, "Mock control") });
    const run = mock.createRun({ simulationNow: simulationNowOf(context) });
    const listening = await mock.listen(context.ports.outlookCalendar);
    context.outlook = { ...context.outlook, calendar: { mock, ...run, baseUrl: `${listening.url}/v1.0`, certificatePem: listening.certificatePem } };
    return {
      name: "outlook-calendar", url: listening.url, stop: listening.close,
      ready: async () => { if (!mock.seedSummary(run.runId)) throw new Error("The calendar mock has no seed loaded."); },
    };
  },
};

/**
 * F-037's two public-source mocks (SYS-013, SYS-023). Each was made with the simulation environment on the shared run
 * manager; this part only listens and makes the run of its service persona, which loads and checks the seed, so a bad
 * seed stops the start. A credential is issued on the run for that persona and kept in the context for the connectors.
 */
function publicSourceMock(
  name: string, seedName: string, personaId: string, port: (context: SystemContext) => number,
  mockOf: (environment: SimulationEnvironment) => { listen: (port: number) => Promise<{ url: string; close: () => Promise<void> }> },
): SystemPart {
  return {
    name,
    async start(context) {
      const environment = needed(context.environment, "Mock control");
      const manager = needed(context.manager, "Mock control");
      const run = manager.create(personaId, seedName);
      const credential = manager.issueFixedPersonaCredential(run.runId, personaId);
      if (!credential) throw new Error(`No credential could be issued for ${personaId}.`);
      const listening = await mockOf(environment).listen(port(context));
      context.publicSources = { ...context.publicSources, [name]: { runId: run.runId, url: listening.url, credential: credential.credential } };
      return {
        name, url: listening.url, stop: listening.close,
        ready: async () => { if (manager.getRun(run.runId)?.state !== "ready") throw new Error(`The ${name} run is not ready.`); },
      };
    },
  };
}

const publicFeedsMock = publicSourceMock(
  "public-feeds-mock", "sys-013", FEEDS_SERVICE_PERSONA_ID, (context) => context.ports.publicFeeds, (environment) => environment.publicFeedsMock,
);
const consultationPortalMock = publicSourceMock(
  "consultation-portal-mock", "sys-023", PORTAL_SERVICE_PERSONA_ID, (context) => context.ports.consultationPortal, (environment) => environment.consultationPortalMock,
);
/** F-033's notes mock (SYS-005), on the same run manager. Making its run loads and checks the seed. */
const onenoteNotes: SystemPart = {
  name: "onenote-notes",
  async start(context) {
    const mock = createOnenoteNotesMock({ manager: needed(context.manager, "Mock control") });
    const run = mock.createRun();
    const listening = await mock.listen(context.ports.onenoteNotes);
    context.notesWorkbooks = { ...context.notesWorkbooks, notes: { mock, ...run, baseUrl: `${listening.url}/v1.0`, certificatePem: listening.certificatePem } };
    return {
      name: "onenote-notes", url: listening.url, stop: listening.close,
      ready: async () => { if (!mock.seedSummary(run.runId)) throw new Error("The notes mock has no seed loaded."); },
    };
  },
};

/** F-033's workbooks mock (SYS-022), on the same run manager. */
const excelWorkbooks: SystemPart = {
  name: "excel-workbooks",
  async start(context) {
    const mock = createExcelWorkbooksMock({ manager: needed(context.manager, "Mock control") });
    const run = mock.createRun();
    const listening = await mock.listen(context.ports.excelWorkbooks);
    context.notesWorkbooks = { ...context.notesWorkbooks, workbooks: { mock, ...run, baseUrl: `${listening.url}/v1.0`, certificatePem: listening.certificatePem } };
    return {
      name: "excel-workbooks", url: listening.url, stop: listening.close,
      ready: async () => { if (!mock.seedSummary(run.runId)) throw new Error("The workbooks mock has no seed loaded."); },
    };
  },
};

/** F-032's Teams mock (SYS-003), on the same run manager. Making its run loads and checks the seed. */
const teamsMock: SystemPart = {
  name: "teams-mock",
  async start(context) {
    const mock = createTeamsMock({ manager: needed(context.manager, "Mock control") });
    const run = mock.createRun({ simulationNow: simulationNowOf(context) });
    const listening = await mock.listen(context.ports.teams);
    context.teamsMock = { mock, ...run, baseUrl: `${listening.url}/v1.0`, certificatePem: listening.certificatePem };
    return {
      name: "teams-mock", url: listening.url, stop: listening.close,
      ready: async () => { if (!mock.seedSummary(run.runId)) throw new Error("The Teams mock has no seed loaded."); },
    };
  },
};

/** F-041's SaaS product mock (SYS-017), on the same run manager. It sends its webhooks to the backend once that listens. */
const saasProductMock: SystemPart = {
  name: "saas-product-mock",
  async start(context) {
    const secrets = needed(context.secrets, "The identity mock");
    const mock = createSaasProductMock({
      manager: needed(context.manager, "Mock control"),
      serviceKey: secrets.getSecret("saas-service-key"),
      webhookSecret: secrets.getSecret("saas-webhook-secret"),
      webhookTarget: () => context.addresses.backend === undefined
        ? undefined
        : { url: `${context.addresses.backend}/webhooks/saas`, certificatePem: context.tls.cert.toString("utf8") },
    });
    const { runId } = mock.createRun();
    mountSaasMockControls(needed(context.environment, "Mock control").backendRouter, mock);
    const listening = await mock.listen(context.ports.saas);
    context.saasMock = { mock, runId, url: listening.url, certificatePem: listening.certificatePem };
    return {
      name: "saas-product-mock", url: listening.url, stop: listening.close,
      ready: async () => { if (!mock.hasRun(runId)) throw new Error("The SaaS mock has no seed loaded."); },
    };
  },
};

/** The identity the three F-039 mocks start from. They trust the identity mock's run keys, so they start after it. */
function powerPlatformInput(context: SystemContext, port: number) {
  const identity = needed(context.identity, "The identity mock");
  return {
    manager: needed(context.manager, "Mock control"),
    identity,
    identityUrl: `https://127.0.0.1:${portOf(identity.server)}`,
    port,
    simulationNow: simulationNowOf(context),
  };
}

/** F-039's Dynamics 365 mock (SYS-015). Making its run loads and checks the seed, so a bad seed stops the start. */
const dynamicsMock: SystemPart = {
  name: "dynamics-365-mock",
  async start(context) {
    const started = await startSimulatedDynamicsMock(powerPlatformInput(context, context.ports.dynamics));
    context.dynamicsMock = started;
    return {
      name: "dynamics-365-mock", url: started.url, stop: started.close,
      ready: async () => { if (!started.mock.hasRun(started.runId)) throw new Error("The Dynamics 365 mock has no seed loaded."); },
    };
  },
};

/** F-039's portal site mock (SYS-019). */
const portalSiteMock: SystemPart = {
  name: "portal-site-mock",
  async start(context) {
    const started = await startSimulatedPortalMock(powerPlatformInput(context, context.ports.portalSite));
    context.portalMock = started;
    return {
      name: "portal-site-mock", url: started.url, stop: started.close,
      ready: async () => { if (!started.mock.hasRun(started.runId)) throw new Error("The portal site mock has no seed loaded."); },
    };
  },
};

/** F-039's app client mock (SYS-024). It calls the backend when asked, so the backend need not be up before it starts. */
const appClientMock: SystemPart = {
  name: "app-client-mock",
  async start(context) {
    const manager = needed(context.manager, "Mock control");
    const { simulationNow: _simulationNow, ...input } = powerPlatformInput(context, context.ports.appClient);
    const started = await startSimulatedAppClientMock({
      ...input,
      controlCredential: () => manager.getRun("default")?.credential.credential ?? "",
      certificate: context.tls.cert,
      bffUrl: () => needed(context.addresses.backend, "The backend"),
    });
    context.appClientMock = started;
    return {
      name: "app-client-mock", url: started.url, stop: started.close,
      ready: async () => { if (!started.mock.hasRun(started.runId)) throw new Error("The app client mock has no seed loaded."); },
    };
  },
};

/** The sign-in name of a hub user in the identity seed this start uses, read as plain JSON (the identity mock checks the seed itself). */
function signInNameOf(identitySeedPath: string, hubUserId: string): string {
  const seed = JSON.parse(readFileSync(identitySeedPath, "utf8")) as { records: Array<{ itemKind: string; mockSeedForm: { id?: string; userPrincipalName?: string } }> };
  const name = seed.records.find((record) => record.itemKind === "user" && record.mockSeedForm.id === hubUserId)?.mockSeedForm.userPrincipalName;
  if (name === undefined) throw new Error(`The identity seed has no account for ${hubUserId}.`);
  return name;
}

/**
 * F-029's assistant client mock (SYS-018, CON-18). It is a caller and listens on nothing, so it adds no port. It takes the
 * place of the readiness-only `mock-SYS-018` part: it is ready when the `sys-018` seed has loaded, and starting its first run
 * refuses a seed of another pack version. It asks the backend, which starts after it, when a test or the command tells it to.
 */
const assistantClient: SystemPart = {
  name: "assistant-client",
  async start(context) {
    const identity = needed(context.identity, "The identity mock");
    const manager = needed(context.manager, "Mock control");
    const identitySeedPath = context.identitySeedPath ?? join(SEEDS_FOLDER, "sys-001.json");
    const client = createAssistantClientMock({
      bffUrl: () => needed(context.addresses.backend, "The backend"),
      identityUrl: () => `https://127.0.0.1:${portOf(identity.server)}`,
      controlCredential: () => manager.getRun("default")?.credential.credential ?? "",
      certificate: context.tls.cert,
      userPrincipalNameOf: (hubUserId) => signInNameOf(identitySeedPath, hubUserId),
      recordFolder: join(context.outputFolder, "assistant-client"),
    });
    client.startRun(`start-${randomUUID()}`);
    context.assistantClient = client;
    return { name: "assistant-client", ready: nothingToCheck, stop: nothingToStop };
  },
};

const directCallProxy: SystemPart = {
  name: "direct-call-proxy",
  async start(context) {
    const proxy = await startProxy({ settings: context.settings, controlCredential: context.simulationCredential, port: context.ports.proxy });
    // The engine reads the proxy's address when a step needs it, so setting it here is early enough.
    Object.assign(needed(context.environment, "Mock control"), { proxyUrl: proxy.url, proxyLog: () => proxy.log });
    return { name: "direct-call-proxy", url: proxy.url, ready: nothingToCheck, stop: proxy.close };
  },
};

const scenarioEngine: SystemPart = {
  name: "scenario-engine",
  async start(context) {
    const server = await startEngineServer({ environment: needed(context.environment, "Mock control"), port: context.ports.engine });
    const url = `http://127.0.0.1:${portOf(server)}`;
    context.engineUrl = url;
    return {
      name: "scenario-engine", url, stop: () => closeServer(server),
      // Ready when its health says every part is, which includes the government side and the test-only target.
      ready: async () => {
        const health = await (await fetch(`${url}/v1/health`)).json() as { ready: boolean };
        if (!health.ready) throw new Error("The scenario engine is not ready.");
      },
    };
  },
};

const ringFenceProbe: SystemPart = {
  name: "ring-fence-probe",
  async start() {
    probeReady();
    return { name: "ring-fence-probe", ready: nothingToCheck, stop: nothingToStop };
  },
};

/** A seeded mock is ready when a run can be made from its seed through mock control; the run is ended again at once. */
function seededMock(seed: string): SystemPart {
  return {
    name: `mock-${seed.toUpperCase()}`,
    async start(context) {
      const environment = needed(context.environment, "Mock control");
      const handle = await environment.mockControl().createRun(TEST_PERSONA, seed, seed.toUpperCase());
      if (!handle) throw new Error(`No mock run could be made from seed ${seed}.`);
      environment.manager.end(handle.runId);
      return { name: `mock-${seed.toUpperCase()}`, ready: nothingToCheck, stop: nothingToStop };
    },
  };
}

/** SYS-011 and SYS-012 have no seed (F-008 FR-034): each is ready when an empty run can be made for it. */
function seedlessMock(backend: SeedlessBackend): SystemPart {
  return {
    name: `mock-${backend.toUpperCase()}`,
    async start(context) {
      const manager = needed(context.manager, "Mock control");
      const run = manager.createSeedless(TEST_PERSONA, backend);
      if (run.state !== "ready") throw new Error(`The ${backend} run is not ready.`);
      manager.end(run.runId);
      return { name: `mock-${backend.toUpperCase()}`, ready: nothingToCheck, stop: nothingToStop };
    },
  };
}

/**
 * F-009 (T047): the job-control relay's services. The relay mints its mock token with the verifier the background
 * service checks, and the token carries the caller's confirmed groups, which F-006's job decision reads.
 */
function jobControlServices(verifier: MockTokenCallerVerifier): JobControlServices {
  return {
    mayTakeJobAction: createJobActionDecision(seededSettingsStore()),
    tokenFor: async (caller) => verifier.issueToken(caller.roles.includes("support_admin") ? "ust-support" : "hub-administrator", caller.oid, caller.confirmedGroups),
  };
}

/**
 * The backend-for-frontend, with F-006's access services built over the records mock (simulated mode only), F-009's
 * directory pick-up over the identity mock and the job-control relay. Its pick-up and F-008's two jobs become the
 * engine's job triggers, so a scenario's `tick` runs them (F-009 FR-013, T047).
 */
const backend: SystemPart = {
  name: "backend",
  async start(context) {
    const environment = needed(context.environment, "Mock control");
    // One hub clock, one outbox and one elevation store for the backend and the simulation's jobs (F-009 T047, T055).
    const clock = createLocalHubClock();
    const securityEvents = createInMemorySecurityEventOutbox();
    const elevationStore = createInMemoryElevationRecordStore();
    const jobVerifier = createMockTokenCallerVerifier();
    // CON-08's diagnostics go to standard output beside the backend's own log lines, so one request id can be
    // followed from the request to the store (F-013 FR-033). Names and numbers only, never a value.
    // F-016: with the mail and documents mocks, the access services also hold the gateways "View source" reads through.
    const sourceMocks = context.outlook?.mail && context.documentsMock
      ? { outlook: { mail: context.outlook.mail, calendar: context.outlook.calendar }, documents: context.documentsMock, labels: context.labelsRun }
      : undefined;
    const access = createSimulatedAccessServices(context.profile.mode, needed(context.recordsMock, "The records mock"), (diagnostic) => {
      process.stdout.write(`${JSON.stringify({ source: "record-store-connector", ...diagnostic })}\n`);
    }, sourceMocks, context.notesWorkbooks?.workbooks, context.notesWorkbooks?.notes, (source, diagnostic) => {
      // The notes and workbooks connectors write the same kind of line: names and numbers only, with the request id (F-033 FR-041).
      process.stdout.write(`${JSON.stringify({ source, ...diagnostic })}\n`);
    });
    // A note of each access event beside its sending, so a test can see that a refusal was sent.
    const accessEventFacts: AccessEventFacts[] = [];
    const notedAccess = access && {
      ...access,
      sendEvents: (facts: AccessEventFacts) => { accessEventFacts.push(facts); return access.sendEvents(facts); },
    };
    // F-041: one connector and one set of stores for the backend and, below, the background service.
    const saas = createSimulatedSaasServices(context.profile.mode, {
      mock: needed(context.saasMock, "The SaaS mock"),
      secrets: needed(context.secrets, "The identity mock"),
      hubSettings: access && { gateway: access.gateway, tokens: needed(context.recordsMock, "The records mock").run.tokens },
      variables: context.env,
      harness: context.saasHarness,
    });
    Object.assign(context, { saas, accessEventFacts });
    // F-042: the person's tokens for the three wider-backend mocks, and CON-25. None unless the mode is simulated (fail closed).
    const wider = createSimulatedWiderBackendServices(context.profile.mode, {
      warehouse: needed(context.warehouseMock, "The warehouse mock"),
      database: needed(context.databaseMock, "The database mock"),
      reporting: needed(context.reportingMock, "The reporting mock"),
    }, new Set(seededUsers().map((user) => user.hubUserId)));
    // F-039: CON-19 for the four Dynamics routes. The user's Dynamics 365 token comes from the identity mock.
    const identity = needed(context.identity, "The identity mock");
    const dynamics = createSimulatedDynamicsServices(context.profile.mode, {
      mock: needed(context.dynamicsMock, "The Dynamics 365 mock"), variables: context.env, harness: context.dynamicsHarness,
      identity, identityUrl: `https://127.0.0.1:${portOf(identity.server)}`, certificate: context.tls.cert,
      controlCredential: () => needed(context.manager, "Mock control").getRun("default")?.credential.credential ?? "",
    });
    Object.assign(context, { dynamics });
    const powerAppClientIds = parsePowerAppClientIds(context.env.CON20_POWER_APP_CLIENT_IDS ?? (context.profile.mode === "simulated" ? POWER_APP_CLIENT_ID : undefined));
    const backendOptions = {
      profilePath: context.profilePath, port: context.ports.backend, certificatePath: context.tls.certificatePath, keyPath: context.tls.keyPath,
      access: notedAccess,
      referenceData: wider?.referenceData,
      saas: saas && {
        gate: saas.connector.gate, product: saas.connector, sources: saas.sources, requests: saas.requests,
        webhook: { inbox: saas.inbox, secrets: needed(context.secrets, "The identity mock"), ...webhookSettingsFromVariables(context.env) },
      },
      dynamics,
      // F-039 (CR-F039-03): the caller rule is always on in a started system. Simulated mode lists the simulated Power App
      // client unless the variable is set (an empty value means no Power App is accepted); other modes list none.
      powerAppClientIds,
      // F-029: the CON18_* settings come from this start's environment, as CON-11's do, so a test can record or withhold a condition.
      interfaceVariables: context.env,
      appActions: createSimulatedAppActionServices(context.profile.mode, { variables: context.env, powerAppClientIds, harness: context.powerAppsHarness }),
      // F-019 (T022): CON-11 to the assistant mock and the documents gateway, as the signed-in user.
      assistant: createSimulatedAssistantServices(
        context.profile.mode, needed(context.assistantMock, "The assistant mock"), needed(context.documentsMock, "The documents mock"), access,
        context.assistantHarness,
      ),
      elevation: createSimulatedElevationServices(context.profile.mode, securityEvents),
      // F-027: CON-10 to the reports mock, with the viewer's own token.
      reports: createSimulatedReportsServices(context.profile.mode, needed(context.reportsMock, "The reports mock"), context.reportsHarness),
      // F-009 (T031): the pick-up reads the identity mock through CON-01, built here because the backend never
      // imports the connector. Its events are queued in this process, like F-006's.
      pickupDirectory: createPickupDirectory(context.profile, needed(context.secrets, "The identity mock"), context.tls.cert),
      securityEvents,
      clock,
      jobControl: jobControlServices(jobVerifier),
      // F-045 (T095): CON-16 for the receipt reads, as the signed-in user's opening of an item; the started system's portal run is the one credential tried.
      receiptPortal: receiptPortalOf(context, () => clock.now()),
      // F-009 (T055): the elevation store `elevation-reconcile` fills is the one the active-elevation check reads.
      elevationStore,
      ...context.backendExtras,
    };
    const startedBackend = await startBackend(backendOptions);
    const server: SecureServer = startedBackend.server;
    const { directoryPickup, pickupHealth } = startedBackend;
    // F-014 (IPS-01): the internal-people sync runs after each pick-up from now on, not for the read at start, and on
    // demand through its job trigger. It reads the store from the access services as started (a test may swap them).
    const internalPeopleSync = startLocalInternalPeopleSync({
      profile: context.profile, secrets: needed(context.secrets, "The identity mock"), certificate: context.tls.cert,
      records: needed(context.recordsMock, "The records mock"), access: () => backendOptions.access, directoryPickup, clock,
    });
    const jobs = registerHubJobs(sharedJobTriggers, {
      clock, directoryPickup, pickupHealth,
      extra: { ...localSecurityJobs(environment, { outbox: securityEvents, elevationStore, clock }), "internal-people-sync": () => internalPeopleSync.runNow() },
    });
    const identityRun = () => needed(context.identity, "The identity mock").stateFor("default");
    Object.assign(context, { jobVerifier, hub: { clock, securityEvents, elevationStore, identityRun, directoryPickup, pickupHealth, internalPeopleSync, jobs } });
    const url = `https://127.0.0.1:${portOf(server)}`;
    return {
      name: "backend", url, stop: () => closeServer(server),
      ready: async () => {
        const status = await getStatus(`${url}/health/live`, context.tls.cert);
        if (status !== 200) throw new Error(`The backend's liveness check answered ${status}.`);
      },
    };
  },
};

/** F-012's flows mock starts listening after the backend (as F-004's start did). */
const flowsMock: SystemPart = {
  name: "flows-mock",
  async start(context) {
    const flows = needed(context.flows, "Mock control");
    await listenOnLoopback(flows.server, context.ports.flows);
    const url = `http://127.0.0.1:${portOf(flows.server)}`;
    return { name: "flows-mock", url, ready: nothingToCheck, stop: () => closeServer(flows.server) };
  },
};

/** The receipt reads of the BFF in a simulated start; nothing otherwise, so a receipt's status shows as not checked and no call is made. */
function receiptPortalOf(context: SystemContext, now: () => Date): ReturnType<typeof createSimulatedReceiptPortal> | undefined {
  const portal = context.publicSources?.["consultation-portal-mock"];
  if (context.profile.mode !== "simulated" || !portal) return undefined;
  return createSimulatedReceiptPortal({ portal: { url: portal.url, credential: portal.credential }, now });
}

/** What the background service needs to run the policy watch read; nothing outside a simulated start or when a mock it reads was not started. */
function policyWatchOf(context: SystemContext): NonNullable<Parameters<typeof startSimulatedBackground>[0]>["policyWatch"] {
  const feeds = context.publicSources?.["public-feeds-mock"];
  if (context.profile.mode !== "simulated" || !context.recordsMock || !feeds || !context.hub) return undefined;
  const { clock } = context.hub;
  return {
    services: createSimulatedPolicyWatch({ records: context.recordsMock, feeds: { url: feeds.url, credential: feeds.credential }, now: () => clock.now() }),
    triggers: sharedJobTriggers, clock,
  };
}

/** F-012's background service, given a flows-mock run credential as its CON-09 key (R-02) and the relay's verifier (F-009). */
const backgroundService: SystemPart = {
  name: "background-service",
  async start(context) {
    const flows = needed(context.flows, "Mock control");
    // F-039: CON-21 and its job, in a simulated start only. It reads the portal site mock as the service client, with
    // that client's credential from the vault stand-in.
    const identity = needed(context.identity, "The identity mock");
    context.portal = createSimulatedPortalServices(context.profile.mode, {
      mock: needed(context.portalMock, "The portal site mock"), secrets: needed(context.secrets, "The identity mock"),
      identityUrl: `https://127.0.0.1:${portOf(identity.server)}`, identityCertificatePem: context.tls.cert.toString("utf8"),
      variables: context.env, harness: context.portalHarness,
    });
    const background = await startSimulatedBackground({
      portal: context.portal,
      port: context.ports.background, con09Key: flows.createRun().credential, flowsUrl: context.addresses["flows-mock"],
      // F-009 (T047): the verifier the backend's job-control relay mints its tokens with.
      verifier: needed(context.jobVerifier, "The backend"),
      saas: context.saas,
      // F-021 (CR-F021-06): the reminder check reads the records mock as its own identity, in a simulated start only.
      reminders: context.profile.mode === "simulated" && context.recordsMock ? createSimulatedReminderReads(context.recordsMock) : undefined,
      // F-032 (CR-F032-08): the `notification-send` job, against the records mock and the Teams mock, in a simulated start only.
      notifications: context.profile.mode === "simulated" && context.recordsMock && context.teamsMock
        ? createSimulatedNotificationSend({ records: context.recordsMock, teams: context.teamsMock })
        : undefined,
      reminderClock: context.reminderClock,
      // F-045 (T095, CR-F045-12): the policy watch read, with its `tick` trigger. It reads the started feeds mock as CON-15 and writes the records mock as its own identity.
      policyWatch: policyWatchOf(context),
    });
    context.background = background;
    const url = `http://127.0.0.1:${background.service.port}`;
    return {
      name: "background-service", url, stop: () => background.service.halt(),
      ready: async () => {
        const reply = await fetch(`${url}/health/live`);
        if (reply.status !== 200) throw new Error(`The background service's liveness check answered ${reply.status}.`);
      },
    };
  },
};

/**
 * The web app through Vite's JavaScript API (R-03), with the started backend behind its `/api` proxy and the web
 * settings of the started profile. A run that sets SRIH_PROFILE (F-010's profile runs) keeps that profile's web settings.
 */
const webApp: SystemPart = {
  name: "web-app",
  async start(context) {
    const { createServer } = await import("vite");
    const webProfile = process.env.SRIH_PROFILE === undefined ? context.profilePath : resolve(process.env.SRIH_PROFILE);
    const settings = pickWebSettings(JSON.parse(readFileSync(webProfile, "utf8")), process.env.SRIH_BUILD_VERSION ?? "local");
    const server = await createServer({
      configFile: VITE_CONFIG,
      logLevel: "silent",
      clearScreen: false,
      define: { __SRIH_WEB_SETTINGS__: JSON.stringify(settings) },
      server: { port: Number(new URL(context.webOrigin).port), strictPort: true, proxy: { "/api": { target: context.addresses.backend }, "/bff": { target: context.addresses.backend } } },
    });
    await server.listen();
    return {
      name: "web-app", url: context.webOrigin, stop: () => server.close(),
      ready: async () => {
        const status = await getStatus(`${context.webOrigin}/`, context.tls.cert);
        if (status !== 200) throw new Error(`The web app answered ${status}.`);
      },
    };
  },
};

/** The parts in LS-02 order. */
export function systemDefinition(): SystemStep[] {
  return [
    mockControl,
    identityMock,
    recordStore,
    documentStore,
    assistantMock,
    reportsMock,
    messagingMock,
    warehouseMock,
    databaseMock,
    reportingMock,
    outlookMail,
    outlookCalendar,
    publicFeedsMock,
    consultationPortalMock,
    onenoteNotes,
    excelWorkbooks,
    teamsMock,
    saasProductMock,
    dynamicsMock,
    portalSiteMock,
    appClientMock,
    assistantClient,
    {
      together: [
        directCallProxy, scenarioEngine, ringFenceProbe,
        // F-017 (ADR-F017-02): the mail and calendar seeds have their own mocks above, so no generic part is made for them.
        ...seedNames().filter((seed) => !OUTLOOK_SEEDS.has(seed)).map(seededMock),
        ...SEEDLESS_BACKENDS.map(seedlessMock),
      ],
    },
    backend,
    flowsMock,
    backgroundService,
    webApp,
  ];
}

/** The name of every part, in the order the start writes their lines. */
export function systemPartNames(): string[] {
  return systemDefinition().flatMap((step) => ("together" in step ? step.together : [step]).map((part) => part.name));
}

/** A temporary folder for one start's files (a rewritten profile). */
export function startFolder(): string {
  return mkdtempSync(join(tmpdir(), "srih-local-system-"));
}

/**
 * The background service's port. When the profile names it for F-009's job-control relay (`jobControl.baseUrl`), the
 * service listens there, so the relay reaches it; otherwise JOB_CONTROL_PORT, then F-012's default 3100.
 */
function backgroundPort(profile: EnvironmentProfile, env: Record<string, string | undefined>): number {
  if (profile.jobControl) return Number(new URL(profile.jobControl.baseUrl).port);
  return Number(env.JOB_CONTROL_PORT ?? 3100);
}

/** The settings ports (the command) or free ones (the helper) for every part. */
export function settingsPorts(settings: SimulationSettings, profile: EnvironmentProfile, env: Record<string, string | undefined>): PortPlan {
  return {
    mockControl: Number(new URL(settings.mockControlUrl).port),
    identity: Number(new URL(profile.identity.trustedIssuer).port),
    records: Number(env.RECORDS_MOCK_PORT ?? 3443),
    documents: Number(env.DOCUMENTS_MOCK_PORT ?? DEFAULT_DOCUMENTS_MOCK_PORT),
    assistant: Number(env.ASSISTANT_MOCK_PORT ?? DEFAULT_ASSISTANT_MOCK_PORT),
    reports: Number(env.REPORTS_MOCK_PORT ?? DEFAULT_REPORTS_MOCK_PORT),
    messaging: Number(env.MESSAGING_MOCK_PORT ?? DEFAULT_MESSAGING_MOCK_PORT),
    outlookMail: Number(env.OUTLOOK_MAIL_MOCK_PORT ?? DEFAULT_OUTLOOK_MAIL_MOCK_PORT),
    outlookCalendar: Number(env.OUTLOOK_CALENDAR_MOCK_PORT ?? DEFAULT_OUTLOOK_CALENDAR_MOCK_PORT),
    publicFeeds: Number(env.PUBLIC_FEEDS_MOCK_PORT ?? DEFAULT_PUBLIC_FEEDS_MOCK_PORT),
    consultationPortal: Number(env.CONSULTATION_PORTAL_MOCK_PORT ?? DEFAULT_CONSULTATION_PORTAL_MOCK_PORT),
    onenoteNotes: Number(env.ONENOTE_NOTES_MOCK_PORT ?? DEFAULT_ONENOTE_NOTES_MOCK_PORT),
    excelWorkbooks: Number(env.EXCEL_WORKBOOKS_MOCK_PORT ?? DEFAULT_EXCEL_WORKBOOKS_MOCK_PORT),
    teams: Number(env.TEAMS_MOCK_PORT ?? DEFAULT_TEAMS_MOCK_PORT),
    saas: Number(env.SAAS_MOCK_PORT ?? DEFAULT_SAAS_MOCK_PORT),
    warehouse: Number(env.WAREHOUSE_MOCK_PORT ?? DEFAULT_WAREHOUSE_MOCK_PORT),
    database: Number(env.DATABASE_MOCK_PORT ?? DEFAULT_DATABASE_MOCK_PORT),
    reportingTool: Number(env.REPORTING_TOOL_MOCK_PORT ?? DEFAULT_REPORTING_MOCK_PORT),
    dynamics: Number(env.DYNAMICS_MOCK_PORT ?? DEFAULT_DYNAMICS_MOCK_PORT),
    portalSite: Number(env.PORTAL_SITE_MOCK_PORT ?? DEFAULT_PORTAL_MOCK_PORT),
    appClient: Number(env.APP_CLIENT_MOCK_PORT ?? DEFAULT_APP_CLIENT_MOCK_PORT),
    proxy: settings.proxyPort,
    engine: settings.scenarioEnginePort,
    backend: 4443,
    flows: Number(env.FLOWS_MOCK_PORT ?? 3007),
    background: backgroundPort(profile, env),
    web: 5173,
  };
}
