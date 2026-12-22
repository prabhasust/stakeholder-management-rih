// T003 (CR-F029-05, CR-F029-03 appid part; D3, D5 of contracts/changes-to-other-features.md; FR-016, FR-023,
// SIM-M365-04, SIM-MCK-04): the identity mock issues test tokens to a chosen client, or to none, beside F-039's
// `clientApp`; the BFF's verifier reads `appid` from a version 1 token. Synthetic ids only.
import "../../support/offline-setup";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { JoseTokenVerifier } from "../../../services/bff/src/auth/jose-token-verifier";
import { parseEnvironmentProfile } from "../../../services/bff/src/config/environment-profile";
import { simulatedProfileJson } from "../../helpers/backend-harness";
import { WEB_CLIENT_ID, readClaims, startIdentityMockForTest, type IdentityMockHarness } from "../../helpers/identity-mock-harness";

const USER = "test.user01@evo-sim.example";
const APPROVED_A = "00000000-0000-4000-8000-0000000000c1";
const APPROVED_B = "00000000-0000-4000-8000-0000000000c2";
const UNLISTED_COPILOT = "00000000-0000-4000-8000-0000000000c8";
const UNLISTED_AGENT = "00000000-0000-4000-8000-0000000000c9";

let identity: IdentityMockHarness;

beforeAll(async () => { identity = await startIdentityMockForTest({ powerAppClient: true }); }, 60_000);
afterAll(async () => { await identity?.close(); });

function issueTestToken(body: Record<string, unknown>) {
  return identity.request(`/runs/${identity.runId}/test-tokens`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${identity.controlCredential}` },
    body: JSON.stringify({ userPrincipalName: USER, ...body }),
  });
}

describe("the assistant clients the mock knows (T-CTRD-01)", () => {
  it("lists two approved and two unlisted stand-ins, by the names the plan gives", () => {
    const clients = JSON.parse(readFileSync("mocks/identity/assistant-clients.json", "utf8")) as Array<{ clientId: string; name: string }>;
    expect(clients).toEqual([
      { clientId: APPROVED_A, name: "assistant-client-mock-a" },
      { clientId: APPROVED_B, name: "assistant-client-mock-b" },
      { clientId: UNLISTED_COPILOT, name: "copilot-stand-in" },
      { clientId: UNLISTED_AGENT, name: "local-agent-stand-in" },
    ]);
  });
});

describe("test tokens with clientId and omitClient (T-CTRD-01)", () => {
  it("gives azp of the web client when clientId names it", async () => {
    const reply = await issueTestToken({ clientId: WEB_CLIENT_ID });
    expect(reply.status).toBe(201);
    expect(readClaims(reply.json().accessToken).azp).toBe(WEB_CLIENT_ID);
  });

  it.each([APPROVED_A, APPROVED_B, UNLISTED_COPILOT, UNLISTED_AGENT])("gives azp of %s when clientId names a listed assistant client", async (clientId) => {
    const reply = await issueTestToken({ clientId });
    expect(reply.status).toBe(201);
    expect(readClaims(reply.json().accessToken)).toMatchObject({ azp: clientId, simulated: true });
  });

  it("refuses a clientId that is neither the web client nor listed, and one that is not a string", async () => {
    expect((await issueTestToken({ clientId: "00000000-0000-4000-8000-0000000000ff" })).status).toBe(400);
    expect((await issueTestToken({ clientId: "not a client id!" })).status).toBe(400);
    expect((await issueTestToken({ clientId: 7 })).status).toBe(400);
  });

  it("gives a token with no azp when omitClient is true, and the web client's when it is false", async () => {
    const without = readClaims((await issueTestToken({ omitClient: true })).json().accessToken);
    expect(without).not.toHaveProperty("azp");
    expect(readClaims((await issueTestToken({ omitClient: false })).json().accessToken).azp).toBe(WEB_CLIENT_ID);
  });

  it("refuses omitClient that is not a boolean", async () => {
    expect((await issueTestToken({ omitClient: "yes" })).status).toBe(400);
  });

  it("refuses clientApp with clientId or with omitClient", async () => {
    expect((await issueTestToken({ clientApp: "web-app", clientId: APPROVED_A })).status).toBe(400);
    expect((await issueTestToken({ clientApp: "power-app", omitClient: true })).status).toBe(400);
  });

  it("leaves F-039's clientApp tokens as they were", async () => {
    expect(readClaims((await issueTestToken({ clientApp: "power-app" })).json().accessToken).azp).toBe("srih-sim-power-app");
    expect(readClaims((await issueTestToken({})).json().accessToken).azp).toBe(WEB_CLIENT_ID);
  });
});

describe("the BFF verifier reads the client of a version 1 token (T-CTRD-01)", () => {
  function verifier(): JoseTokenVerifier {
    const profile = parseEnvironmentProfile(simulatedProfileJson(identity));
    return new JoseTokenVerifier(profile, { trustedCertificate: readFileSync(".local/tls/cert.pem") });
  }

  /** The mock's own signing keys, so the verifier accepts it: a token as the mock issues it, with its client claim moved to the version 1 form. */
  async function versionOneTokenFor(appid: string): Promise<string> {
    const issued = readClaims((await issueTestToken({ clientId: APPROVED_A })).json().accessToken);
    const { azp: _azp, ...rest } = issued;
    return identity.mock.stateFor(identity.runId).keys.sign("evo-sim", { ...rest, ver: "1.0", appid });
  }

  it("takes appid as the client when ver is 1.0 and there is no azp", async () => {
    expect((await verifier().verify(await versionOneTokenFor(APPROVED_A))).azp).toBe(APPROVED_A);
  });

  it("drops an appid that is not shaped like a client id, so the client is unknown", async () => {
    expect((await verifier().verify(await versionOneTokenFor("not a client id!"))).azp).toBeUndefined();
  });

  it("still reads azp from a version 2 token, and ignores appid there", async () => {
    const token = (await issueTestToken({ clientId: APPROVED_B })).json().accessToken as string;
    const claims = readClaims(token);
    const withStrayAppid = identity.mock.stateFor(identity.runId).keys.sign("evo-sim", { ...claims, appid: APPROVED_A });
    expect((await verifier().verify(token)).azp).toBe(APPROVED_B);
    expect((await verifier().verify(withStrayAppid)).azp).toBe(APPROVED_B);
  });
});
