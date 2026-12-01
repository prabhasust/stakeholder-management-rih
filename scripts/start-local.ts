// Tenant-free local start for FR-012 and SC-003.
// F-004 adds `startLocalSuite`: one command starts mock-control, the identity mock and the backend, with no tenant
// and no internet (FR-023, FR-033, NFR-004, SIM-MCK-14, SIM-PRN-12).
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { existsSync } from "node:fs";
import type { Server as SecureServer } from "node:https";
import type { AddressInfo } from "node:net";
import { cpus, platform, release, totalmem } from "node:os";
import { LocalVaultStandIn, type SecretStore } from "../connectors/shared/secret-store";
import { createIdentityMockServer, type IdentityMockServer } from "../mocks/identity/identity-mock-server";
import { loadMockControlContract } from "../mocks/shared/contract-loader";
import { createMockControlServer } from "../mocks/shared/mock-control-server";
import { MockRunManager } from "../mocks/shared/run-manager";
import { loadEnvironmentProfile } from "../services/bff/src/config/environment-profile";
import { startBackend } from "../services/bff/src/start-backend";
import { createLocalCertificate } from "./create-local-certificate";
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

/** Starts the self-contained loopback mock-control service. */
export async function startLocalMockSuite(
  contractPath = "specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml",
  port = 3000,
): Promise<boolean> {
  try {
    loadMockControlContract(contractPath);
  } catch {
    process.stderr.write("local-start: contract-mismatch result=failure\n");
    return false;
  }
  const server = createMockControlServer({ port });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", resolve);
  });
  process.stderr.write(`local-start: mock-control url=http://127.0.0.1:${port} result=ready\n`);
  return true;
}

// --- F-004: mock-control, the identity mock and the backend, started together ---

export interface LocalSuiteOptions {
  /** Default: the profile in environments/ once a person places it (H2); until then the fixture profile. */
  profilePath?: string;
  /** For tests only: a seed other than the generated one (see `assertSeedOptionAllowed`). */
  identitySeedPath?: string;
  ports?: { control?: number; backend?: number };
}

export interface RunningSuite {
  controlUrl: string;
  identityUrl: string;
  backendUrl: string;
  /** The F-002 mock-control credential of the `default` run. */
  controlCredential: string;
  /** The local stand-in for the key vault; holds the CON-01 service credential made at this start. */
  secrets: SecretStore;
  readySeconds: number;
  stop: () => Promise<void>;
}

const FIXTURE_PROFILE = "tests/fixtures/environment-profiles/simulated.json";
// The profile a person places for the pilot (H2). The file name is an assumption: no approved source names it.
const PLACED_PROFILE = "environments/ust-profile.json";
const GENERATED_SEED = "data/synthetic/seeds/sys-001.json";
const DEFAULT_CONTROL_PORT = 3000;
const DEFAULT_BACKEND_PORT = 4443;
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

  const profilePath = options.profilePath ?? (existsSync(PLACED_PROFILE) ? PLACED_PROFILE : FIXTURE_PROFILE);
  const profile = loadEnvironmentProfile(profilePath);
  const { certificatePath, keyPath } = createLocalCertificate();
  const tls = { cert: readFileSync(certificatePath), key: readFileSync(keyPath) };
  const started: Array<{ close: (done: () => void) => unknown; closeAllConnections?: () => void }> = [];
  const stop = async () => { for (const server of started.reverse()) await closeServer(server); };

  try {
    const manager = new MockRunManager(100, { defaultRun: { personaId: "MOCK-TEST-PERSONA", seedName: "sys-001" } });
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

    const backend: SecureServer = await startBackend({
      profilePath, port: options.ports?.backend ?? DEFAULT_BACKEND_PORT, certificatePath, keyPath,
    });
    started.push(backend);
    const backendUrl = `https://127.0.0.1:${(backend.address() as AddressInfo).port}`;
    process.stderr.write(`local-start: backend url=${backendUrl} result=ready\n`);

    const readySeconds = Math.round((Date.now() - startedAt) / 10) / 100;
    // The time is written next to the machine it was measured on, so SC-006 can be read honestly.
    process.stderr.write(
      `local-start: ready-in-seconds=${readySeconds} os=${platform()} ${release()} cpus=${cpus().length} memory-gb=${Math.round(totalmem() / 1024 ** 3)}\n`,
    );
    return { controlUrl, identityUrl, backendUrl, controlCredential: manager.getRun("default")?.credential.credential ?? "", secrets, readySeconds, stop };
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

if (process.argv[1]?.endsWith("start-local.ts")) {
  startLocalSuite(readCommandLine(process.argv.slice(2))).then(
    (suite) => {
      const shutdown = () => { void suite.stop().then(() => process.exit(0)); };
      process.once("SIGINT", shutdown);
      process.once("SIGTERM", shutdown);
    },
    (error: Error) => {
      process.stderr.write(`local-start: failed. ${error.message}\n`);
      process.exit(1);
    },
  );
}
