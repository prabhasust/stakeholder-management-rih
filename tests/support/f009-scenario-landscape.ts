// The local landscape T046 plays the pack's scenario files through (FR-017, FR-019, SC-009; CR-F009-05). In one
// process, on loopback, with no tenant:
//   - F-043's simulation environment (mock control, the privileged access mock, the engine's job registry);
//   - the identity mock on the same run manager, on the reviewed identity seed and change records, so the engine's
//     `identity.change` steps reach its intake and change the run the engine made for SYS-001;
//   - the hub: the real backend start, whose directory pick-up reads that identity run through a copy of CON-01's two
//     reads (CON-01 itself is proved against the identity mock by T015 to T018), and its jobs on the engine's ticks.
// The privileged access mock's run is made by the engine on the first `pam.request` step. Its groups (and, for the
// removal-fails file, its fault mode) are then set by the landscape, as F-008's local jobs set them (T047): F-043 has
// no step for either. Synthetic data only.
import { readFileSync } from "node:fs";
import { mkdtempSync } from "node:fs";
import type { Server } from "node:https";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LocalVaultStandIn } from "../../connectors/shared/secret-store";
import type { ConnectorResult } from "../../connectors/shared/result";
import type { SimulationCastFile } from "../../data/synthetic/simulation-cast";
import { createIdentityMockServer, type IdentityMockServer } from "../../mocks/identity/identity-mock-server";
import type { IdentityRunState } from "../../mocks/identity/identity-run-state";
import { startSimulationEnvironment, type SimulationEnvironment } from "../../mocks/scenario-engine/local-environment";
import { JobTriggerRegistry } from "../../mocks/scenario-engine/target-map";
import { EngineIntakeRegistry } from "../../mocks/shared/engine-intake-registry";
import { createLocalCertificate } from "../../scripts/create-local-certificate";
import { registerHubJobs, type HubJobs } from "../../scripts/hub-job-triggers";
import { createLocalHubClock } from "../../scripts/local-hub-clock";
import type { PickupDirectory } from "../../services/bff/src/directory-access/directory-pickup";
import { startBackend, type StartedBackend } from "../../services/bff/src/start-backend";
import {
  BACKEND_AUDIENCE, BACKEND_SCOPE, CONNECTOR_CLIENT_ID, CONNECTOR_CREDENTIAL_NAME, CONNECTOR_CREDENTIAL_VALUE, POST_LOGOUT_URI,
  REDIRECT_URI, SESSION_TIMEOUT_MINUTES, WEB_CLIENT_ID,
} from "../helpers/identity-mock-harness";
import { createInMemorySecurityEventOutbox } from "./in-memory-elevation-store";

export const PROFILE_PATH = "tests/fixtures/environment-profiles/simulated.json";
const IDENTITY_SEED = "data/synthetic/seeds/sys-001.json";
const IDENTITY_SEED_NAME = "sys-001";
const PAM_RUN_SEED_NAME = "seedless-sys-012";

const result = <T>(value: T): ConnectorResult<T> => ({ status: "success", operation: "landscape", value, durationMilliseconds: 0, retryCount: 0 });
const failed = (category: "not_found" | "unavailable"): ConnectorResult<never> => ({
  status: "failure", operation: "landscape", error: { category, retryable: category === "unavailable" }, durationMilliseconds: 0, retryCount: 0,
});

export interface ScenarioLandscape {
  env: SimulationEnvironment;
  identity: IdentityMockServer;
  backend: StartedBackend;
  jobs: HubJobs;
  /** The identity run the engine made for SYS-001 in this landscape, once a step has made it. */
  identityRun: () => IdentityRunState | undefined;
  /** The cast, as the scenario files name it. */
  cast: SimulationCastFile;
  /** The run ids that existed before; a run made after is the next scenario run's. */
  runIdsNow: () => Set<string>;
  /** Sets the groups (and a fault mode) on the privileged access run the engine made since `before`. */
  prepareNewPamRun: (before: Set<string>, roster: PamRoster, faultMode?: "removal_fails") => Promise<void>;
  close: () => Promise<void>;
}

export interface PamRoster {
  approverGroupId: string;
  approverMembers: string[];
  supportGroupId: string;
  supportMembers: string[];
}

/** A copy of CON-01's two reads over the identity run: members of a group with their account state, and one account. */
function readsOf(identityRun: () => IdentityRunState | undefined): PickupDirectory {
  return {
    listGroupMemberAccounts: async (groupId) => {
      const state = identityRun();
      if (!state) return failed("unavailable");
      // A group the seed does not hold has no member, as in the scripted directory of the other F-009 suites.
      const members = state.users.filter((user) => state.groupIdsOf(user.id).includes(groupId));
      return result(members.map((user) => ({ objectId: user.id, accountEnabled: user.accountEnabled })));
    },
    getUserAccount: async (userId) => {
      const user = identityRun()?.findUserById(userId);
      return user ? result({ objectId: user.id, accountEnabled: user.accountEnabled }) : failed("not_found");
    },
  };
}

export async function startScenarioLandscape(): Promise<ScenarioLandscape> {
  const env = await startSimulationEnvironment({
    outputFolder: mkdtempSync(join(tmpdir(), "f009-landscape-")), intakeRegistry: new EngineIntakeRegistry(),
    localJobs: new JobTriggerRegistry(), proxy: false,
  });
  const { certificatePath, keyPath } = createLocalCertificate();
  const identity = createIdentityMockServer({
    manager: env.manager,
    tls: { cert: readFileSync(certificatePath), key: readFileSync(keyPath) },
    seedPath: IDENTITY_SEED,
    webClientId: WEB_CLIENT_ID, backendAudience: BACKEND_AUDIENCE, backendScope: BACKEND_SCOPE,
    redirectUris: [REDIRECT_URI], postLogoutRedirectUris: [POST_LOGOUT_URI], sessionTimeoutMinutes: SESSION_TIMEOUT_MINUTES,
    connectorClientId: CONNECTOR_CLIENT_ID, connectorCredentialName: CONNECTOR_CREDENTIAL_NAME,
    secrets: new LocalVaultStandIn({ [CONNECTOR_CREDENTIAL_NAME]: CONNECTOR_CREDENTIAL_VALUE }),
  });

  const runsOfSeed = (seedName: string) => env.manager.runIds().filter((runId) => env.manager.getRun(runId)?.seedName === seedName);
  const identityRun = () => {
    const runId = runsOfSeed(IDENTITY_SEED_NAME).at(-1);
    return runId === undefined ? undefined : identity.stateFor(runId);
  };

  const clock = createLocalHubClock();
  const backend = await startBackend({
    profilePath: PROFILE_PATH, port: 0, certificatePath, keyPath,
    pickupDirectory: readsOf(identityRun), securityEvents: createInMemorySecurityEventOutbox(), clock, pickupLog: () => undefined,
  });
  // The pick-up runs on the engine's ticks only, so each read is at a step's simulated time.
  backend.directoryPickup.stop();
  const jobs = registerHubJobs(env.localJobs, { clock, directoryPickup: backend.directoryPickup, pickupHealth: backend.pickupHealth });

  const prepareNewPamRun = async (before: Set<string>, roster: PamRoster, faultMode?: "removal_fails") => {
    const runId = runsOfSeed(PAM_RUN_SEED_NAME).find((candidate) => !before.has(candidate));
    const run = runId === undefined ? undefined : env.manager.getRun(runId);
    if (!run) throw new Error("The engine made no privileged access run.");
    const send = async (path: string, body: unknown) => {
      const reply = await fetch(`${env.mockControlUrl}/v1/mock-runs/${run.runId}${path}`, {
        method: "PUT", headers: { authorization: `Bearer ${run.credential.credential}`, "content-type": "application/json" }, body: JSON.stringify(body),
      });
      if (reply.status !== 204) throw new Error(`The privileged access mock refused ${path}: ${reply.status}.`);
    };
    await send("/pam/groups", roster);
    if (faultMode) await send("/pam/fault", { mode: faultMode });
  };

  return {
    env, identity, backend, jobs, identityRun,
    cast: JSON.parse(readFileSync("data/synthetic/generated/simulation/simulation-cast.json", "utf8")) as SimulationCastFile,
    runIdsNow: () => new Set(env.manager.runIds()),
    prepareNewPamRun,
    close: async () => {
      const server: Server = backend.server;
      await new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections(); });
      await env.close();
    },
  };
}
