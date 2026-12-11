// T-MCK-02 (F-040 FR-021, rule MSG-01, SC-010): the messaging mock answers 401 to every caller but CON-22's own service
// identity asking for the audience of the interface it calls.
import "../support/offline-setup";
import { generateKeyPairSync, createSign } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  LOGIC_APPS, QUEUE, SERVICE_BUS, WORKFLOW, startMessagingHarness, type MessagingHarness,
} from "../helpers/con-22-harness";
import { CONNECTOR_CLIENT_ID, CONNECTOR_CREDENTIAL_VALUE, formBody, readClaims } from "../helpers/identity-mock-harness";

let harness: MessagingHarness;
beforeAll(async () => { harness = await startMessagingHarness(); }, 60_000);
afterAll(async () => { await harness?.close(); });

const workflowHeaders = { "content-type": "application/json", "x-ms-client-tracking-id": "MSG-T-1" };
const messagingCall = (token: string | null) => harness.call("POST", `${QUEUE}/messages/head`, { token });
const workflowCall = (token: string | null) => harness.call("POST", WORKFLOW, { token, headers: workflowHeaders, body: "{}" });

/** A token the identity mock's own keys sign, with CON-22's claims changed as given. */
async function signedByTheIdentityMock(changes: Record<string, unknown>): Promise<string> {
  const claims = readClaims(await harness.tokenFor(SERVICE_BUS));
  return harness.identity.mock.stateFor(harness.identity.runId).keys.sign("evo-sim", { ...claims, ...changes });
}

/** A token another issuer signs: every claim right, the key and issuer not this run's. */
async function realIssuerToken(): Promise<string> {
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const claims = { ...readClaims(await harness.tokenFor(SERVICE_BUS)), iss: "https://login.example.invalid/tenant/v2.0" };
  const part = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const unsigned = `${part({ alg: "RS256", kid: "MOCK-KEY-other", typ: "JWT" })}.${part(claims)}`;
  return `${unsigned}.${createSign("RSA-SHA256").update(unsigned).sign(privateKey).toString("base64url")}`;
}

async function directoryConnectorToken(): Promise<string> {
  const reply = await harness.identity.request(`/runs/${harness.identity.runId}/evo-sim/oauth2/v2.0/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: formBody({ grant_type: "client_credentials", client_id: CONNECTOR_CLIENT_ID, client_secret: CONNECTOR_CREDENTIAL_VALUE, scope: `https://graph.microsoft.com/${".default"}` }),
  });
  expect(reply.status).toBe(200);
  return (reply.json() as { access_token: string }).access_token;
}

describe("t_mck_02 only CON-22's service identity", () => {
  it("accepts CON-22's token for each interface's own audience", async () => {
    expect((await messagingCall(await harness.tokenFor(SERVICE_BUS))).status).toBe(201);
    expect((await workflowCall(await harness.tokenFor(LOGIC_APPS))).status).toBe(202);
  });

  it("refuses CON-22's token for the other audience, each way", async () => {
    expect((await messagingCall(await harness.tokenFor(LOGIC_APPS))).status).toBe(401);
    expect((await workflowCall(await harness.tokenFor(SERVICE_BUS))).status).toBe(401);
  });

  it.each([
    ["no token", async () => null],
    ["a token of a real issuer", realIssuerToken],
    ["an expired token", () => signedByTheIdentityMock({ exp: Math.floor(Date.now() / 1000) - 60 })],
    ["a seeded user's token", () => signedByTheIdentityMock({ idtyp: undefined, appid: undefined, oid: "U001", scp: "access_as_user" })],
    ["a retail-side probe user's token", () => signedByTheIdentityMock({ idtyp: undefined, appid: undefined, oid: "RETAIL-PROBE-USER", scp: "access_as_user" })],
    ["a user token naming CON-22 as its client", () => signedByTheIdentityMock({ idtyp: "user" })],
    ["the directory connector's token", directoryConnectorToken],
    ["another application's token for the right audience", () => signedByTheIdentityMock({ appid: CONNECTOR_CLIENT_ID })],
  ])("refuses %s on a messaging route and the workflow route, and does nothing", async (_name, tokenOf) => {
    const before = JSON.stringify(harness.mock.statusView(harness.runId));
    const token = await (tokenOf as () => Promise<string | null>)();
    expect((await messagingCall(token)).status).toBe(401);
    expect((await workflowCall(token)).status).toBe(401);
    expect(JSON.stringify(harness.mock.statusView(harness.runId))).toBe(before);
    expect(harness.mock.requestLog(harness.runId).slice(-2).map((entry) => entry.outcome)).toEqual(["401", "401"]);
  });
});
