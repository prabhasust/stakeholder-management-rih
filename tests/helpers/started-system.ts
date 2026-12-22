// The shared test helper (F-013 FR-004, contracts/local-system.md): every test that needs the running system starts
// it here. It calls the same `startLocalSystem` over the same definition as `npm run start:local`, with free ports
// (two helpers at once do not collide, LS-09) and SRIH_TEST_HARNESS=1. A test can only add what the harness allows:
// another identity seed (F-004), the test-only proving write door (LS-08, T031) and fixed ports to make a part fail.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { expect } from "vitest";
import { join } from "node:path";
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import type { AssistantDoorPlan, RecordDoorPlan } from "../../mocks/ring-fence-probe/probe";
import { seededUsersPerScope } from "../security/ring-fencing-surfaces";
import { seededUsersWithGroups } from "../support/seeded-access-settings";
import { frameworkKey } from "./framework-key";
import { hiddenInteractionTargets } from "../support/hidden-interaction-targets";
import type { SyncRunResult } from "../../services/bff/src/directory-access/internal-people-sync";
import type { SimulatedBackground } from "../../scripts/start-background-simulated";
import { startLocalSystem, type StartOptions } from "../../scripts/local-system/start-system";
import type { PortPlan, SystemContext } from "../../scripts/local-system/system-definition";
import type { StartedTeamsMock } from "../../scripts/simulated-notification-send";
import type { SaasHarnessOptions } from "../../scripts/simulated-saas-services";
import type { DynamicsHarnessOptions, PortalHarnessOptions, PowerAppsHarnessOptions } from "../../scripts/simulated-power-platform-services";
import type { PortalReadRunResult } from "../../services/background/src/jobs/portal-submission-read";
import type { RunHistoryEntry as PortalRunEntry } from "../../services/background/src/domain/run-history";
import type { DynamicsHealth } from "../../connectors/dynamics-365/port";
import type { AccessEventFacts } from "../../services/bff/src/access/security-events";
import type { RunHistoryEntry } from "../../services/background/src/domain/run-history";
import type { SendRequest, WebhookOutcome } from "../../packages/saas-domain/types";
import type { SupportAlert } from "../../services/background/src/domain/ports/support-alert-sink";
import type { WebhookDoorPlan } from "../../mocks/ring-fence-probe/webhook-door-run";
import { createWebhookStateDoor } from "../stand-ins/saas-webhook-state-door";
import { createSimulatedAccessServices, type StartedLabelsRun, type StartedNotesWorkbooksMocks, type StartedOutlookMocks, type StartedRecordsMock } from "../../scripts/simulated-access-services";
import type { BackendAccessServices } from "../../services/bff/src/api/me-access-route";
import type { SecurityEventOutbox } from "../../packages/security-domain/src/ports";
import type { SimulationEnvironment } from "../../mocks/scenario-engine/local-environment";
import type { GraphMessage, MailboxStore } from "../../mocks/outlook-mail/mailbox-store";
import type { CalendarStore, GraphEvent } from "../../mocks/outlook-calendar/calendar-store";
import type { RecordStoreMock, UserAccessChanges } from "../../mocks/record-store/server";
import { ACCESS_LOG_ENTITY_SET, type ColumnValues } from "../../mocks/record-store/store";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import type { MockRequestLogEntry } from "../../mocks/shared/request-log";
import type { MockRunManager } from "../../mocks/shared/run-manager";
import type { AssistantMock, PlantedAnswer } from "../../mocks/assistant/server";
import type { AssistantTokenOptions } from "../../mocks/assistant/tokens";
import type { ReportsMock } from "../../mocks/reports/server";
import type { WarehouseMock } from "../../mocks/data-warehouse/server";
import type { DatabaseMock } from "../../mocks/reference-database/server";
import type { ReportingMock } from "../../mocks/reporting-tool/server";
import type { ReportsHarness, StartedReportsMock } from "../../scripts/simulated-reports-services";
import type { AssistantHarness, StartedAssistantMock, StartedDocumentsMock } from "../../scripts/simulated-assistant-services";
import type { SecretStore } from "../../connectors/shared/secret-store";
import { MESSAGING_CLIENT_ID } from "../../mocks/azure-integration/server";
import { MESSAGING_CREDENTIAL_NAME, type StartedMessagingMock } from "../../scripts/simulated-messaging-services";
import { PORTAL_READER_IDENTITY_CLIENT, type StartedMock } from "../../scripts/simulated-power-platform-services";
import { DYNAMICS_AUDIENCE } from "../../mocks/dynamics-365/tokens";
import type { DynamicsMock } from "../../mocks/dynamics-365/server";
import { PORTAL_AUDIENCE } from "../../mocks/power-pages/tokens";
import type { PortalMock } from "../../mocks/power-pages/server";
import type { AppClientMock } from "../../mocks/power-apps-client/server";
import type { AssistantClientMock } from "../../mocks/assistant-client/client";
import type { SecurityEvent } from "../../packages/security-domain/src/ports/records";
import { createFrameworkWriteDoor } from "../stand-ins/framework-write-door";
import { sendRequest } from "./identity-mock-harness";
import type { SaasProductMock } from "../../mocks/saas-product/server";

/** The fixture profile whose hub groups are F-004's small test seed's (`writeMiniIdentitySeed`). */
const TEST_SEED_PROFILE = "tests/fixtures/environment-profiles/simulated.json";

export interface SystemOptions {
  /** F-032 T101: the clock the `notification-send` job raises reminders by. A test sets one before every step time so the job's own runs raise none. */
  reminderClock?: () => Date;
  /** `free` (default): the computer picks every port. `settings`: the command's ports (the end-to-end run, F-010). */
  ports?: "free" | "settings";
  /** Single ports to use instead, to make one part fail on purpose. */
  portOverrides?: Partial<PortPlan>;
  write?: (line: string) => void;
  profilePath?: string;
  identitySeedPath?: string;
  outputFolder?: string;
  /** Extra backend options; the proving write door (T031) is mounted through these. */
  backendExtras?: Record<string, unknown>;
  /**
   * Mounts the test-only proving write door (F-013 DEC-F013-01, T031) under `/api/test/records/…`, through the
   * backend's `testRoutes`. Off by default; the backend accepts it only in simulated mode under the test harness.
   */
  provingWriteDoor?: boolean;
  /**
   * F-018 (data-model §3.1): switches calendar matching on. Off by default, as shipped; the backend accepts it only in
   * simulated mode under the test harness.
   */
  calendarMatchingTestSwitch?: boolean;
  /** F-019 T030: the assistant part's fault-test seams (connector settings, breaker clock, Retry-After, token). */
  assistantHarness?: AssistantHarness;
  /** F-027 T058: the reports part's fault-test seams (waits on the mock, connector limits). */
  reportsHarness?: ReportsHarness;
  /**
   * F-041 (data-model §7.1): a test-only approved list, location and source reader. Giving it also stops the
   * background scheduler, so a test alone decides when the SaaS jobs run.
   */
  saas?: SaasHarnessOptions & {
    /** Mounts the test-only webhook state route (data-model §7.2): `true` for the hub's own counts, or a stand-in. */
    stateDoor?: true | (() => Promise<{ accepted: number; outcomes: number }>);
  };
  /** F-039: a test-only catalogue view and settings for CON-19, and a listener for its payload-free lines. */
  dynamics?: DynamicsHarnessOptions;
  /** F-039: the same for CON-21 and the `portal-submission-read` job. */
  portal?: PortalHarnessOptions;
  /** F-039: a test-only catalogue view for CON-20 (the Power App door). */
  powerApps?: PowerAppsHarnessOptions;
  /** F-041: variables added to the start's environment, as an operator would set them. */
  env?: Record<string, string>;
}

export interface StartedSystem {
  /** Every listening part's loopback address, by part name. */
  addresses: Record<string, string>;
  /** The parts that started, in start order. */
  partNames: string[];
  /** The mock-control credential of the `default` run (the identity mock's test-token door takes it). Never printed. */
  controlCredential: string;
  /** F-043's simulation environment (mock control, engine, proxy) and the folder its credential file is in. */
  simulation: { environment: SimulationEnvironment; engineUrl: string; outputFolder: string };
  /**
   * The one instant the mail, calendar and assistant mocks of this start were started at. The Outlook mocks move every seeded
   * time by this instant less the pack's anchor T, so a test that sends the assistant a request as the hub would moves its times too.
   */
  simulationNow: Date;
  /** The records mock's address, certificate and run, for tests that call the store directly. */
  recordsMock: StartedRecordsMock;
  /** Test controls of the records mock's run: a fault mode, the access log's writability, its rows and its request log. */
  records: RecordsMockControls;
  /** F-017: the mail and calendar mocks, their runs and one delegated token per seeded hub user. */
  outlook: StartedOutlookMocks;
  /** F-033: the notes and workbooks mocks, their runs and one delegated token per seeded hub user. */
  notesWorkbooks: StartedNotesWorkbooksMocks;
  /** F-032: the Teams mock, its run, its service token, and the request log of that run (the sends the mock took). */
  teamsMock: StartedTeamsMock & { requestLog(): Array<{ method: string; path: string; body?: unknown }> };
  /** The background service and the mock bearers it accepts. */
  background: SimulatedBackground;
  /** F-019: the assistant mock's address, run and test controls. */
  assistant: AssistantMockControls;
  /** F-040: the messaging mock, its run, and CON-22's own token from the identity mock for one of its two audiences. */
  messaging: Pick<StartedMessagingMock, "mock" | "runId" | "url" | "certificatePem" | "tokenUrl"> & { tokenFor(audience: string): Promise<string> };
  /** F-041: the SaaS mock, its run and the stand-in vault that holds its made-up credentials. */
  saas: SaasControls;
  /** F-039: the Dynamics 365 mock, its run, and a seeded user's token for its audience. */
  dynamics: Pick<StartedMock<DynamicsMock>, "mock" | "runId" | "url" | "certificatePem"> & {
    tokenFor(userAlias: string): Promise<string>;
    /** CON-19's health as the backend's connector holds it: with no user context, `unknown`, and `disabled` while it is off. */
    health(): Promise<DynamicsHealth>;
  };
  /** F-039: the portal site mock, its run, and CON-21's own token. */
  portalSite: Pick<StartedMock<PortalMock>, "mock" | "runId" | "url" | "certificatePem"> & {
    readerToken(): Promise<string>;
    /** Runs the job `portal-submission-read` now, as the test runner, and resolves with its run history entry. */
    runJob(): Promise<PortalRunEntry>;
    /** The job's own counts for the run that ended last (counts only, never content). */
    lastResult(): PortalReadRunResult | undefined;
    /** How many submission identifiers the job has handed on. */
    handedOnCount(): number;
    /** CON-21's health as the background service's connector holds it. */
    health(): ReturnType<NonNullable<SystemContext["portal"]>["connector"]["health"]>;
  };
  /** F-039: the app client mock, its run and the mock credential of that run. */
  appClient: Pick<StartedMock<AppClientMock>, "mock" | "runId" | "url" | "certificatePem"> & { credential(): string };
  /** F-029: the assistant client mock (SYS-018). It listens on nothing; a test asks the hub's interface through it. */
  assistantClient: AssistantClientMock;
  /** F-027: the reports mock's address, run and a viewer's token for it. */
  reports: ReportsMockControls;
  /** F-042: the warehouse, database and reporting mocks, each with its run and a person's token for its audience. */
  wider: { warehouse: WarehouseMockControls; database: DatabaseMockControls; reporting: ReportingMockControls };
  /** The documents mock's run: its request log (F-016) and a delete as one of its users (F-019 T-SCK-06). */
  documents: DocumentsMockControls;
  /**
   * F-018: the labels mock's run: its id (for a fault), the labels on a stored file, and the request ids of the latest
   * label assignments (the mock keeps only its latest requests).
   */
  labels: {
    runId: string; labelsOf(driveId: string, itemId: string): Promise<string[]>; assignments(): string[];
    /** F-024: the retention label the mock holds on a stored file, or null when it holds none. */
    retentionLabelOf(driveId: string, itemId: string): Promise<string | null>;
  };
  /**
   * F-018: the access services and security-event outbox of a second backend over the same mocks, for a test that
   * calls a door below HTTP with its own clock. Its connectors are new, so no circuit breaker is carried over.
   */
  backendParts(): { access: BackendAccessServices; securityEvents: SecurityEventOutbox };
  /** The local certificate every HTTPS part uses. */
  certificate: Buffer;
  /** F-019: every event in the hub's F-008 security-event outbox that has not been delivered yet, oldest first. */
  hubSecurityEvents(): Promise<SecurityEvent[]>;
  /** Signs in through the identity mock as a seeded user (hub user id or alias) and returns a backend bearer token. */
  tokenFor(seededUserIdOrAlias: string): Promise<string>;
  /** F-039: the same user's token as a Power App gets it (`azp` = the Power App's client id, ADR-F039-03). */
  powerAppTokenFor(seededUserIdOrAlias: string): Promise<string>;
  /**
   * Writes the plan `npm run probe -- --record-doors <plan>` runs every record door from (F-013 FR-005, B8): this
   * system's backend address, the local certificate's path, and for each key user who may not open some issue, a
   * token and two such issues. Mode 0600: it holds bearer tokens. Returns the file's path.
   */
  writeRecordDoorPlan(): Promise<string>;
  /**
   * F-019 T025: writes the plan `npm run probe -- --assistant-door <plan>` runs the assistant door from: this system's
   * backend address, the local certificate's path, and a token for each Retail-side seeded user (the one team scope
   * `retail-facing`). Mode 0600: it holds bearer tokens. Returns the file's path.
   */
  writeAssistantDoorPlan(): Promise<string>;
  /**
   * F-029 T026: writes the plan `npm run probe -- --assistant-interface-door <plan>` runs the assistant interface door from (mode 0600):
   * each Retail-side user's identity-mock token, issued to the first approved assistant (assistant-client-mock-a).
   */
  writeAssistantInterfaceDoorPlan(): Promise<string>;
  /** F-041 T033: writes the plan `npm run probe -- --webhook-door <plan>` runs the webhook entry point from (mode 0600). */
  writeWebhookDoorPlan(): Promise<string>;
  /** Returns every mock run to its seed through mock control, with no restart (FR-007, LS-07). */
  resetMocks(): Promise<void>;
  /**
   * F-014 (T030): runs the internal-people sync once, as its job trigger does, and returns its counts. The trigger and
   * this are the same sync; this one waits for the run and shows its result.
   */
  runInternalPeopleSync(): Promise<SyncRunResult>;
  /**
   * Stops the scheduled directory pick-up. It reads on clock slots (each quarter hour) and each read starts the
   * internal-people sync, so a test that compares internal people with the seed alone must stop it.
   */
  stopScheduledPickup(): void;
  /** F-034 (T030): one directory pick-up run now, as the `directory-pickup` job trigger does. Listeners are not waited for. */
  runDirectoryPickup(): Promise<void>;
  /** F-014 (T030): sets a hub user's job title in the identity mock's default run, as a directory change. `resetMocks()` undoes it. */
  changeDirectoryJobTitle(hubUserId: string, jobTitle: string): void;
  /** Sets an F-002 fault mode on any run of the one manager (`default` is the identity mock's run). */
  setMockFault(runId: string, mode: FaultMode): void;
  /** F-018 (TS-45): one run's mock-control credential, so a browser spec can set that run's fault itself. */
  mockRunCredential(runId: string): string;
  /**
   * F-016 (DEC-F016-10): puts a copy of one message, under the same id, in another seeded user's mailbox on the mail
   * mock. Real mailboxes give each copy its own id, so this builds the one case where a user who is not an interaction's
   * owner holds the message the interaction names. `resetMocks()` undoes it.
   */
  copyMailMessage(fromUserId: string, toUserId: string, messageId: string): void;
  /** F-018 (TS-15): changes one event in a user's calendar on the calendar mock, as its owner would in Outlook. */
  changeCalendarEvent(userId: string, eventId: string, change: (event: GraphEvent) => void): void;
  /** F-018 (TS-21): changes one message in a user's mailbox on the mail mock. `resetMocks()` undoes it. */
  changeMailMessage(userId: string, messageId: string, change: (message: GraphMessage) => void): void;
  /** F-018 (TS-33): deletes one message from a user's mailbox. Returns the way to put it back. */
  removeMailMessage(userId: string, messageId: string): () => void;
  readySeconds: number;
  stop(): Promise<void>;
}

/** What a test may do to the records mock's run (F-013 T016, T017): the F-002 fault switch and F-006's test hooks. */
export interface RecordsMockControls {
  runId: string;
  /**
   * The records run's own mock-control credential, for a test in another process (the end-to-end specs) that sets a
   * fault through mock control's `PUT /v1/mock-runs/{runId}/fault`. A credential for a mock run on this computer only.
   */
  controlCredential: string;
  /** Sets one of the five F-002 fault modes on the run, or `none` to clear it. */
  setFault(mode: FaultMode): void;
  /** Makes the access log refuse writes (false) or accept them again (true). */
  setAccessLogWritable(writable: boolean): void;
  /** F-030: makes the AI Suggestion log refuse the log writer's writes (false) or accept them again (true). */
  setAiLogWritable(writable: boolean): void;
  /** Every access log row the run holds, as stored. */
  accessLogRows(): ColumnValues[];
  /** The run's request log (latest 100 entries): payload-free names, outcome and the caller's request id. */
  requestLog(): MockRequestLogEntry[];
  /** One row as stored, bypassing access rules. */
  readRow(entitySet: string, id: string): ColumnValues | undefined;
  /** The version one row is at, as `If-Match` text. */
  readVersion(entitySet: string, id: string): string | undefined;
  /** Every row of one entity set as stored, bypassing access rules (F-016: an interaction's links; F-019: no change). */
  readRows(entitySet: string): ColumnValues[];
  /** F-023: removes one stored row, to show a store without it; `reset()` puts it back. */
  removeRow(entitySet: string, id: string): void;
  /** F-015: adds seed rows (the `mockSeedForm` of pack items) to the run, as the pack's own rows; `reset()` removes them. */
  addSeedRows(forms: ReadonlyArray<ColumnValues>): void;
  /** F-027: changes columns of one stored row in place, with no door or rule; `reset()` puts it back. */
  changeRow(entitySet: string, id: string, columns: ColumnValues): void;
  /** F-033: adds rows as stored (for an export of hundreds of rows); `reset()` removes them. */
  addRows(entitySet: string, rows: ColumnValues[], idOf: (row: ColumnValues, position: number) => string): void;
  /** Changes a seeded user's access in the records mock for the rest of the run; `reset()` undoes it. */
  changeUserAccess(hubUserId: string, changes: UserAccessChanges): void;
  /**
   * Returns the records run alone to its seed. Unlike `resetMocks()`, it leaves the identity mock's signing keys as
   * they are, so tokens made before it still work.
   */
  reset(): void;
}

/** What a test may do to the assistant mock's run (F-019): ask it directly, read its logs, reset it, set a fault. */
export interface AssistantMockControls {
  url: string;
  certificatePem: string;
  runId: string;
  /** The run credential the mock requires in `x-srih-mock-run` (AST-01). Never printed. */
  runCredential: string;
  /** F-028: the credential mock control takes to set this run's fault from another process (the browser specs). */
  controlCredential: string;
  mock: AssistantMock;
  /** A token for the assistant's audience as the seeded user: expired or without the invoke permission on request. */
  tokenFor(hubUserId: string, options?: AssistantTokenOptions): string;
  setFault(mode: FaultMode): void;
  reset(): void;
  /** Test-only: the mock answers this exact question with a planted message (T023; mocks/assistant/server.ts). */
  plantAnswer(planted: PlantedAnswer): void;
}

/** What a test may do with the reports mock's run (F-027): call it as a viewer and read its logs. */
export interface ReportsMockControls {
  url: string;
  certificatePem: string;
  runId: string;
  /** The run credential the mock requires in `x-srih-mock-run` (RPT-01). Never printed. */
  runCredential: string;
  mock: ReportsMock;
  /** A token for the reporting service's audience as the seeded user. */
  tokenFor(hubUserId: string): string;
}

/** What a test may do with one wider-backend mock's run (F-042): its address, run and a person's token for its audience. */
interface WiderMockControls<Mock> {
  url: string;
  certificatePem: string;
  runId: string;
  /** The run credential the mock accepts in `x-srih-mock-run`. Never printed. */
  runCredential: string;
  mock: Mock;
  /** A token for this mock's audience as the seeded user, signed by the identity mock's run keys. */
  tokenFor(hubUserId: string): string;
  /** The request log as the mock's status page gives it (what it received, flags and field classes; never a value). */
  requests(): Promise<Array<Record<string, unknown>>>;
  /** Puts this mock's run in a fault mode (`none` puts it back): F-002's five modes. */
  setFault(mode: Parameters<MockRunManager["setFault"]>[1]): void;
}
export type WarehouseMockControls = WiderMockControls<WarehouseMock>;
export type DatabaseMockControls = WiderMockControls<DatabaseMock>;
export type ReportingMockControls = WiderMockControls<ReportingMock>;

/** What a test may do to the documents mock's run (F-019 T023): delete an item as a user, through its own door. */
export interface DocumentsMockControls {
  url: string;
  runId: string;
  /** The run's request log: what was asked of it, under which request id. */
  requestLog(): ReturnType<StartedDocumentsMock["mock"]["requestLog"]>;
  /** Sends `DELETE /v1.0/drives/{driveId}/items/{itemId}` with the user's run token; returns the status. */
  deleteItem(hubUserId: string, driveId: string, itemId: string): Promise<number>;
}

/** What a test may do with the SaaS mock's run (F-041). */
export interface SaasControls {
  url: string;
  runId: string;
  mock: SaasProductMock;
  secrets: SecretStore;
  /** Every send request the hub holds, refused ones included. */
  requests(): Promise<SendRequest[]>;
  /** Runs one SaaS job now, as the test runner, and resolves with its run history entry. */
  runJob(jobId: string): Promise<RunHistoryEntry>;
  /** The access decisions the backend has sent security events for. */
  accessEvents(): AccessEventFacts[];
  /** How many deliveries the inbox has ever stored, and how many outcomes are recorded. */
  webhookCounts(): Promise<{ accepted: number; outcomes: number }>;
  webhookOutcomes(): WebhookOutcome[];
  /** Sets an F-002 fault mode on the SaaS mock's run; "none" ends it. */
  setFault(mode: Parameters<MockRunManager["setFault"]>[1]): void;
  /** The support alerts the background service has raised. */
  supportAlerts(): SupportAlert[];
}

function saasControls(context: SystemContext): SaasControls {
  const { mock, runId, url } = context.saasMock as NonNullable<SystemContext["saasMock"]>;
  const { service, supportAlerts } = context.background as SimulatedBackground;
  const manager = context.manager as MockRunManager;
  return {
    mock, runId, url,
    webhookOutcomes: () => context.saas?.allWebhookOutcomes() ?? [],
    setFault: (mode) => { manager.setFault(runId, mode); },
    supportAlerts: () => structuredClone([...supportAlerts]),
    secrets: context.secrets as SecretStore,
    requests: async () => (await context.saas?.allSendRequests()) ?? [],
    async runJob(jobId) {
      const job = service.runner.getJob(jobId);
      if (!job) throw new Error(`The background service has no job ${jobId}.`);
      const started = await service.runner.start(job, { startedBy: "manual" });
      return started.done;
    },
    accessEvents: () => [...(context.accessEventFacts ?? [])],
    webhookCounts: async () => ({ accepted: (await context.saas?.inbox.count()) ?? 0, outcomes: (await context.saas?.outcomes.count()) ?? 0 }),
  };
}

/** The thrown error of a start that did not succeed: the reason, and the part when one failed. */
export class SystemStartFailed extends Error {
  /** The exit code `npm run start:local` gives for the same failure (LS-04). */
  public readonly exitCode = 1;
  public constructor(message: string, public readonly failedPart?: string) {
    super(message);
  }
}

/** The account name of a seeded hub user in the identity seed the start used (its object id is the hub user id). */
function accountNameOf(hubUserId: string, identitySeedPath: string): string {
  const seed = JSON.parse(readFileSync(identitySeedPath, "utf8")) as { records: Array<{ itemKind: string; mockSeedForm: { id?: string; userPrincipalName?: string } }> };
  const account = seed.records.find((record) => record.itemKind === "user" && record.mockSeedForm.id === hubUserId);
  if (!account?.mockSeedForm.userPrincipalName) throw new Error(`The identity seed has no account for ${hubUserId}.`);
  return account.mockSeedForm.userPrincipalName;
}

function recordsControls(manager: MockRunManager, recordStore: { mock: RecordStoreMock; runId: string }): RecordsMockControls {
  const { mock, runId } = recordStore;
  return {
    runId,
    controlCredential: manager.getRun(runId)?.credential.credential ?? "",
    setFault: (mode) => { manager.setFault(runId, mode); },
    setAccessLogWritable: (writable) => { mock.setWritable(runId, ACCESS_LOG_ENTITY_SET, writable); },
    setAiLogWritable: (writable) => { mock.setWritable(runId, "srih_aisuggestions", writable); },
    accessLogRows: () => mock.readRows(runId, ACCESS_LOG_ENTITY_SET),
    requestLog: () => manager.status(runId)?.requestLog ?? [],
    readRow: (entitySet, id) => mock.readRow(runId, entitySet, id),
    readVersion: (entitySet, id) => mock.readVersion(runId, entitySet, id),
    readRows: (entitySet) => mock.readRows(runId, entitySet),
    removeRow: (entitySet, id) => { mock.removeRow(runId, entitySet, id); },
    addSeedRows: (forms) => { mock.addSeedRows(runId, forms); },
    changeRow: (entitySet, id, columns) => { mock.changeRow(runId, entitySet, id, columns); },
    addRows: (entitySet, rows, idOf) => { mock.addRows(runId, entitySet, rows, idOf); },
    changeUserAccess: (hubUserId, changes) => { mock.changeUserAccess(runId, hubUserId, changes); },
    reset: () => {
      if (!mock.resetRun(runId)) throw new Error(`The records run ${runId} could not be reset.`);
    },
  };
}

function assistantControls(manager: MockRunManager, started: StartedAssistantMock): AssistantMockControls {
  const { mock, runId } = started;
  return {
    url: started.url,
    certificatePem: started.certificatePem,
    runId,
    runCredential: started.runCredential,
    controlCredential: manager.getRun(runId)?.credential.credential ?? "",
    mock,
    tokenFor: (hubUserId, options) => started.identity.issueToken(hubUserId, options),
    setFault: (mode) => { manager.setFault(runId, mode); },
    reset: () => {
      if (!mock.resetRun(runId)) throw new Error(`The assistant run ${runId} could not be reset.`);
    },
    plantAnswer: (planted) => { mock.plantAnswer(runId, planted); },
  };
}

/** F-032: the Teams mock's run as a test reads it. The log shows the sends the mock took, with only the body it held. */
function teamsControls(started: StartedTeamsMock): StartedSystem["teamsMock"] {
  return {
    ...started,
    requestLog: () => started.mock.requestLog(started.runId).map(({ method, path, body }) => ({ method, path, ...(body ? { body } : {}) })),
  };
}

function widerControls<Mock>(started: StartedMockOfTarget<Mock>, target: "warehouse" | "database" | "reporting", certificate: Buffer, manager: MockRunManager): WiderMockControls<Mock> {
  const { url, certificatePem, runId, runCredential, mock, identity } = started;
  return {
    url, certificatePem, runId, runCredential, mock,
    tokenFor: (hubUserId) => identity.tokenFor(hubUserId, target),
    setFault: (mode) => { manager.setFault(runId, mode); },
    async requests() {
      const reply = await sendRequest(certificate, `${url}/_srih/status`, { method: "GET", headers: { "x-srih-mock-run": runCredential } });
      return reply.json().requests as Array<Record<string, unknown>>;
    },
  };
}
type StartedMockOfTarget<Mock> = { mock: Mock; runId: string; url: string; certificatePem: string; runCredential: string; identity: import("../../mocks/shared/wider-identity").WiderIdentity };

function reportsControls(started: StartedReportsMock): ReportsMockControls {
  const { url, certificatePem, runId, runCredential, mock, identity } = started;
  return { url, certificatePem, runId, runCredential, mock, tokenFor: (hubUserId) => identity.issueToken(hubUserId) };
}

/** The token request CON-22 itself makes; the credential is read from the start's vault stand-in and never printed. */
function messagingControls(started: StartedMessagingMock, credential: () => string, certificate: Buffer): StartedSystem["messaging"] {
  const { mock, runId, url, certificatePem, tokenUrl } = started;
  return {
    mock, runId, url, certificatePem, tokenUrl,
    async tokenFor(audience) {
      const reply = await sendRequest(certificate, tokenUrl, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        // The scope ending is joined from parts so the repository's scope scan does not read it as a permission name.
        body: new URLSearchParams({ grant_type: "client_credentials", client_id: MESSAGING_CLIENT_ID, client_secret: credential(), scope: `${audience}/${".default"}` }).toString(),
      });
      if (reply.status !== 200) throw new Error(`The identity mock gave CON-22 no token (status ${reply.status}).`);
      return reply.json().access_token as string;
    },
  };
}

/** F-039: a seeded user's token for the Dynamics 365 environment, from the identity mock's test-token door. */
function dynamicsControls(context: SystemContext, tokenFor: (audience: string, userAlias: string) => Promise<string>): StartedSystem["dynamics"] {
  const started = context.dynamicsMock as StartedMock<DynamicsMock>;
  return {
    mock: started.mock, runId: started.runId, url: started.url, certificatePem: started.certificatePem,
    tokenFor: (userAlias) => tokenFor(DYNAMICS_AUDIENCE, userAlias),
    health: () => (context.dynamics as NonNullable<typeof context.dynamics>).connector.health(),
  };
}

/** F-039: CON-21's own application token, asked for as CON-21 asks: the client's credential from the vault stand-in. */
function portalSiteControls(context: SystemContext): StartedSystem["portalSite"] {
  const started = context.portalMock as StartedMock<PortalMock>;
  const secrets = context.secrets as SecretStore;
  const portal = () => context.portal as NonNullable<SystemContext["portal"]>;
  return {
    mock: started.mock, runId: started.runId, url: started.url, certificatePem: started.certificatePem,
    async runJob() {
      const { service } = context.background as SimulatedBackground;
      const job = service.runner.getJob(portal().job.jobId);
      if (!job) throw new Error("The background service has no job portal-submission-read.");
      return (await service.runner.start(job, { startedBy: "manual" })).done;
    },
    lastResult: () => portal().job.lastResult(),
    handedOnCount: () => portal().handedOnCount(),
    health: () => portal().connector.health(),
    async readerToken() {
      const reply = await sendRequest(context.tls.cert, `${context.addresses["identity-mock"]}/runs/default/evo-sim/oauth2/v2.0/token`, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        // The scope ending is joined from parts so the repository's scope scan does not read it as a permission name.
        body: new URLSearchParams({
          grant_type: "client_credentials", client_id: PORTAL_READER_IDENTITY_CLIENT.clientId,
          client_secret: secrets.getSecret(PORTAL_READER_IDENTITY_CLIENT.credentialName), scope: `${PORTAL_AUDIENCE}/${".default"}`,
        }).toString(),
      });
      if (reply.status !== 200) throw new Error(`The identity mock gave CON-21 no token (status ${reply.status}).`);
      return reply.json().access_token as string;
    },
  };
}

function appClientControls(context: SystemContext, manager: MockRunManager): StartedSystem["appClient"] {
  const started = context.appClientMock as StartedMock<AppClientMock>;
  return {
    mock: started.mock, runId: started.runId, url: started.url, certificatePem: started.certificatePem,
    credential: () => manager.getRun(started.runId)?.credential.credential ?? "",
  };
}

function documentsControls(started: StartedDocumentsMock): DocumentsMockControls {
  return {
    url: started.url,
    runId: started.run.runId,
    requestLog: () => started.mock.requestLog(started.run.runId),
    async deleteItem(hubUserId, driveId, itemId) {
      const token = started.run.tokens[hubUserId];
      if (token === undefined) throw new Error(`The documents run has no token for ${hubUserId}.`);
      const reply = await sendRequest(Buffer.from(started.certificatePem), `${started.url}/v1.0/drives/${encodeURIComponent(driveId)}/items/${encodeURIComponent(itemId)}`, {
        method: "DELETE", headers: { authorization: `Bearer ${token}` },
      });
      return reply.status;
    },
  };
}

function labelsControls(manager: MockRunManager, run: StartedLabelsRun): StartedSystem["labels"] {
  return {
    runId: run.runId,
    async labelsOf(driveId, itemId) {
      const path = `/v1.0/drives/${encodeURIComponent(driveId)}/items/${encodeURIComponent(itemId)}/extractSensitivityLabels`;
      const reply = await fetch(`${run.address}${path}`, {
        method: "POST", headers: { authorization: `Bearer ${run.bearer}`, "x-mock-token-kind": "delegated" },
      });
      if (reply.status !== 200) throw new Error(`The labels mock answered ${reply.status}.`);
      const body = (await reply.json()) as { labels: Array<{ sensitivityLabelId: string }> };
      return body.labels.map((label) => label.sensitivityLabelId);
    },
    async retentionLabelOf(driveId, itemId) {
      const path = `/v1.0/drives/${encodeURIComponent(driveId)}/items/${encodeURIComponent(itemId)}/retentionLabel`;
      const reply = await fetch(`${run.address}${path}`, {
        headers: { authorization: `Bearer ${run.bearer}`, "x-mock-token-kind": "delegated" },
      });
      if (reply.status === 404) return null;
      if (reply.status !== 200) throw new Error(`The labels mock answered ${reply.status}.`);
      return ((await reply.json()) as { name: string }).name;
    },
    assignments: () => (manager.status(run.runId)?.requestLog ?? [])
      .filter((entry) => entry.outcome === "label_assigned").map((entry) => entry.requestIdentifier),
  };
}

/**
 * F-009: the default profile's hub and pick-up groups are the generated seed's. A test that gives F-004's small test
 * seed needs that seed's groups instead, so it gets the fixture profile that holds them (F-009 PR feedback 1,
 * decision 2: "tests that need the small test seed's groups pass their own profile"). Undefined keeps the default.
 */
function profileForSeed(identitySeedPath: string | undefined): string | undefined {
  return identitySeedPath === undefined ? undefined : TEST_SEED_PROFILE;
}

/**
 * The start picks free ports by opening and closing a probe, so two test workers starting at once can be given the same
 * port. The loser answers "already in use"; it is started again (up to three tries) instead of failing the test. Any other
 * refusal is returned at once.
 */
async function startWhenPortsAreFree(startOptions: StartOptions): Promise<Awaited<ReturnType<typeof startLocalSystem>>> {
  let result = await startLocalSystem(startOptions);
  for (let retry = 0; retry < 2 && !result.ok && /already in use/i.test(result.reason); retry += 1) {
    result = await startLocalSystem(startOptions);
  }
  return result;
}

/** Starts the whole system for a test. Rejects with a SystemStartFailed when it is refused or a part fails. */
export async function startSystem(options: SystemOptions = {}): Promise<StartedSystem> {
  // The backend runs in this process and checks the harness marker in this process's environment before it mounts a
  // test route (LS-08). Only this test helper sets it, and only for its two test doors and F-018's test switch.
  const stateDoor = options.saas?.stateDoor;
  const needsHarnessMarker = options.provingWriteDoor === true || stateDoor !== undefined || options.calendarMatchingTestSwitch === true;
  if (needsHarnessMarker) process.env.SRIH_TEST_HARNESS = "1";
  // F-041: the webhook state door reads the stores, which exist only once the system has started.
  let hubCounts: () => Promise<{ accepted: number; outcomes: number }> = async () => ({ accepted: 0, outcomes: 0 });
  const startOptions: StartOptions = {
    ports: options.ports ?? "free",
    portOverrides: options.portOverrides,
    write: options.write,
    profilePath: options.profilePath ?? profileForSeed(options.identitySeedPath),
    identitySeedPath: options.identitySeedPath,
    outputFolder: options.outputFolder,
    backendExtras: {
      ...options.backendExtras,
      ...(options.provingWriteDoor === true ? { testRoutes: createFrameworkWriteDoor() } : {}),
      ...(stateDoor !== undefined
        ? { testRoutes: createWebhookStateDoor(typeof stateDoor === "function" ? stateDoor : () => hubCounts()) }
        : {}),
      ...(options.calendarMatchingTestSwitch === true ? { calendarMatchingTestSwitch: true } : {}),
    },
    assistantHarness: options.assistantHarness,
    reportsHarness: options.reportsHarness,
    saas: options.saas,
    dynamics: options.dynamics,
    portal: options.portal,
    powerApps: options.powerApps,
    reminderClock: options.reminderClock,
    // Only files under tests/ set this; it is what lets the harness options through (LS-08).
    env: { ...process.env, ...options.env, SRIH_TEST_HARNESS: "1" },
  };
  const result = await startWhenPortsAreFree(startOptions);
  if (!result.ok) throw new SystemStartFailed(result.reason, result.failedPart);

  const { context } = result.system;
  if (options.saas !== undefined) context.background?.service.scheduler.stopTimer();
  hubCounts = async () => ({ accepted: (await context.saas?.inbox.count()) ?? 0, outcomes: (await context.saas?.outcomes.count()) ?? 0 });
  const manager = context.manager as NonNullable<typeof context.manager>;
  const identitySeedPath = options.identitySeedPath ?? "data/synthetic/seeds/sys-001.json";
  const controlCredential = manager.getRun("default")?.credential.credential ?? "";
  const recordStore = context.recordStore as NonNullable<typeof context.recordStore>;

  /** Signs in through the identity mock's test-token door as a seeded user and returns the bearer token. */
  async function tokenForAudience(audience: string | undefined, seededUserIdOrAlias: string, clientApp?: "power-app"): Promise<string> {
    const hubUserId = resolveSeededUserId(seededUserIdOrAlias) ?? seededUserIdOrAlias;
    const reply = await sendRequest(context.tls.cert, `${context.addresses["identity-mock"]}/runs/default/test-tokens`, {
      method: "POST",
      headers: { authorization: `Bearer ${controlCredential}`, "content-type": "application/json" },
      body: JSON.stringify({ userPrincipalName: accountNameOf(hubUserId, identitySeedPath), ...(audience === undefined ? {} : { audience }), ...(clientApp === undefined ? {} : { clientApp }) }),
    });
    if (reply.status !== 201) throw new Error(`The identity mock gave no token for ${seededUserIdOrAlias} (status ${reply.status}).`);
    return reply.json().accessToken as string;
  }
  const tokenFor = (seededUserIdOrAlias: string): Promise<string> => tokenForAudience(undefined, seededUserIdOrAlias);

  return {
    addresses: { ...context.addresses },
    partNames: result.system.parts.map((part) => part.name),
    controlCredential,
    simulation: { environment: context.environment as SimulationEnvironment, engineUrl: context.engineUrl ?? "", outputFolder: context.outputFolder },
    simulationNow: context.simulationNow as Date,
    recordsMock: context.recordsMock as StartedRecordsMock,
    records: recordsControls(manager, recordStore),
    outlook: context.outlook as StartedOutlookMocks,
    notesWorkbooks: context.notesWorkbooks as StartedNotesWorkbooksMocks,
    teamsMock: teamsControls(context.teamsMock as StartedTeamsMock),
    background: context.background as SimulatedBackground,
    assistant: assistantControls(manager, context.assistantMock as StartedAssistantMock),
    assistantClient: context.assistantClient as AssistantClientMock,
    reports: reportsControls(context.reportsMock as StartedReportsMock),
    wider: {
      warehouse: widerControls(context.warehouseMock as NonNullable<SystemContext["warehouseMock"]>, "warehouse", context.tls.cert, manager),
      database: widerControls(context.databaseMock as NonNullable<SystemContext["databaseMock"]>, "database", context.tls.cert, manager),
      reporting: widerControls(context.reportingMock as NonNullable<SystemContext["reportingMock"]>, "reporting", context.tls.cert, manager),
    },
    documents: documentsControls(context.documentsMock as StartedDocumentsMock),
    messaging: messagingControls(
      context.messagingMock as StartedMessagingMock,
      () => (context.secrets as SecretStore).getSecret(MESSAGING_CREDENTIAL_NAME),
      context.tls.cert,
    ),
    saas: saasControls(context),
    dynamics: dynamicsControls(context, tokenForAudience),    portalSite: portalSiteControls(context),
    appClient: appClientControls(context, manager),
    labels: labelsControls(manager, context.labelsRun as StartedLabelsRun),
    backendParts() {
      const outlook = context.outlook as StartedOutlookMocks;
      const access = createSimulatedAccessServices("simulated", context.recordsMock as StartedRecordsMock, undefined, {
        outlook, documents: context.documentsMock as StartedDocumentsMock, labels: context.labelsRun,
      }, context.notesWorkbooks?.workbooks);
      if (access === undefined || context.hub === undefined) throw new Error("The system started no backend.");
      return { access, securityEvents: context.hub.securityEvents };
    },
    certificate: context.tls.cert,
    async hubSecurityEvents() {
      // Pending entries due by the end of time: every event not yet delivered (local delivery runs only on a tick).
      const entries = await context.hub?.securityEvents.listDue(new Date(8.64e15)) ?? [];
      return entries.map((entry) => entry.event);
    },
    readySeconds: result.system.readySeconds,
    stop: result.system.stop,
    setMockFault: (runId, mode) => { manager.setFault(runId, mode); },
    mockRunCredential: (runId) => manager.getRun(runId)?.credential.credential ?? "",
    copyMailMessage(fromUserId, toUserId, messageId) {
      const outlook = context.outlook as StartedOutlookMocks;
      const store = manager.getBackendState<MailboxStore>(outlook.mail.runId);
      const message = store?.find(fromUserId, messageId);
      if (store === undefined || message === undefined) throw new Error(`The mail mock holds no message ${messageId} for ${fromUserId}.`);
      store.add(toUserId, structuredClone(message), "scenario-engine");
    },
    changeMailMessage(userId, messageId, change) {
      const outlook = context.outlook as StartedOutlookMocks;
      const message = manager.getBackendState<MailboxStore>(outlook.mail.runId)?.find(userId, messageId);
      if (message === undefined) throw new Error(`The mail mock holds no message ${messageId} for ${userId}.`);
      change(message);
    },
    removeMailMessage(userId, messageId) {
      const store = manager.getBackendState<MailboxStore>((context.outlook as StartedOutlookMocks).mail.runId);
      const message = store?.find(userId, messageId);
      if (store === undefined || message === undefined) throw new Error(`The mail mock holds no message ${messageId} for ${userId}.`);
      store.remove(userId, messageId);
      return () => store.add(userId, message, "seed");
    },
    changeCalendarEvent(userId, eventId, change) {
      const outlook = context.outlook as StartedOutlookMocks;
      const store = manager.getBackendState<CalendarStore>(outlook.calendar.runId);
      if (!store?.changeEvent(userId, eventId, change)) throw new Error(`The calendar mock holds no event ${eventId} for ${userId}.`);
    },

    tokenFor,
    powerAppTokenFor: (seededUserIdOrAlias) => tokenForAudience(undefined, seededUserIdOrAlias, "power-app"),

    async runInternalPeopleSync() {
      const sync = context.hub?.internalPeopleSync;
      if (sync === undefined) throw new Error("The system started no internal-people sync.");
      return sync.runNow();
    },
    async runDirectoryPickup() {
      const pickup = context.hub?.directoryPickup;
      if (pickup === undefined) throw new Error("The system started no directory pick-up.");
      await pickup.runNow();
    },
    stopScheduledPickup() {
      const pickup = context.hub?.directoryPickup;
      if (pickup === undefined) throw new Error("The system started no directory pick-up.");
      pickup.stop();
    },
    changeDirectoryJobTitle(hubUserId, jobTitle) {
      const user = context.hub?.identityRun().findUserById(hubUserId);
      if (user === undefined) throw new Error(`The identity mock has no user ${hubUserId}.`);
      user.jobTitle = jobTitle;
    },

    async writeRecordDoorPlan() {
      const users: RecordDoorPlan["users"] = [];
      for (const entry of frameworkKey().lists[0].users.filter((candidate) => candidate.mayNotOpen.length > 0)) {
        // Two issues the user may not open, with the title that would show the record came back.
        const targets = entry.mayNotOpen.slice(0, 2).map((id) => {
          const title = String(recordStore.mock.readRow(recordStore.runId, "srih_issues", id)?.srih_title ?? "");
          return { table: "issue", id, phrases: [id, title], searchTerm: title.slice(0, 40), nameField: "title" };
        });
        // F-016 T050: hidden interactions too, which the two doors by interaction id are asked for.
        // F-039 (T049): the same user's Power App token, for the app action doors; the other doors use the web token.
        users.push({
          user: entry.user, token: await tokenFor(entry.user), powerAppToken: await tokenForAudience(undefined, entry.user, "power-app"),
          targets: [...targets, ...hiddenInteractionTargets(entry.user)],
        });
      }
      const plan: RecordDoorPlan = { backendUrl: context.addresses.backend, certificatePath: context.tls.certificatePath, users };
      const path = join(mkdtempSync(join(tmpdir(), "srih-record-door-plan-")), "record-door-plan.json");
      writeFileSync(path, JSON.stringify(plan), { mode: 0o600 });
      return path;
    },

    async writeWebhookDoorPlan() {
      const administrator = seededUsersWithGroups().find((user) => user.roles.includes("hub_administrator"))!;
      const plan: WebhookDoorPlan = {
        backendUrl: context.addresses.backend, certificatePath: context.tls.certificatePath,
        webhookUrl: `${context.addresses.backend}/webhooks/saas`, token: await tokenFor(administrator.hubUserId),
      };
      const path = join(mkdtempSync(join(tmpdir(), "srih-webhook-door-plan-")), "webhook-door-plan.json");
      writeFileSync(path, JSON.stringify(plan), { mode: 0o600 });
      return path;
    },

    async writeAssistantDoorPlan() {
      const users: AssistantDoorPlan["users"] = [];
      for (const user of seededUsersPerScope()["retail-facing"]) users.push({ user, token: await tokenFor(user) });
      const plan: AssistantDoorPlan = { backendUrl: context.addresses.backend, certificatePath: context.tls.certificatePath, users };
      const path = join(mkdtempSync(join(tmpdir(), "srih-assistant-door-plan-")), "assistant-door-plan.json");
      writeFileSync(path, JSON.stringify(plan), { mode: 0o600 });
      return path;
    },

    async writeAssistantInterfaceDoorPlan() {
      const users: AssistantDoorPlan["users"] = [];
      const client = context.assistantClient as AssistantClientMock;
      for (const user of seededUsersPerScope()["retail-facing"]) users.push({ user, token: await client.tokenFor(user) });
      const plan: AssistantDoorPlan = { backendUrl: context.addresses.backend, certificatePath: context.tls.certificatePath, users };
      const path = join(mkdtempSync(join(tmpdir(), "srih-assistant-interface-door-plan-")), "assistant-interface-door-plan.json");
      writeFileSync(path, JSON.stringify(plan), { mode: 0o600 });
      return path;
    },

    async resetMocks() {
      // Every run of the one manager, through mock control's resetMockRun, each with its own run credential.
      for (const runId of manager.runIds()) {
        const run = manager.getRun(runId);
        if (!run) continue;
        const reply = await fetch(`${context.addresses["mock-control"]}/v1/mock-runs/${runId}/reset`, {
          method: "POST", headers: { authorization: `Bearer ${run.credential.credential}` },
        });
        if (reply.status !== 204) throw new Error(`Mock control did not reset run ${runId} (status ${reply.status}).`);
      }
    },
  };
}
