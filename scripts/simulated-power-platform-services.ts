// F-039: the Dynamics 365 mock (SYS-015), the portal site mock (SYS-019) and the app client mock (SYS-024) for a system
// started on a developer workstation or a CI runner, in simulated mode only (FR-026, SIM-MCK-14). It lives in scripts/,
// not services/, because it starts mocks: product code never imports a mock (T-MCK-07).
import { request as httpsRequest } from "node:https";
import { createPowerPagesConnector } from "../connectors/power-pages";
import type { PortalConnector } from "../connectors/power-pages/port";
import { portalSettingsFromVariables, type PortalSettings } from "../connectors/power-pages/settings";
import type { SecretStore } from "../connectors/shared/secret-store";
import {
  createInMemoryHandedOnSubmissions, createPortalSubmissionReadJob, type PortalSubmissionReadJob,
} from "../services/background/src/jobs/portal-submission-read";
import { createDynamicsConnector } from "../connectors/dynamics-365";
import type { DynamicsConnector } from "../connectors/dynamics-365/port";
import { dynamicsSettingsFromVariables, type DynamicsSettings } from "../connectors/dynamics-365/settings";
import { catalogueViewOf, type TestOnlyCatalogueView } from "../connectors/shared/catalogue-entry";
import { DYNAMICS_AUDIENCE } from "../mocks/dynamics-365/tokens";
import type { DynamicsServices } from "../services/bff/src/dynamics/dynamics-doors";
import { createPowerAppsDoor } from "../connectors/power-apps";
import { powerAppsSettingsFromVariables } from "../connectors/power-apps/settings";
import { canonicalFieldClasses, type AppActionServices } from "../services/bff/src/app-actions/app-action-door";
import { findSeededUser } from "../mocks/shared/persona";
import { createDynamicsMock, type DynamicsMock } from "../mocks/dynamics-365/server";
import type { IdentityMockServer } from "../mocks/identity/identity-mock-server";
import { createAppClientMock, type AppClientMock } from "../mocks/power-apps-client/server";
import { createPortalMock, type PortalMock } from "../mocks/power-pages/server";
import { PORTAL_AUDIENCE, PORTAL_READER_CLIENT_ID } from "../mocks/power-pages/tokens";
import { trustOfIdentityMock } from "../mocks/shared/identity-trust";
import type { MockRunManager } from "../mocks/shared/run-manager";

/** The client the identity mock gives a Power App's user tokens (`clientApp: "power-app"`; ADR-F039-03). */
export const POWER_APP_CLIENT_ID = "srih-sim-power-app";
export const PORTAL_READER_CREDENTIAL_NAME = "con-21-client-credential";

/** What the identity mock is told about CON-21's own client. The credential's value stays in the vault stand-in. */
export const PORTAL_READER_IDENTITY_CLIENT = {
  clientId: PORTAL_READER_CLIENT_ID, credentialName: PORTAL_READER_CREDENTIAL_NAME, audiences: [PORTAL_AUDIENCE],
};

export interface StartedMock<Mock> {
  mock: Mock;
  runId: string;
  url: string;
  certificatePem: string;
  close(): Promise<void>;
}

interface IdentityInput {
  manager: MockRunManager;
  identity: IdentityMockServer;
  identityUrl: string;
  port: number;
  simulationNow?: Date;
}

/** Starts the Dynamics 365 mock on the run manager every mock shares, trusting the identity mock's own run keys (DYN-01). */
export async function startSimulatedDynamicsMock(input: IdentityInput): Promise<StartedMock<DynamicsMock>> {
  const mock = createDynamicsMock({ manager: input.manager, identity: trustOfIdentityMock(input.identity, input.identityUrl) });
  // Making the run loads and checks the seed, so a refused seed stops the start.
  const { runId } = mock.createRun({ simulationNow: input.simulationNow });
  const listening = await mock.listen(input.port);
  return { mock, runId, url: listening.url, certificatePem: listening.certificatePem, close: listening.close };
}

/** Starts the portal site mock the same way; it trusts CON-21's own client token (PRT-01). */
export async function startSimulatedPortalMock(input: IdentityInput): Promise<StartedMock<PortalMock>> {
  const mock = createPortalMock({ manager: input.manager, identity: trustOfIdentityMock(input.identity, input.identityUrl) });
  const { runId } = mock.createRun({ simulationNow: input.simulationNow });
  const listening = await mock.listen(input.port);
  return { mock, runId, url: listening.url, certificatePem: listening.certificatePem, close: listening.close };
}

interface TokenSourceInput { identity: IdentityMockServer; identityUrl: string; controlCredential: () => string; certificate: Buffer }

/** Asks the identity mock's test-token route for a Power App user token of a seeded user (APC-01; F-004 contract 1.2.0). */
function powerAppTokenSource(input: TokenSourceInput) {
  return (userAlias: string): Promise<string> => {
    const hubUserId = findSeededUser(userAlias)?.personaId;
    const account = hubUserId === undefined ? undefined : input.identity.stateFor("default").findUserById(hubUserId);
    if (account === undefined) return Promise.reject(new Error(`The identity mock has no user for ${userAlias}.`));
    return testTokenFrom(input, { userPrincipalName: account.userPrincipalName, clientApp: "power-app" });
  };
}

/** One token from the identity mock's test-token route. Simulated mode only: the route exists only in the identity mock. */
function testTokenFrom(input: TokenSourceInput, request: Record<string, string>): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const body = JSON.stringify(request);
    const outgoing = httpsRequest(`${input.identityUrl}/runs/default/test-tokens`, {
      method: "POST", ca: input.certificate,
      headers: { authorization: `Bearer ${input.controlCredential()}`, "content-type": "application/json", "content-length": String(Buffer.byteLength(body)) },
    }, (response) => {
      const chunks: Buffer[] = [];
      response.on("data", (chunk: Buffer) => chunks.push(chunk));
      response.on("end", () => {
        if (response.statusCode !== 201) return reject(new Error(`The identity mock gave no test token (status ${response.statusCode}).`));
        resolve(String((JSON.parse(Buffer.concat(chunks).toString("utf8")) as { accessToken: string }).accessToken));
      });
    });
    outgoing.on("error", reject);
    outgoing.end(body);
  });
}

// ----- CON-19 for the backend -----

/** Test harness only: a test-only catalogue view (DEC-F039-03), changed settings and a listener for the connector's lines. */
export interface DynamicsHarnessOptions extends TestOnlyCatalogueView {
  connectorSettings?: Partial<DynamicsSettings>;
  onDiagnostic?: (line: unknown) => void;
}

export interface SimulatedDynamicsServices extends DynamicsServices {
  connector: DynamicsConnector;
}

/**
 * CON-19 in simulated mode for the backend, with the user's Dynamics 365 token signed by the identity mock. The identity
 * mock's token stands in for the on-behalf-of exchange (OI-F017-03), so it is asked for as the user and no other.
 * Undefined outside simulated mode: nothing that reaches a mock can reach a sandbox or client environment.
 */
export function createSimulatedDynamicsServices(
  mode: "simulated" | "sandbox" | "live",
  input: TokenSourceInput & { mock: { url: string; certificatePem: string }; variables: Record<string, string | undefined>; harness?: DynamicsHarnessOptions },
): SimulatedDynamicsServices | undefined {
  if (mode !== "simulated") return undefined;
  const { harness = {} } = input;
  const settings = {
    ...dynamicsSettingsFromVariables({ ...input.variables, CON19_MODE: input.variables.CON19_MODE || "simulated", CON19_BASE_URL: input.variables.CON19_BASE_URL || input.mock.url }, "simulation"),
    trustedCertificatePem: input.mock.certificatePem,
    ...harness.connectorSettings,
  };
  // A simulated start must never reach another computer, whatever a variable says.
  if (!["127.0.0.1", "localhost", "[::1]"].includes(new URL(settings.baseUrl ?? "https://invalid.example").hostname)) {
    throw new Error("In simulated mode the Dynamics 365 address must be on this computer.");
  }
  const connector = createDynamicsConnector(settings, {
    ...catalogueViewOf(harness),
    // Names, outcomes and the request identifier only: never a value or a token.
    diagnostics: (line) => {
      process.stdout.write(`${JSON.stringify({ source: "dynamics-365-connector", ...line })}\n`);
      harness.onDiagnostic?.(line);
    },
  });
  return {
    connector,
    userTokenFor: async (claims) => {
      const account = input.identity.stateFor("default").findUserById(claims.oid);
      return account === undefined ? undefined : testTokenFrom(input, { userPrincipalName: account.userPrincipalName, audience: DYNAMICS_AUDIENCE });
    },
  };
}

// ----- CON-20 for the backend -----

/** Test harness only: a test-only catalogue view for CON-20 (DEC-F039-03). */
export type PowerAppsHarnessOptions = TestOnlyCatalogueView;

/**
 * CON-20, the Power App door, in simulated mode for the backend. CON-20 calls nothing, so it has no mock to point at: the
 * app client mock is the caller. Undefined outside simulated mode, so only a simulated start can serve an app action.
 */
export function createSimulatedAppActionServices(
  mode: "simulated" | "sandbox" | "live",
  input: { variables: Record<string, string | undefined>; powerAppClientIds: readonly string[]; harness?: PowerAppsHarnessOptions },
): AppActionServices | undefined {
  if (mode !== "simulated") return undefined;
  const settings = powerAppsSettingsFromVariables({ ...input.variables, CON20_MODE: input.variables.CON20_MODE || "simulated" }, "simulation", input.powerAppClientIds);
  const door = createPowerAppsDoor(settings, {
    ...catalogueViewOf(input.harness),
    diagnostics: (line) => process.stdout.write(`${JSON.stringify({ source: "power-apps-connector", ...line })}\n`),
  });
  return { door };
}

/** The class of a field a Power App door returned, from the canonical model; a name the model does not have is "unclassified". */
const classOfReturnedField = (): ((fieldName: string) => string) => {
  const classes = canonicalFieldClasses();
  return (fieldName) => (Object.hasOwn(classes, fieldName) ? classes[fieldName] : "unclassified");
};

/** Starts the app client mock; it calls the BFF at the address the backend part sets, read at each run. */
export async function startSimulatedAppClientMock(input: Omit<IdentityInput, "simulationNow"> & {
  controlCredential: () => string;
  certificate: Buffer;
  bffUrl: () => string;
}): Promise<StartedMock<AppClientMock>> {
  const mock = createAppClientMock({
    manager: input.manager,
    tokenFor: powerAppTokenSource({ identity: input.identity, identityUrl: input.identityUrl, controlCredential: input.controlCredential, certificate: input.certificate }),
    bff: () => ({ url: input.bffUrl(), certificatePem: input.certificate.toString("utf8") }),
    classOf: classOfReturnedField(),
  });
  const { runId } = mock.createRun();
  const listening = await mock.listen(input.port);
  return { mock, runId, url: listening.url, certificatePem: listening.certificatePem, close: listening.close };
}

// ----- CON-21 for the background service -----

/** Test harness only: a test-only catalogue view (DEC-F039-03), changed settings and a listener for the connector's lines. */
export interface PortalHarnessOptions extends TestOnlyCatalogueView {
  connectorSettings?: Partial<PortalSettings>;
  onDiagnostic?: (line: unknown) => void;
}

export interface SimulatedPortalServices {
  connector: PortalConnector;
  /** The job `portal-submission-read`, and how many identifiers it has handed on (in memory: DEC-F039-07). */
  job: PortalSubmissionReadJob;
  handedOnCount(): number;
}

/**
 * CON-21 in simulated mode, with its own client credential read by name from the vault stand-in, and the job that uses it.
 * Undefined outside simulated mode: nothing that reaches a mock can reach a sandbox or client site.
 */
export function createSimulatedPortalServices(
  mode: "simulated" | "sandbox" | "live",
  input: {
    mock: { url: string; certificatePem: string };
    secrets: SecretStore;
    identityUrl: string;
    identityCertificatePem: string;
    variables: Record<string, string | undefined>;
    harness?: PortalHarnessOptions;
  },
): SimulatedPortalServices | undefined {
  if (mode !== "simulated") return undefined;
  const { harness = {} } = input;
  const settings = {
    ...portalSettingsFromVariables({
      ...input.variables,
      CON21_MODE: input.variables.CON21_MODE || "simulated",
      CON21_BASE_URL: input.variables.CON21_BASE_URL || input.mock.url,
      CON21_TOKEN_URL: input.variables.CON21_TOKEN_URL || `${input.identityUrl}/runs/default/evo-sim/oauth2/v2.0/token`,
    }, "simulation"),
    trustedCertificatePem: input.mock.certificatePem,
    tokenCertificatePem: input.identityCertificatePem,
    ...harness.connectorSettings,
  };
  // A simulated start must never reach another computer, whatever a variable says.
  if (!["127.0.0.1", "localhost", "[::1]"].includes(new URL(settings.baseUrl ?? "https://invalid.example").hostname)) {
    throw new Error("In simulated mode the portal site address must be on this computer.");
  }
  const connector = createPowerPagesConnector(settings, {
    secrets: input.secrets,
    ...catalogueViewOf(harness),
    // Names, outcomes and the request identifier only: never a value or a token.
    diagnostics: (line) => {
      process.stdout.write(`${JSON.stringify({ source: "power-pages-connector", ...line })}\n`);
      harness.onDiagnostic?.(line);
    },
  });
  const handedOn = createInMemoryHandedOnSubmissions();
  return { connector, job: createPortalSubmissionReadJob({ portal: connector, handedOn }), handedOnCount: () => handedOn.count() };
}
