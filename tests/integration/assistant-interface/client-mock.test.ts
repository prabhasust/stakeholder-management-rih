// T012 (F-029; FR-016, FR-024, NFR-001, SIM-MCK-04, SIM-MCK-14, SIM-MCK-18, SIM-ENV-05; T-MOCK-01, T-CTR-02): the assistant
// client mock (SIM 5.17) through the started system with outbound network blocked.
// The first block needs the started system (`startSystem()`). Pack 2.38.0's identity seed (GEN-038) has no review record
// yet, and a person must write it, so the system stops at `mock-SYS-001` and that block is `not run (GEN-038 review record
// missing)`. It is written and runs as soon as the record exists. The other blocks run in this process.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generateKeyPair, SignJWT } from "jose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { blockOutboundNetwork } from "../../support/block-outbound-network";
import { createAssistantClientMock } from "../../../mocks/assistant-client/client";
import { startSystem, type StartedSystem } from "../../helpers/started-system";
import { CLIENTS, TEST_USER_KEYS } from "../../helpers/interface-users";
import { sendRequest, startIdentityMockForTest, type IdentityMockHarness } from "../../helpers/identity-mock-harness";
import { sendToMock } from "../../helpers/assistant-mock-harness";
import { bearer, issueToken, startBackendForTest } from "../../helpers/backend-harness";
import { stubCaptureClient } from "../../helpers/ai-capture-connector";
import { toProfile150 } from "../../helpers/interface-backend";
import { createAssistantConnector } from "../../../connectors/assistant/index";

const CONTRACT = "specs/029-assistant-interface-for-other/contracts/assistant-interface.openapi.yaml";
const QUESTIONS = "/api/v1/assistant-interface/questions";
const AGENT_PATH = "/copilotstudio/dataverse-backed/authenticated/bots/srih_hubAssistant/conversations";

let system: StartedSystem;
let unblock: () => void;

/** The claims of a token, read without checking the signature (the test only needs to see who issued it). */
const claimsOf = (token: string) => JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8")) as Record<string, string>;

describe("the started system with the assistant client mock (T-MOCK-01)", () => {
  beforeAll(async () => {
    unblock = blockOutboundNetwork();
    system = await startSystem();
  }, 600_000);
  afterAll(async () => { unblock?.(); await system?.stop(); });

  it("readies the assistant-client part within 300 s, in place of the readiness-only mock-SYS-018", () => {
    expect(system.partNames).toContain("assistant-client");
    expect(system.partNames).not.toContain("mock-SYS-018");
    expect(system.readySeconds).toBeLessThan(300);
  });

  it("asks as each of the four users with identity-mock tokens only, and the hub accepts the tokens", async () => {
    const client = system.assistantClient;
    client.startRun("t012-asks");
    const issuer = `${system.addresses["identity-mock"]}/runs/default/`;
    let asked = 0;
    for (const user of TEST_USER_KEYS) {
      const token = await client.tokenFor(user);
      // The token is the identity mock's: issued for the hub user, to the first approved assistant's client.
      expect(claimsOf(token).iss.startsWith(issuer)).toBe(true);
      expect(claimsOf(token).azp).toBe(CLIENTS.approvedA);
      const result = await client.ask({ askedBy: user, question: "What does the hub hold on a thing that is not there?" });
      // Not signed in (401) or not allowed (403) would mean the token was refused. What the answer is, is T021's to check.
      expect([401, 403]).not.toContain(result.status);
      asked += 1;
    }
    expect(asked).toBe(4);
    const record = client.readRecord();
    expect(record.map((line) => line.askedBy)).toEqual(TEST_USER_KEYS.map((key) => key));
    expect(record.every((line) => line.clientId === CLIENTS.approvedA)).toBe(true);
    // No token is written to the record.
    expect(JSON.stringify(record)).not.toMatch(/eyJ[A-Za-z0-9_-]{10,}/);
  });

  it("is refused for a real-format token that the run's key did not sign, by the hub and by the assistant mock", async () => {
    const { privateKey } = await generateKeyPair("RS256");
    const now = Math.floor(Date.now() / 1000);
    const claims = (await system.assistantClient.tokenFor("networkEngagerSensitive")).split(".")[1];
    const payload = JSON.parse(Buffer.from(claims, "base64url").toString("utf8"));
    const forged = await new SignJWT(payload).setProtectedHeader({ alg: "RS256", kid: "not-the-run-key" }).setIssuedAt(now).sign(privateKey);
    const hub = await sendRequest(system.certificate, `${system.addresses.backend}${QUESTIONS}`, {
      method: "POST", headers: { authorization: `Bearer ${forged}`, "content-type": "application/json" }, body: JSON.stringify({ question: "Anything?" }),
    });
    expect(hub.status).toBe(401);
    const mock = await sendToMock(system.assistant, "POST", `${AGENT_PATH}?api-version=2022-03-01-preview`,
      { authorization: `Bearer ${forged}`, "x-srih-mock-run": system.assistant.runCredential }, { emitStartConversationEvent: false });
    expect(mock.status).toBe(401);
  });

  it("reads the same contract file as the interface, and holds no copy of it", () => {
    expect(system.assistantClient.contractPath).toBe(CONTRACT);
    const files = readdirSync("mocks/assistant-client");
    expect(files.filter((name) => name.endsWith(".yaml") || name.endsWith(".yml") || name.endsWith(".json"))).toEqual([]);
  });

});

describe("the client mock's own rules, in process (T-PACK-03 client half, ACM-06)", () => {
  const certificate = readFileSync(".local/tls/cert.pem");
  const unreachable = { bffUrl: () => "https://127.0.0.1:1", identityUrl: () => "https://127.0.0.1:1", controlCredential: () => "none", certificate };

  it("refuses a seed of another pack version", () => {
    const folder = mkdtempSync(join(tmpdir(), "srih-client-seed-"));
    const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-018.json", "utf8")) as { packVersion: string };
    writeFileSync(join(folder, "sys-018.json"), JSON.stringify({ ...seed, packVersion: "0.0.1" }));
    const client = createAssistantClientMock({
      ...unreachable, userPrincipalNameOf: () => "nobody@evo-sim.example", seedsFolder: folder, recordFolder: mkdtempSync(join(tmpdir(), "srih-client-record-")),
    });
    expect(() => client.startRun("t012-other-version")).toThrow(/pack version/i);
  });

  it("loads the 20 items of the sys-018 seed", () => {
    const client = createAssistantClientMock({ ...unreachable, userPrincipalNameOf: () => "nobody@evo-sim.example", recordFolder: mkdtempSync(join(tmpdir(), "srih-client-record-")) });
    client.startRun("t012-items");
    expect(client.items().length).toBe(20);
  });

  it("deletes the earlier run's record when a run starts", () => {
    const folder = mkdtempSync(join(tmpdir(), "srih-client-record-"));
    mkdirSync(folder, { recursive: true });
    const client = createAssistantClientMock({ ...unreachable, userPrincipalNameOf: () => "nobody@evo-sim.example", recordFolder: folder });
    client.startRun("first");
    expect(existsSync(join(folder, "first.jsonl"))).toBe(true);
    client.startRun("second");
    expect(existsSync(join(folder, "first.jsonl"))).toBe(false);
    expect(existsSync(join(folder, "second.jsonl"))).toBe(true);
  });
});

// The same token rules, in this process: the identity mock and the hub's real token check, with no started system, so they run
// while the started system is blocked. The client mock is built as the started system builds it.
describe("the client mock's tokens, in process (T-MOCK-01, ACM-01)", () => {
  let identity: IdentityMockHarness;
  beforeAll(async () => { identity = await startIdentityMockForTest(); });
  afterAll(async () => { await identity.close(); });

  const clientFor = (bffUrl: string) => createAssistantClientMock({
    bffUrl: () => bffUrl, identityUrl: () => identity.baseUrl, controlCredential: () => identity.controlCredential,
    certificate: readFileSync(".local/tls/cert.pem"), userPrincipalNameOf: () => "test.user01@evo-sim.example",
    recordFolder: mkdtempSync(join(tmpdir(), "srih-client-record-")),
  });

  it("gets an identity-mock token for the user, issued to the client asked for (approved A by default)", async () => {
    const client = clientFor("https://127.0.0.1:1");
    const byDefault = claimsOf(await client.tokenFor("networkEngagerSensitive"));
    expect(byDefault.azp).toBe(CLIENTS.approvedA);
    expect(byDefault.iss.startsWith(`${identity.baseUrl}/runs/default/`)).toBe(true);
    expect(claimsOf(await client.tokenFor("networkEngagerSensitive", { clientId: CLIENTS.approvedB })).azp).toBe(CLIENTS.approvedB);
    expect(claimsOf(await client.tokenFor("networkEngagerSensitive", { clientId: CLIENTS.copilotStandIn })).azp).toBe(CLIENTS.copilotStandIn);
    expect(claimsOf(await client.tokenFor("networkEngagerSensitive", { omitClient: true })).azp).toBeUndefined();
  });

  it("cannot get a token for a client the identity mock does not know", async () => {
    await expect(clientFor("https://127.0.0.1:1").tokenFor("networkEngagerSensitive", { clientId: "00000000-0000-4000-8000-0000000000ff" })).rejects.toThrow(/no token/i);
  });

  it("is accepted by the hub's real token check, and a token another key signed is refused", async () => {
    const backend = await startBackendForTest({ identity, changeProfile: toProfile150 });
    try {
      const client = clientFor(backend.baseUrl);
      client.startRun("t012-in-process");
      const asked = await client.ask({ askedBy: "networkEngagerSensitive", question: "What does the hub hold on a thing that is not there?" });
      expect([401, 403]).not.toContain(asked.status);
      expect(asked.line.clientId).toBe(CLIENTS.approvedA);
      const { privateKey } = await generateKeyPair("RS256");
      const payload = JSON.parse(Buffer.from((await client.tokenFor("networkEngagerSensitive")).split(".")[1], "base64url").toString("utf8"));
      const forged = await new SignJWT(payload).setProtectedHeader({ alg: "RS256", kid: "not-the-run-key" }).sign(privateKey);
      const refused = await client.ask({ askedBy: "networkEngagerSensitive", question: "Anything?", token: forged });
      expect(refused.status).toBe(401);
      expect(refused.contractValid).toBe(true);
      expect(JSON.stringify(client.readRecord())).not.toMatch(/eyJ[A-Za-z0-9_-]{10,}/);
    } finally {
      await backend.close();
    }
  });
});

describe("the generated types (T-CTR-02)", () => {
  it("are what openapi-typescript makes of the interface contract today, so they compile with the contract they copy", () => {
    const folder = mkdtempSync(join(tmpdir(), "srih-client-types-"));
    const regenerated = join(folder, "interface-types.ts");
    execFileSync("npx", ["openapi-typescript", CONTRACT, "-o", regenerated], { stdio: "pipe" });
    expect(readFileSync("mocks/assistant-client/interface-types.ts", "utf8")).toBe(readFileSync(regenerated, "utf8"));
  }, 120_000);
});

// E12-29-01: the mode guard. With CON18_MODE not `simulated`, the identity mock's token is not accepted by the interface.
// The started system refuses every connector mode but `simulated` (LS-01), so this step runs the server in this process, with
// the real token check and the identity mock, and a setting that records every condition so that the setting is accepted.
// This step cannot pass before the guard in the route exists (T023); until then it stays red. T014's done-condition excludes it.
describe("a server whose CON18_MODE is not simulated (T-MOCK-01, non-simulated step)", () => {
  let identity: IdentityMockHarness;
  beforeAll(async () => { identity = await startIdentityMockForTest(); });
  afterAll(async () => { await identity.close(); });

  const SANDBOX_SETTINGS = { mode: "sandbox", environmentKind: "simulation", processingLocation: "Australia" } as const;
  const SIMULATED_SETTINGS = { mode: "simulated", environmentKind: "simulation", processingLocation: "Australia (developer workstation or build pipeline)" } as const;
  const askBody = JSON.stringify({ question: "What does the hub hold on \"Synthetic Organisation NET-G\"?" });

  /** One server, the assistant as a stub that keeps every call, and one question from the first mini account. */
  async function askWith(interfaceSettings: typeof SANDBOX_SETTINGS | typeof SIMULATED_SETTINGS) {
    const stub = stubCaptureClient("");
    const connector = createAssistantConnector({ variables: { CON11_MODE: "simulated" }, conversationClient: stub.client });
    const backend = await startBackendForTest({
      identity, changeProfile: toProfile150,
      serverOptions: { assistant: { connector, assistantTokenFor: () => "test-only-assistant-token" }, interfaceSettings },
    });
    try {
      const token = await issueToken(identity, { userPrincipalName: "test.user01@evo-sim.example", clientId: CLIENTS.approvedA });
      const reply = await backend.request(QUESTIONS, { method: "POST", headers: { ...bearer(token), "content-type": "application/json" }, body: askBody });
      return { reply, assistantCalls: stub.calls.length, reason: backend.log.entries.at(-1)?.reason };
    } finally {
      await backend.close();
    }
  }

  it("gives an identity-mock token 401 not_signed_in and sends nothing to the assistant", async () => {
    const { reply, assistantCalls, reason } = await askWith(SANDBOX_SETTINGS);
    expect(reply.status).toBe(401);
    expect(reply.json().type).toBe("urn:srih:problem:not_signed_in");
    expect(reason).toBe("mock_token_refused");
    expect(assistantCalls).toBe(0);
  });

  it("does not refuse the same token for that reason when CON18_MODE is simulated (the guard is the difference)", async () => {
    const { reply, reason } = await askWith(SIMULATED_SETTINGS);
    expect(reply.status).not.toBe(401);
    expect(reason).not.toBe("mock_token_refused");
  });
});
