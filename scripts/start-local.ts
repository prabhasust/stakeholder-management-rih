// Tenant-free local start for FR-012 and SC-003.
// F-004 adds `startLocalSuite`: one command starts mock-control, the identity mock, the backend and the flows mock,
// with no tenant and no internet (FR-023, FR-033, NFR-004, SIM-MCK-14, SIM-PRN-12).
import { randomBytes, randomUUID } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { Server } from "node:http";
import type { Server as SecureServer } from "node:https";
import type { AddressInfo } from "node:net";
import { cpus, platform, release, totalmem } from "node:os";
import { join } from "node:path";
import { LocalVaultStandIn, type SecretStore } from "../connectors/shared/secret-store";
import { createFlowsMock } from "../mocks/flows/server";
import { createIdentityMockServer, type IdentityMockServer } from "../mocks/identity/identity-mock-server";
import { startProxy } from "../mocks/direct-call-proxy/proxy-server";
import { probeReady } from "../mocks/ring-fence-probe/probe";
import { loadSimulationSettings, type SimulationSettings } from "../mocks/scenario-engine/environment-guard";
import { startEngineServer } from "../mocks/scenario-engine/engine-server";
import { startSimulationEnvironment, type SimulationEnvironment } from "../mocks/scenario-engine/local-environment";
import { loadMockControlContract, loadMockControlExtensionContract } from "../mocks/shared/contract-loader";
import { createRecordStoreMock } from "../mocks/record-store/server";
import { createDocumentsMock, DEFAULT_DOCUMENTS_MOCK_PORT } from "../mocks/document-store/server";
import { createMockControlServer } from "../mocks/shared/mock-control-server";
import { MockRunManager, SEEDLESS_BACKENDS, type SeedlessBackend } from "../mocks/shared/run-manager";
import { loadEnvironmentProfile } from "../services/bff/src/config/environment-profile";
import { startBackend } from "../services/bff/src/start-backend";
import { mockSeedFileNames } from "../data/synthetic/seed-files";
import { createLocalCertificate } from "./create-local-certificate";
import { createSimulatedAccessServices, type StartedRecordsMock } from "./simulated-access-services";
import { createPickupDirectory } from "./simulated-pickup-directory";
import { createInMemoryElevationRecordStore, createInMemorySecurityEventOutbox } from "../tests/support/in-memory-elevation-store";
import { sharedJobTriggers, type JobTriggerRegistry } from "../mocks/scenario-engine/target-map";
import type { ElevationRecordStore, SecurityEventOutbox } from "../packages/security-domain/src/ports";
import type { StartedBackend } from "../services/bff/src/start-backend";
import { createJobActionDecision, type JobControlServices } from "../services/bff/src/job-control/relay";
import { createMockTokenCallerVerifier } from "../tests/stand-ins/mock-token-caller-verifier";
import { seededSettingsStore } from "../tests/support/seeded-access-settings";
import { registerHubJobs, type HubJobs } from "./hub-job-triggers";
import { createLocalHubClock, type LocalHubClock } from "./local-hub-clock";
import { localSecurityJobs } from "./local-security-jobs";
import { bridgeSupportGroupToIdentity } from "./pam-identity-bridge";
import type { IdentityRunState } from "../mocks/identity/identity-run-state";
import type { SupportGroupChange } from "../mocks/sys-012-privileged-access";
import { startBackgroundSimulated } from "./start-background-simulated";
export interface PlaceholderResult {
  name: string;
  success: boolean;
}

/** Runs one placeholder and reports its identifiable result to standard error. */
export function runPlaceholder(name: string, run: () => boolean): PlaceholderResult {
  let success = false;
  try {
    success = run();
  } catch {
    success = false;
  }
  const result = success ? "success" : "failure";
  process.stderr.write(`local-start: placeholder=${name} result=${result}\n`);
  return { name, success };
}

/** Attempts all supplied runnable placeholders and reports overall success. */
export function startLocalPlaceholders(placeholders: Array<{ name: string; run: () => boolean }>): boolean {
  if (placeholders.length === 0) {
    process.stderr.write("local-start: runnable-placeholders=none\n");
    return true;
  }

  let allSucceeded = true;
  for (const placeholder of placeholders) {
    const result = runPlaceholder(placeholder.name, placeholder.run);
    if (!result.success) {
      allSucceeded = false;
    }
  }
  return allSucceeded;
}

const runningServers: Server[] = [];
// Servers that close themselves (the records mock is HTTPS and has its own close).
const runningClosers: Array<() => Promise<void>> = [];

export interface StartedRecordStore {
  url: string;
  packVersion: string;
  seedItemCount: number;
}
let startedRecordStore: StartedRecordStore | undefined;

async function listenOnLoopback(server: Server, port: number): Promise<number> {
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", resolve);
  });
  runningServers.push(server);
  return (server.address() as AddressInfo).port;
}

/**
 * Starts the self-contained loopback mocks: the mock-control service, the flows mock (F-012) and the records
 * mock (F-005, SIM-MCK-14). They share one run manager, so the control API resets and sets faults on the runs
 * of each. Port 0 picks a free port, which tests use; the records mock then takes a free port too.
 */
export async function startLocalMockSuite(
  contractPath = "specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml",
  port = 3000,
  flowsPort = Number(process.env.FLOWS_MOCK_PORT ?? 3007),
  recordsPort = port === 0 ? 0 : Number(process.env.RECORDS_MOCK_PORT ?? 3443),
  documentsPort = port === 0 ? 0 : Number(process.env.DOCUMENTS_MOCK_PORT ?? DEFAULT_DOCUMENTS_MOCK_PORT),
): Promise<boolean> {
  try {
    loadMockControlContract(contractPath);
  } catch {
    process.stderr.write("local-start: contract-mismatch result=failure\n");
    return false;
  }
  try {
    const flows = createFlowsMock();
    const controlPort = await listenOnLoopback(createMockControlServer({ port, manager: flows.manager }), port);
    process.stderr.write(`local-start: mock-control url=http://127.0.0.1:${controlPort} result=ready\n`);
    const flowsMockPort = await listenOnLoopback(flows.server, flowsPort);
    process.stderr.write(`local-start: flows-mock url=http://127.0.0.1:${flowsMockPort} result=ready\n`);
    const records = await startRecordsMock(flows.manager, recordsPort);
    runningClosers.push(records.close);
    startedRecordStore = records.recordStore;
    const documents = await startDocumentsMock(flows.manager, documentsPort);
    runningClosers.push(documents.close);
    startedDocumentStore = documents.documentStore;
  } catch (error) {
    process.stderr.write(`local-start: mock result=failure reason=${(error as Error).message}\n`);
    await stopLocalMockSuite();
    return false;
  }
  return true;
}

export interface StartedDocumentStore {
  url: string;
  packVersion: string;
  fileCount: number;
  folderCount: number;
}
let startedDocumentStore: StartedDocumentStore | undefined;

// The documents mock (F-007) refuses a seed of another pack version the same way: its first run loads and checks the
// seed, so a stale seed stops the whole start (SYN-SEED-04). It shares the run manager with the other mocks.
async function startDocumentsMock(manager: MockRunManager, port: number): Promise<{ documentStore: StartedDocumentStore; close: () => Promise<void> }> {
  const mock = createDocumentsMock({ manager });
  const run = mock.createRun("SEED-USER-004");
  const listening = await mock.listen(port);
  const seed = mock.seedSummary(run.runId);
  const documentStore = { url: listening.url, packVersion: seed?.packVersion ?? "", fileCount: seed?.fileCount ?? 0, folderCount: seed?.folderCount ?? 0 };
  process.stderr.write(`local-start: document-store url=${listening.url} packVersion=${documentStore.packVersion} result=ready\n`);
  return { documentStore, close: listening.close };
}

// The records mock refuses to start from a seed of another pack version (SYN-SEED-04): making one run
// loads the seed and checks it, so a bad seed stops the whole start. Both local starts use this helper (F-005).
// `connection` is what the backend's simulated access services need to call the mock (F-006, T120).
async function startRecordsMock(
  manager: MockRunManager,
  port: number,
): Promise<{ recordStore: StartedRecordStore; connection: StartedRecordsMock; close: () => Promise<void> }> {
  const mock = createRecordStoreMock({ manager });
  const run = mock.createRun("SEED-USER-004");
  const listening = await mock.listen(port);
  const seed = mock.seedSummary(run.runId);
  const recordStore = { url: listening.url, packVersion: seed?.packVersion ?? "", seedItemCount: seed?.itemCount ?? 0 };
  process.stderr.write(`local-start: record-store url=${listening.url} packVersion=${recordStore.packVersion} result=ready\n`);
  const connection = { baseUrl: listening.url, certificatePem: listening.certificatePem, run };
  return { recordStore, connection, close: listening.close };
}

export interface LocalSimulationOptions {
  /** Where each `local-start:` line goes; defaults to standard error, as F-001's lines do. */
  write?: (line: string) => void;
  outputFolder?: string;
  /** 0 picks a free port; each defaults to its setting (3000, 3001, 3002). */
  ports?: { mockControl?: number; engine?: number; proxy?: number };
  settings?: SimulationSettings;
  /** F-009 (T053): where the simulation's privileged access mock tells its support-group changes. */
  onSupportGroupChange?: (change: SupportGroupChange) => void;
}

export interface LocalSimulation {
  ok: boolean;
  exitCode: 0 | 1;
  elapsedSeconds: number;
  engineUrl: string;
  /** Absent only when mock control itself did not start. */
  environment?: SimulationEnvironment;
  close: () => Promise<void>;
}

const portOf = (url: string): number => Number(new URL(url).port);
// Mock seeds only: F-009's change records in the same folder are the identity mock's input, not a run's seed.
const seedNames = (): string[] => mockSeedFileNames("data/synthetic/seeds").map((name) => name.replace(".json", ""));

/** A mock is ready when a run can be made from its seed; the run is ended again at once. */
async function checkMock(environment: SimulationEnvironment, seed: string): Promise<void> {
  const handle = await environment.mockControl().createRun("MOCK-TEST-PERSONA", seed, seed.toUpperCase());
  if (!handle) throw new Error(`No mock run could be made from seed ${seed}.`);
  environment.manager.end(handle.runId);
}

/** SYS-011 and SYS-012 have no seed (FR-034): each is ready when an empty run can be made for it. The run is ended again at once. */
async function checkSeedlessMock(environment: SimulationEnvironment, backend: SeedlessBackend): Promise<void> {
  const run = environment.manager.createSeedless("MOCK-TEST-PERSONA", backend);
  if (run.state !== "ready") throw new Error(`The ${backend} run is not ready.`);
  environment.manager.end(run.runId);
}

/** The engine is ready when its health says every part is, which includes the government side and the test-only target. */
async function checkEngine(engineUrl: string): Promise<void> {
  const health = await (await fetch(`${engineUrl}/v1/health`)).json() as { ready: boolean };
  if (!health.ready) throw new Error("The scenario engine is not ready.");
}

function writeCredentialFile(folder: string, credential: string): void {
  mkdirSync(folder, { recursive: true });
  const path = join(folder, "simulation-control-token");
  writeFileSync(path, `${credential}\n`, { mode: 0o600 });
  chmodSync(path, 0o600);
}

/**
 * Starts the engine, the proxy, the probe and every mock offline, prints one result line per part and the elapsed
 * seconds, and reports failure if any part failed (FR-030). The control credential goes in a 0600 file and is never printed.
 */
export async function startLocalSimulation(options: LocalSimulationOptions = {}): Promise<LocalSimulation> {
  const write = options.write ?? ((line: string) => { process.stderr.write(`${line}\n`); });
  const settings = options.settings ?? loadSimulationSettings();
  const outputFolder = options.outputFolder ?? settings.outputFolder;
  const credential = `MOCK-TOKEN-${randomUUID()}`;
  const started = Date.now();
  const closers: Array<() => Promise<void>> = [];
  let failed = false;
  let engineUrl = "";

  const part = async <T>(name: string, start: () => Promise<T>): Promise<T | undefined> => {
    try {
      const value = await start();
      write(`local-start: part=${name} result=ready`);
      return value;
    } catch {
      failed = true;
      write(`local-start: part=${name} result=failure`);
      return undefined;
    }
  };

  const environment = await part("mock-control", async () => {
    loadMockControlContract("specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml");
    loadMockControlExtensionContract();
    const created = await startSimulationEnvironment({
      settings, outputFolder, controlCredential: credential, proxy: false, mockControlPort: options.ports?.mockControl ?? portOf(settings.mockControlUrl),
      onSupportGroupChange: options.onSupportGroupChange,
    });
    closers.push(created.close);
    writeCredentialFile(outputFolder, credential);
    return created;
  });

  const dependentParts = [
    "direct-call-proxy", "scenario-engine", "ring-fence-probe",
    ...seedNames().map((seed) => `mock-${seed.toUpperCase()}`),
    ...SEEDLESS_BACKENDS.map((backend) => `mock-${backend.toUpperCase()}`),
  ];
  if (!environment) {
    for (const name of dependentParts) await part(name, async () => { throw new Error("Mock control did not start."); });
  } else {
    await Promise.all([
      part("direct-call-proxy", async () => {
        const proxy = await startProxy({ settings, controlCredential: credential, port: options.ports?.proxy ?? settings.proxyPort });
        closers.push(proxy.close);
        // The engine reads the proxy's address when a step needs it, so setting it here is early enough.
        Object.assign(environment, { proxyUrl: proxy.url, proxyLog: () => proxy.log });
      }),
      part("scenario-engine", async () => {
        const server = await startEngineServer({ environment, port: options.ports?.engine ?? settings.scenarioEnginePort });
        closers.push(() => new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections(); }));
        engineUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
        await checkEngine(engineUrl);
      }),
      part("ring-fence-probe", async () => probeReady()),
      ...seedNames().map((seed) => part(`mock-${seed.toUpperCase()}`, () => checkMock(environment, seed))),
      ...SEEDLESS_BACKENDS.map((backend) => part(`mock-${backend.toUpperCase()}`, () => checkSeedlessMock(environment, backend))),
    ]);
  }

  const elapsedSeconds = (Date.now() - started) / 1000;
  // Reported, never a failure on its own: the five-minute target binds at F-048 (PD-01 option B).
  write(`local-start: elapsed-seconds=${elapsedSeconds.toFixed(1)}`);
  return {
    ok: !failed, exitCode: failed ? 1 : 0, elapsedSeconds, engineUrl, environment,
    close: async () => { for (const close of closers.splice(0).reverse()) await close().catch(() => undefined); },
  };
}

/** Closes every mock the last start opened. Tests call it; the start command runs until it is stopped. */
export async function stopLocalMockSuite(): Promise<void> {
  startedRecordStore = undefined;
  startedDocumentStore = undefined;
  for (const server of runningServers.splice(0)) {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  for (const close of runningClosers.splice(0)) await close();
}

export interface LocalSuite {
  ready: boolean;
  /** The mocks that came up, by name. */
  mocks: string[];
  recordStore?: StartedRecordStore;
  documentStore?: StartedDocumentStore;
  close(): Promise<void>;
}

/**
 * The loopback mocks alone (mock-control, flows, records and documents) on free ports, and what the records and
 * documents mocks started from (F-005, F-007, SIM-MCK-14). The one command, `startLocalSuite` (F-004), starts them the same way.
 */
export async function startLocalMocks(): Promise<LocalSuite> {
  const ready = await startLocalMockSuite(undefined, 0, 0, 0, 0);
  return {
    ready,
    mocks: ready ? ["mock-control", "flows", "record-store", "document-store"] : [],
    recordStore: startedRecordStore,
    documentStore: startedDocumentStore,
    close: stopLocalMockSuite,
  };
}

/**
 * Smoke start for NFR-001: the mock-control service on a free loopback port, one isolated run for each seed,
 * every run ready, then stop. It reaches no host outside this machine.
 */
export async function runSmokeStart(
  contractPath = "specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml",
  seedFolder = "data/synthetic/seeds",
  packPath = "data/synthetic/generated/pack.json",
): Promise<{ seeds: number; elapsedMs: number; success: boolean; problems: string[] }> {
  const started = performance.now();
  const problems: string[] = [];
  startLocalPlaceholders([]);
  const manager = new MockRunManager();
  const server = createMockControlServer({ port: 0, manager });
  let seeds = 0;
  try {
    loadMockControlContract(contractPath);
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const packVersion = (JSON.parse(readFileSync(packPath, "utf8")) as { packVersion: string }).packVersion;
    for (const fileName of mockSeedFileNames(seedFolder)) {
      const seedName = fileName.replace(/\.json$/, "");
      const seedVersion = (JSON.parse(readFileSync(`${seedFolder}/${fileName}`, "utf8")) as { packVersion?: string }).packVersion;
      if (seedVersion !== packVersion) {
        problems.push(`seed ${seedName} has packVersion ${seedVersion} but the pack is ${packVersion}`);
        continue;
      }
      // Each run is isolated in memory; a seed that cannot be loaded or is not ready is a failure. A refusal, such as an
      // identity seed with no approved review, is named and the other seeds are still tried.
      try {
        if (manager.create("MOCK-TEST-PERSONA", seedName).state === "ready") seeds += 1;
        else problems.push(`seed ${seedName} is not ready`);
      } catch (error) {
        problems.push(`seed ${seedName} was refused: ${error instanceof Error ? error.message : "unexpected error"}`);
      }
    }
  } catch (error) {
    problems.push(error instanceof Error ? error.message : "unexpected error");
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  return { seeds, elapsedMs: Math.round(performance.now() - started), success: problems.length === 0 && seeds > 0, problems };
}

// --- F-004: mock-control, the identity mock, the backend and the flows mock, started together ---

export interface LocalSuiteOptions {
  /** Default: the profile in environments/ once a person places it (H2); until then the fixture profile. */
  profilePath?: string;
  /** For tests only: a seed other than the generated one (see `assertSeedOptionAllowed`). */
  identitySeedPath?: string;
  ports?: { control?: number; backend?: number; flows?: number; records?: number; documents?: number };
  /** F-009 (T047): where the hub's job triggers go. Default: the registry the `local` engine profile uses. */
  jobs?: JobTriggerRegistry;
  /** F-009 (T034, T047): the job-control relay's services. Absent, every relay route answers 503 (fail closed). */
  jobControl?: JobControlServices;
}

/** The hub's shared parts the simulation's jobs also use (F-009 T047). */
export interface LocalHub {
  clock: LocalHubClock;
  /** F-008's outbox: the backend's access-change and late pick-up events, and the elevation events. */
  securityEvents: SecurityEventOutbox;
  /** F-008's elevation store, shared by `elevation-reconcile` and the backend's active-elevation check (T055). */
  elevationStore: ElevationRecordStore;
  /** The identity mock's `default` run, the directory the pick-up reads; the PAM bridge applies changes to it (T053). */
  identityRun: () => IdentityRunState;
  directoryPickup: StartedBackend["directoryPickup"];
  pickupHealth: StartedBackend["pickupHealth"];
  jobs: HubJobs;
}

export interface RunningSuite {
  controlUrl: string;
  identityUrl: string;
  backendUrl: string;
  flowsUrl: string;
  /** What the records mock started from (F-005, SIM-MCK-14). */
  recordStore: StartedRecordStore;
  /** The F-002 mock-control credential of the `default` run. */
  controlCredential: string;
  /** The local stand-in for the key vault; holds the CON-01 service credential made at this start. */
  secrets: SecretStore;
  /** F-009: the hub clock, shared stores and job handles. */
  hub: LocalHub;
  readySeconds: number;
  stop: () => Promise<void>;
}

/**
 * The simulated profile `npm run start:local` uses when no profile is placed. Its hub and pick-up groups are the
 * generated seed's (F-009 PR feedback 1, decision 2): the directory pick-up is all or nothing, so one group the seed
 * does not hold would refuse every request. Tests that need the small test seed's groups pass their own profile.
 */
export const DEFAULT_LOCAL_PROFILE = "tests/fixtures/environment-profiles/simulated-local.json";
// The profile a person places for the pilot (H2). The file name is an assumption: no approved source names it.
const PLACED_PROFILE = "environments/ust-profile.json";
export const GENERATED_SEED = "data/synthetic/seeds/sys-001.json";
const DEFAULT_CONTROL_PORT = 3000;
const DEFAULT_BACKEND_PORT = 4443;
const DEFAULT_FLOWS_PORT = 3007;
const DEFAULT_RECORDS_PORT = 3443;
// Where the web dev server runs (T070). The identity mock may send a browser back only to these addresses.
const WEB_ORIGIN = "https://127.0.0.1:5173";

export class LocalStartRefused extends Error {}

/**
 * `--identity-seed` is for the test harness only. It skips none of the checks the seed loader applies to the
 * generated seed, but a person starting the hub by hand must never be able to point the mock at some other file.
 * The harness is recognised by an environment variable that only files under tests/ set.
 */
function assertSeedOptionAllowed(identitySeedPath: string | undefined): void {
  if (identitySeedPath !== undefined && process.env.SRIH_TEST_HARNESS !== "1") {
    throw new LocalStartRefused("The --identity-seed option is only for tests. Nothing was started.");
  }
}

function listen(server: { listen: (port: number, host: string, done: () => void) => unknown; once: (event: "error", handler: (error: Error) => void) => unknown }, port: number): Promise<void> {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", resolve);
  });
}

const closeServer = (server: { close: (done: () => void) => unknown; closeAllConnections?: () => void }) =>
  new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections?.(); });

/** Starts every local service, or none: a failure stops what was started and rejects with a plain message. */
export async function startLocalSuite(options: LocalSuiteOptions = {}): Promise<RunningSuite> {
  const startedAt = Date.now();
  assertSeedOptionAllowed(options.identitySeedPath);

  const profilePath = options.profilePath ?? (existsSync(PLACED_PROFILE) ? PLACED_PROFILE : DEFAULT_LOCAL_PROFILE);
  const profile = loadEnvironmentProfile(profilePath);
  const { certificatePath, keyPath } = createLocalCertificate();
  const tls = { cert: readFileSync(certificatePath), key: readFileSync(keyPath) };
  const started: Array<{ close: (done: () => void) => unknown; closeAllConnections?: () => void }> = [];
  const stop = async () => { for (const server of started.reverse()) await closeServer(server); };

  try {
    // One run manager for every mock, the flows mock included, so a mock-control reset or fault reaches them all.
    // The flows mock is made here but only starts listening after the backend.
    // The default run is on the identity seed. A test that gives its own identity seed (test harness only) is not
    // using the generated one, which is refused until a person has reviewed it (FR-033), so its run is on sys-002.
    const defaultSeedName = options.identitySeedPath === undefined ? "sys-001" : "sys-002";
    const flows = createFlowsMock({ defaultRun: { personaId: "MOCK-TEST-PERSONA", seedName: defaultSeedName } });
    const manager = flows.manager;
    const controlServer = createMockControlServer({ manager, tls });
    started.push(controlServer);
    await listen(controlServer, options.ports?.control ?? DEFAULT_CONTROL_PORT);
    const controlUrl = `https://127.0.0.1:${(controlServer.address() as AddressInfo).port}`;
    process.stderr.write(`local-start: mock-control url=${controlUrl} result=ready\n`);

    // The CON-01 credential is made here, each start, and lives only in memory (FR-013, NFR-SEC-A06).
    const secrets = new LocalVaultStandIn({ [profile.directoryConnector.credentialName]: randomBytes(24).toString("hex") });
    let identity: IdentityMockServer;
    try {
      identity = createIdentityMockServer({
        manager, tls, secrets,
        seedPath: options.identitySeedPath ?? GENERATED_SEED,
        webClientId: profile.identity.webClientId,
        redirectUris: [`${WEB_ORIGIN}/`],
        postLogoutRedirectUris: [`${WEB_ORIGIN}/signed-out`, `${WEB_ORIGIN}/`],
        backendAudience: profile.identity.backendAudience,
        backendScope: profile.identity.backendScope,
        sessionTimeoutMinutes: profile.session.timeoutMinutes,
        connectorClientId: profile.directoryConnector.clientId,
        connectorCredentialName: profile.directoryConnector.credentialName,
      });
    } catch (error) {
      process.stderr.write(`local-start: identity-mock result=failure ${(error as Error).message}\n`);
      throw error;
    }
    started.push(identity.server);
    await listen(identity.server, Number(new URL(profile.identity.trustedIssuer).port));
    const identityUrl = `https://127.0.0.1:${(identity.server.address() as AddressInfo).port}`;
    identity.setBaseUrl(identityUrl);
    process.stderr.write(`local-start: identity-mock url=${identityUrl} result=ready\n`);

    // The records mock shares the run manager, so mock-control reaches its runs too (F-005). It starts before the
    // backend, because in simulated mode the backend's access services call it (F-006, T120).
    const records = await startRecordsMock(manager, options.ports?.records ?? Number(process.env.RECORDS_MOCK_PORT ?? DEFAULT_RECORDS_PORT));
    started.push({ close: (done: () => void) => { void records.close().then(done); } });

    // F-009 (T047): one hub clock, one outbox and one elevation store for the backend and the simulation's jobs.
    const clock = createLocalHubClock();
    const securityEvents = createInMemorySecurityEventOutbox();
    const elevationStore = createInMemoryElevationRecordStore();
    const startedBackend = await startBackend({
      profilePath, port: options.ports?.backend ?? DEFAULT_BACKEND_PORT, certificatePath, keyPath,
      // Built for simulated mode only; any other mode gets none, and every F-006 route answers 503 (fail closed).
      access: createSimulatedAccessServices(profile.mode, records.connection),
      // F-009 (T031): the pick-up reads the identity mock through CON-01, built here because the backend never
      // imports the connector. Its events are queued in this process, like F-006's (simulated-access-services.ts).
      pickupDirectory: createPickupDirectory(profile, secrets, readFileSync(certificatePath)),
      securityEvents,
      clock,
      jobControl: options.jobControl,
      // F-009 (T055): the elevation store `elevation-reconcile` fills is the one the active-elevation check reads.
      elevationStore,
    });
    const backend = startedBackend.server;
    started.push(backend);
    // A scenario's `tick {job: directory-pickup}` and `tick {job: directory-pickup-health}` run them on demand (FR-013).
    const hubJobs = registerHubJobs(options.jobs ?? sharedJobTriggers, {
      clock, directoryPickup: startedBackend.directoryPickup, pickupHealth: startedBackend.pickupHealth,
    });
    const hub: LocalHub = {
      clock, securityEvents, elevationStore, identityRun: () => identity.stateFor("default"), directoryPickup: startedBackend.directoryPickup, pickupHealth: startedBackend.pickupHealth, jobs: hubJobs,
    };
    const backendUrl = `https://127.0.0.1:${(backend.address() as AddressInfo).port}`;
    process.stderr.write(`local-start: backend url=${backendUrl} result=ready\n`);

    started.push(flows.server);
    await listen(flows.server, options.ports?.flows ?? Number(process.env.FLOWS_MOCK_PORT ?? DEFAULT_FLOWS_PORT));
    const flowsUrl = `http://127.0.0.1:${(flows.server.address() as AddressInfo).port}`;
    process.stderr.write(`local-start: flows-mock url=${flowsUrl} result=ready\n`);

    // The documents mock too (F-007): same run manager, its own port (3444 by default).
    const documents = await startDocumentsMock(manager, options.ports?.documents ?? Number(process.env.DOCUMENTS_MOCK_PORT ?? DEFAULT_DOCUMENTS_MOCK_PORT));
    started.push({ close: (done: () => void) => { void documents.close().then(done); } });

    const readySeconds = Math.round((Date.now() - startedAt) / 10) / 100;
    // The time is written next to the machine it was measured on, so SC-006 can be read honestly.
    process.stderr.write(
      `local-start: ready-in-seconds=${readySeconds} os=${platform()} ${release()} cpus=${cpus().length} memory-gb=${Math.round(totalmem() / 1024 ** 3)}\n`,
    );
    return { controlUrl, identityUrl, backendUrl, flowsUrl, recordStore: records.recordStore, controlCredential: manager.getRun("default")?.credential.credential ?? "", secrets, hub, readySeconds, stop };
  } catch (error) {
    await stop();
    throw error;
  }
}

/** Reads `--profile <path>` and `--identity-seed <path>` from the command line. */
function readCommandLine(argv: string[]): LocalSuiteOptions {
  const valueOf = (flag: string) => {
    const at = argv.indexOf(flag);
    return at >= 0 ? argv[at + 1] : undefined;
  };
  return { profilePath: valueOf("--profile"), identitySeedPath: valueOf("--identity-seed") };
}

/**
 * `--smoke` runs the NFR-001 smoke start and exits. Otherwise one command starts everything and runs until stopped:
 * the sign-in suite (F-004, with the flows mock of F-012) and the whole simulation (F-043).
 */
async function main(): Promise<void> {
  if (process.argv.includes("--smoke")) {
    const result = await runSmokeStart();
    for (const problem of result.problems) process.stderr.write(`local-start: ${problem}\n`);
    process.stdout.write(`local-start: smoke seeds=${result.seeds} elapsedMs=${result.elapsedMs} result=${result.success ? "success" : "failure"}\n`);
    process.exit(result.success ? 0 : 1);
  }
  try {
    // F-009 (T047): the relay mints its mock token with the same verifier the background service checks, so the
    // two share one process. The token carries the caller's confirmed groups, which F-006's job decision reads.
    const verifier = createMockTokenCallerVerifier();
    const jobControl: JobControlServices = {
      mayTakeJobAction: createJobActionDecision(seededSettingsStore()),
      tokenFor: async (caller) => verifier.issueToken(caller.roles.includes("support_admin") ? "ust-support" : "hub-administrator", caller.oid, caller.confirmedGroups),
    };
    const suite = await startLocalSuite({ ...readCommandLine(process.argv.slice(2)), jobControl });
    // The suite's mock-control service already holds port 3000, so the simulation's own mock control takes a free port.
    // The engine and the proxy keep their settings (3001, 3002); the engine reads the mock-control address it was given.
    // F-009 (T053): an elevation's support-group change in the PAM mock reaches the identity mock, mock to mock.
    const simulation = await startLocalSimulation({ ports: { mockControl: 0 }, onSupportGroupChange: bridgeSupportGroupToIdentity(suite.hub.identityRun) });
    // F-008's dispatch and reconcile jobs on the simulation's monitoring and privileged access mocks (T047).
    if (simulation.environment) {
      registerHubJobs(sharedJobTriggers, {
        clock: suite.hub.clock, directoryPickup: suite.hub.directoryPickup, pickupHealth: suite.hub.pickupHealth,
        extra: localSecurityJobs(simulation.environment, { outbox: suite.hub.securityEvents, elevationStore: suite.hub.elevationStore, clock: suite.hub.clock }),
      });
    }
    // The background service the relay forwards to (profile `jobControl.baseUrl`). Without it the relay answers 503.
    const background = await startBackgroundSimulated(process.env, verifier).catch((error: unknown) => {
      process.stderr.write(`local-start: part=background-service result=failure ${(error as Error).message}\n`);
      return undefined;
    });
    const stopAll = async () => { await background?.stop(); await simulation.close(); await suite.stop(); };
    if (!simulation.ok) {
      await stopAll();
      process.exit(1);
    }
    const shutdown = () => { void stopAll().then(() => process.exit(0)); };
    process.once("SIGINT", shutdown);
    process.once("SIGTERM", shutdown);
  } catch (error) {
    process.stderr.write(`local-start: failed. ${(error as Error).message}\n`);
    process.exit(1);
  }
}

if (process.argv[1]?.endsWith("start-local.ts")) {
  void main();
}
