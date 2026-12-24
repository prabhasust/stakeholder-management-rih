// Starts the backend for a test on a free loopback port, optionally against a running identity mock.
// The profile is the simulated fixture with the issuer addresses pointed at the mock's real port.
import { readFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import type { BackendAccessServices } from "../../services/bff/src/api/me-access-route";
import type { MembershipSource } from "../../services/bff/src/auth/auth-decision";
import type { TokenVerifier } from "../../services/bff/src/auth/token-verifier";
import type { JobControlServices } from "../../services/bff/src/job-control/relay";
import { agreeingMembership } from "../support/agreeing-membership";
import { parseEnvironmentProfile, type EnvironmentProfile } from "../../services/bff/src/config/environment-profile";
import type { AuthLog, AuthLogEntry } from "../../services/bff/src/logging/auth-log";
import { createBackendServer, type BackendOptions as ServerOptions } from "../../services/bff/src/server";
import { sendRequest, type IdentityMockHarness, type RequestOptions, type TestResponse } from "./identity-mock-harness";

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- tests change nested fixture fields

/** Keeps entries in memory so a test can read exactly what was logged. */
export class MemoryAuthLog implements AuthLog {
  public readonly entries: AuthLogEntry[] = [];
  public write(entry: AuthLogEntry): void {
    this.entries.push(entry);
  }
}

export interface BackendHarness {
  baseUrl: string;
  profile: EnvironmentProfile;
  log: MemoryAuthLog;
  request: (path: string, options?: RequestOptions) => Promise<TestResponse>;
  close: () => Promise<void>;
}

export interface BackendOptions {
  identity?: IdentityMockHarness;
  /** Changes the profile JSON before it is checked. */
  changeProfile?: (profile: Json) => void;
  /**
   * Changes the checked profile. For one purpose: the loader refuses a sandbox profile with a loopback issuer,
   * so a test that needs "sandbox mode, issuer reachable at the mock" sets the mode here, after the check.
   */
  changeCheckedProfile?: (profile: EnvironmentProfile) => EnvironmentProfile;
  verifier?: TokenVerifier;
  /** F-006's access services (tests/support/access-backend.ts); absent, the F-006 routes reply 503. */
  access?: BackendAccessServices;
  /**
   * F-009's membership record and clock. Absent, the directory agrees with every token (tests/support/agreeing-membership.ts),
   * so the tests written before F-009 check what they always checked. F-009's own tests pass a real pick-up's record.
   */
  membership?: MembershipSource;
  /** F-009's job-control relay services (T034); absent, the relay routes answer 503 when the profile names them. */
  jobControl?: JobControlServices;
  /** F-018: the switch that turns calendar matching on, for the tests of when the server refuses it. */
  calendarMatchingTestSwitch?: boolean;
  /** F-029: more of the server's own options (the assistant, the outbox, elevation, the Power App list), passed on as given. */
  serverOptions?: Partial<ServerOptions>;
}

/** The simulated fixture profile, with the issuer pointed at the mock when one is given. */
export function simulatedProfileJson(identity?: IdentityMockHarness): Json {
  const profile = JSON.parse(readFileSync("tests/fixtures/environment-profiles/simulated.json", "utf8")) as Json;
  if (identity) {
    const issuer = `${identity.baseUrl}/runs/default/evo-sim/v2.0`;
    profile.identity.trustedIssuer = issuer;
    profile.identity.metadataUrl = `${issuer}/.well-known/openid-configuration`;
  }
  return profile;
}

export async function startBackendForTest(options: BackendOptions = {}): Promise<BackendHarness> {
  const profileJson = simulatedProfileJson(options.identity);
  options.changeProfile?.(profileJson);
  const checked = parseEnvironmentProfile(profileJson);
  const profile = options.changeCheckedProfile ? options.changeCheckedProfile(checked) : checked;
  const certificate = readFileSync(".local/tls/cert.pem");
  const log = new MemoryAuthLog();
  const server = createBackendServer({
    profile,
    tls: { cert: certificate, key: readFileSync(".local/tls/key.pem") },
    authLog: log,
    verifier: options.verifier,
    trustedCertificate: certificate,
    access: options.access,
    membership: options.membership ?? agreeingMembership(),
    jobControl: options.jobControl,
    calendarMatchingTestSwitch: options.calendarMatchingTestSwitch,
    ...options.serverOptions,
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `https://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return {
    baseUrl,
    profile,
    log,
    request: (path, requestOptions) => sendRequest(certificate, `${baseUrl}${path}`, requestOptions),
    close: () => new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections(); }),
  };
}

/** Asks the identity mock for a token for one of its accounts (see issueTestToken). */
export async function issueToken(identity: IdentityMockHarness, body: Record<string, unknown>): Promise<string> {
  const reply = await identity.request(`/runs/${identity.runId}/test-tokens`, {
    method: "POST",
    headers: { authorization: `Bearer ${identity.controlCredential}`, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (reply.status !== 201) throw new Error(`the mock did not issue a token (status ${reply.status})`);
  return reply.json()["accessToken"] as string;
}

export const bearer = (jwt: string) => ({ authorization: `Bearer ${jwt}` });
