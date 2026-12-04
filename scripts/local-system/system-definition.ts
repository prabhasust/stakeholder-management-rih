// The one definition of the started system (F-013 FR-001, FR-004, research R-01, R-02, R-12; contracts/local-system.md).
// `npm run start:local` and the shared test helper both start exactly this list, in this order (LS-02). A part is a
// name, a start that resolves when it listens, a readiness check and a stop. The simulation parts start together, as
// one step, because none depends on another.
//
// One `MockRunManager` serves every mock (R-12): the flows mock makes it, and mock-control, the identity, records and
// documents mocks and F-043's simulation environment all take it, so one mock-control reset or fault reaches them all.
import { randomUUID } from "node:crypto";
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { request as httpsRequest } from "node:https";
import type { Server as SecureServer } from "node:https";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { LocalVaultStandIn } from "../../connectors/shared/secret-store";
import { createDocumentsMock, DEFAULT_DOCUMENTS_MOCK_PORT } from "../../mocks/document-store/server";
import { startProxy } from "../../mocks/direct-call-proxy/proxy-server";
import { createFlowsMock, type FlowsMock } from "../../mocks/flows/server";
import { createIdentityMockServer, type IdentityMockServer } from "../../mocks/identity/identity-mock-server";
import { createRecordStoreMock, type RecordStoreMock } from "../../mocks/record-store/server";
import { probeReady } from "../../mocks/ring-fence-probe/probe";
import type { SimulationSettings } from "../../mocks/scenario-engine/environment-guard";
import { startEngineServer } from "../../mocks/scenario-engine/engine-server";
import { startSimulationEnvironment, type SimulationEnvironment } from "../../mocks/scenario-engine/local-environment";
import { loadMockControlContract, loadMockControlExtensionContract } from "../../mocks/shared/contract-loader";
import { SEEDLESS_BACKENDS, type MockRunManager, type SeedlessBackend } from "../../mocks/shared/run-manager";
import type { EnvironmentProfile } from "../../services/bff/src/config/environment-profile";
import { startBackend } from "../../services/bff/src/start-backend";
import { startSimulatedBackground, type SimulatedBackground } from "../start-background-simulated";
import { createSimulatedAccessServices, type StartedRecordsMock } from "../simulated-access-services";
import { createSimulatedElevationServices } from "../simulated-elevation-services";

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
  // Filled in by the parts, in order.
  flows?: FlowsMock;
  manager?: MockRunManager;
  environment?: SimulationEnvironment;
  identity?: IdentityMockServer;
  recordsMock?: StartedRecordsMock;
  /** The records mock itself and its run id, for the test helper's fault, log and request-log controls (F-013 T016). */
  recordStore?: { mock: RecordStoreMock; runId: string };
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

/** The seed names under data/synthetic/seeds/, one `mock-SYS-…` part each. */
function seedNames(): string[] {
  return readdirSync(SEEDS_FOLDER).filter((name) => name.endsWith(".json")).map((name) => name.replace(".json", "")).sort();
}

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
    const secrets = new LocalVaultStandIn({ [profile.directoryConnector.credentialName]: randomUUID() });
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
    });
    await listenOnLoopback(identity.server, context.ports.identity);
    const url = `https://127.0.0.1:${portOf(identity.server)}`;
    identity.setBaseUrl(url);
    context.identity = identity;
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
    const mock = createDocumentsMock({ manager: needed(context.manager, "Mock control") });
    const run = mock.createRun("SEED-USER-004");
    const listening = await mock.listen(context.ports.documents);
    return {
      name: "document-store", url: listening.url, stop: listening.close,
      ready: async () => { if (!mock.seedSummary(run.runId)) throw new Error("The documents mock has no seed loaded."); },
    };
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

/** The backend-for-frontend, with F-006's access services built over the records mock (simulated mode only). */
const backend: SystemPart = {
  name: "backend",
  async start(context) {
    const server: SecureServer = await startBackend({
      profilePath: context.profilePath, port: context.ports.backend, certificatePath: context.tls.certificatePath, keyPath: context.tls.keyPath,
      // CON-08's diagnostics go to standard output beside the backend's own log lines, so one request id can be
      // followed from the request to the store (F-013 FR-033). Names and numbers only, never a value.
      access: createSimulatedAccessServices(context.profile.mode, needed(context.recordsMock, "The records mock"), (diagnostic) => {
        process.stdout.write(`${JSON.stringify({ source: "record-store-connector", ...diagnostic })}\n`);
      }),
      elevation: createSimulatedElevationServices(context.profile.mode),
      ...context.backendExtras,
    });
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

/** F-012's background service, given a flows-mock run credential as its CON-09 key (R-02). */
const backgroundService: SystemPart = {
  name: "background-service",
  async start(context) {
    const flows = needed(context.flows, "Mock control");
    const background = await startSimulatedBackground({
      port: context.ports.background, con09Key: flows.createRun().credential, flowsUrl: context.addresses["flows-mock"],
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
    const { pickWebSettings } = await import("../../apps/web/src/shared/config/web-settings");
    const webProfile = process.env.SRIH_PROFILE === undefined ? context.profilePath : resolve(process.env.SRIH_PROFILE);
    const settings = pickWebSettings(JSON.parse(readFileSync(webProfile, "utf8")), process.env.SRIH_BUILD_VERSION ?? "local");
    const server = await createServer({
      configFile: VITE_CONFIG,
      logLevel: "silent",
      clearScreen: false,
      define: { __SRIH_WEB_SETTINGS__: JSON.stringify(settings) },
      server: { port: Number(new URL(context.webOrigin).port), strictPort: true, proxy: { "/api": { target: context.addresses.backend } } },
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
    {
      together: [
        directCallProxy, scenarioEngine, ringFenceProbe,
        ...seedNames().map(seededMock),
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

/** The settings ports (the command) or free ones (the helper) for every part. */
export function settingsPorts(settings: SimulationSettings, profile: EnvironmentProfile, env: Record<string, string | undefined>): PortPlan {
  return {
    mockControl: Number(new URL(settings.mockControlUrl).port),
    identity: Number(new URL(profile.identity.trustedIssuer).port),
    records: Number(env.RECORDS_MOCK_PORT ?? 3443),
    documents: Number(env.DOCUMENTS_MOCK_PORT ?? DEFAULT_DOCUMENTS_MOCK_PORT),
    proxy: settings.proxyPort,
    engine: settings.scenarioEnginePort,
    backend: 4443,
    flows: Number(env.FLOWS_MOCK_PORT ?? 3007),
    background: Number(env.JOB_CONTROL_PORT ?? 3100),
    web: 5173,
  };
}
