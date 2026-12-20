// Starts the identity mock for a test on a free loopback port with the fixture seed and the local certificate.
// Also gives tests a small HTTPS client that trusts that certificate and never follows a redirect.
import { createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { request as httpsRequest } from "node:https";
import type { AddressInfo } from "node:net";
import { LocalVaultStandIn } from "../../connectors/shared/secret-store";
import { createIdentityMockServer, type IdentityMockServer } from "../../mocks/identity/identity-mock-server";
import { EngineIntakeRegistry } from "../../mocks/shared/engine-intake-registry";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { createLocalCertificate } from "../../scripts/create-local-certificate";
import { writeMiniIdentitySeed } from "./mini-identity-seed";

export const WEB_CLIENT_ID = "00000000-0000-4000-8000-0000000000a1";
export const BACKEND_AUDIENCE = "api://00000000-0000-4000-8000-0000000000b1";
export const BACKEND_SCOPE = `${BACKEND_AUDIENCE}/access_as_user`;
export const CONNECTOR_CLIENT_ID = "00000000-0000-4000-8000-0000000000d1";
export const CONNECTOR_CREDENTIAL_NAME = "con-01-service-credential";
// Made up for the tests; not a credential for any system.
export const CONNECTOR_CREDENTIAL_VALUE = "test-only-connector-credential-value";
export const MESSAGING_CLIENT_ID = "srih-sim-messaging";
export const MESSAGING_CREDENTIAL_NAME = "con-22-client-credential";
export const MESSAGING_CREDENTIAL_VALUE = "test-only-messaging-credential-value";
export const MESSAGING_AUDIENCES = ["https://servicebus.azure.net", "https://logic.azure.com"] as const;
// F-039. ASSUMPTION: the portal audience is a synthetic address; the plan names none (implementation-notes.md).
export const POWER_APP_CLIENT_ID = "srih-sim-power-app";
export const PORTAL_READER_CLIENT_ID = "srih-sim-portal-reader";
export const PORTAL_READER_CREDENTIAL_NAME = "con-21-client-credential";
export const PORTAL_READER_CREDENTIAL_VALUE = "test-only-portal-reader-credential-value";
export const PORTAL_AUDIENCE = "https://portal.srih-sim.example";
export const REDIRECT_URI ="https://127.0.0.1:5173/";
export const POST_LOGOUT_URI = "https://127.0.0.1:5173/signed-out";
export const SESSION_TIMEOUT_MINUTES = 30;

export interface TestResponse {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  text: string;
  /** The body as sent, for a reply that is a file. */
  bytes: Buffer;
  json: () => any; // eslint-disable-line @typescript-eslint/no-explicit-any -- tests read many reply shapes
}

export interface RequestOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
}

export interface IdentityMockHarness {
  baseUrl: string;
  runId: string;
  /** The F-002 mock-control credential of the default run. */
  controlCredential: string;
  manager: MockRunManager;
  mock: IdentityMockServer;
  request: (path: string, options?: RequestOptions) => Promise<TestResponse>;
  close: () => Promise<void>;
}

/** `{ certificate }` is read once; the certificate is the repository's local one under .local/tls. */
export async function startIdentityMockForTest(
  overrides: {
    seedPath?: string; slowDelayMilliseconds?: number; throttleRetryAfterSeconds?: number; now?: () => Date;
    changeRecordsPath?: string; changeRecordsChecks?: { seedsFolder?: string; logPath?: string };
    /** F-040: gives the mock CON-22's client; its credential is the one below. */
    messagingClient?: boolean;
    /** F-039: gives the mock the Power App client (`clientApp: "power-app"` test tokens). */
    powerAppClient?: boolean;
    /** F-039: gives the mock CON-21's client; its credential is the one above. */
    portalReaderClient?: boolean;
  } = {},
): Promise<IdentityMockHarness> {
  const { certificatePath, keyPath } = createLocalCertificate();
  const certificate = readFileSync(certificatePath);
  // The default run's seed is only a label here: the identity data comes from `seedPath`. The real sys-001 is refused
  // until a person has recorded the review (FR-033), so the run is made on a seed that has no review.
  // Each test mock has its own intake registry, so one test's SYS-001 intake never answers another's (F-009).
  const manager = new MockRunManager(100, {
    defaultRun: { personaId: "MOCK-TEST-PERSONA", seedName: "sys-002" },
    intakeRegistry: new EngineIntakeRegistry(),
  });
  const mock = createIdentityMockServer({
    manager,
    tls: { cert: certificate, key: readFileSync(keyPath) },
    seedPath: overrides.seedPath ?? writeMiniIdentitySeed(),
    webClientId: WEB_CLIENT_ID,
    backendAudience: BACKEND_AUDIENCE,
    backendScope: BACKEND_SCOPE,
    redirectUris: [REDIRECT_URI],
    postLogoutRedirectUris: [POST_LOGOUT_URI],
    sessionTimeoutMinutes: SESSION_TIMEOUT_MINUTES,
    connectorClientId: CONNECTOR_CLIENT_ID,
    connectorCredentialName: CONNECTOR_CREDENTIAL_NAME,
    secrets: new LocalVaultStandIn({
      [CONNECTOR_CREDENTIAL_NAME]: CONNECTOR_CREDENTIAL_VALUE,
      [MESSAGING_CREDENTIAL_NAME]: MESSAGING_CREDENTIAL_VALUE,
      [PORTAL_READER_CREDENTIAL_NAME]: PORTAL_READER_CREDENTIAL_VALUE,
    }),
    messagingClient: overrides.messagingClient
      ? { clientId: MESSAGING_CLIENT_ID, credentialName: MESSAGING_CREDENTIAL_NAME, audiences: [...MESSAGING_AUDIENCES] }
      : undefined,
    powerAppClientId: overrides.powerAppClient ? POWER_APP_CLIENT_ID : undefined,
    portalReaderClient: overrides.portalReaderClient
      ? { clientId: PORTAL_READER_CLIENT_ID, credentialName: PORTAL_READER_CREDENTIAL_NAME, audiences: [PORTAL_AUDIENCE] }
      : undefined,
    slowDelayMilliseconds: overrides.slowDelayMilliseconds,
    throttleRetryAfterSeconds: overrides.throttleRetryAfterSeconds,
    now: overrides.now,
    changeRecordsPath: overrides.changeRecordsPath,
    changeRecordsChecks: overrides.changeRecordsChecks,
  });
  await new Promise<void>((resolve) => mock.server.listen(0, "127.0.0.1", resolve));
  const port = (mock.server.address() as AddressInfo).port;
  const baseUrl = `https://127.0.0.1:${port}`;
  mock.setBaseUrl(baseUrl);

  const request = (path: string, options: RequestOptions = {}) =>
    sendRequest(certificate, path.startsWith("http") ? path : `${baseUrl}${path}`, options);
  return {
    baseUrl,
    runId: "default",
    controlCredential: manager.getRun("default")?.credential.credential ?? "",
    manager,
    mock,
    request,
    close: () => new Promise<void>((resolve) => { mock.server.close(() => resolve()); mock.server.closeAllConnections(); }),
  };
}

/** One HTTPS request that trusts only the given certificate. */
export function sendRequest(certificate: Buffer, url: string, options: RequestOptions = {}): Promise<TestResponse> {
  return new Promise((resolve, reject) => {
    const outgoing = httpsRequest(url, { method: options.method ?? "GET", headers: options.headers, ca: certificate }, (incoming) => {
      const chunks: Buffer[] = [];
      incoming.on("data", (chunk: Buffer) => chunks.push(chunk));
      incoming.on("end", () => {
        const bytes = Buffer.concat(chunks);
        const text = bytes.toString("utf8");
        resolve({ status: incoming.statusCode ?? 0, headers: incoming.headers, text, bytes, json: () => JSON.parse(text) });
      });
    });
    outgoing.on("error", reject);
    if (options.body !== undefined) outgoing.write(options.body);
    outgoing.end();
  });
}

/** A PKCE pair, made the way a browser client makes one. */
export function makePkcePair(): { verifier: string; challenge: string } {
  const verifier = randomBytes(48).toString("base64url");
  return { verifier, challenge: createHash("sha256").update(verifier).digest("base64url") };
}

export function formBody(values: Record<string, string>): string {
  return new URLSearchParams(values).toString();
}

/** Opens the authorize page and returns the sign-in handle and the session cookie the page set, if any. */
export async function openAuthorize(
  harness: IdentityMockHarness,
  tenantKey: string,
  challenge: string,
  extra: Record<string, string> = {},
  cookie?: string,
): Promise<TestResponse> {
  const query = formBody({
    client_id: WEB_CLIENT_ID,
    response_type: "code",
    redirect_uri: REDIRECT_URI,
    scope: `openid profile ${BACKEND_SCOPE}`,
    state: "state-1",
    nonce: "nonce-1",
    code_challenge: challenge,
    code_challenge_method: "S256",
    ...extra,
  });
  return harness.request(`/runs/${harness.runId}/${tenantKey}/oauth2/v2.0/authorize?${query}`, {
    headers: cookie ? { cookie } : undefined,
  });
}

/** Reads the hidden `signInRequest` handle out of the sign-in page. */
export function readSignInHandle(page: TestResponse): string {
  const match = /name="signInRequest" value="([^"]+)"/.exec(page.text);
  if (!match) throw new Error("the sign-in page holds no signInRequest handle");
  return match[1];
}

/** Posts the sign-in form and returns the redirect target and any cookie set. */
export async function submitSignIn(
  harness: IdentityMockHarness,
  tenantKey: string,
  handle: string,
  form: { action: "sign_in" | "cancel"; userPrincipalName?: string },
): Promise<{ response: TestResponse; location: URL }> {
  const values: Record<string, string> = { action: form.action, signInRequest: handle };
  if (form.userPrincipalName) values.userPrincipalName = form.userPrincipalName;
  const response = await harness.request(`/runs/${harness.runId}/${tenantKey}/oauth2/v2.0/authorize`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: formBody(values),
  });
  const location = response.headers.location;
  return { response, location: new URL(typeof location === "string" ? location : "https://invalid.example/") };
}

/** Decodes the claims of a JWT without checking it; tests read claims, the mock's own check is tested separately. */
export function readClaims(jwt: string): Record<string, any> { // eslint-disable-line @typescript-eslint/no-explicit-any
  return JSON.parse(Buffer.from(jwt.split(".")[1], "base64url").toString("utf8")) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
}
