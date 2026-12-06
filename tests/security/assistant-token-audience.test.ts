// T036 (NFR-SEC-S03; threat S-03 (a), the simulated part; FR-001): the token the assistant receives is the user's
// token for the assistant's audience, never the hub's own token. In simulated mode there is no on-behalf-of exchange
// (the identity mock signs the assistant token); the exchange itself, its token cache and the BFF's credential
// (S-03 (a) to (c) in sandbox) are T-OBO-01, a security lead's check (sandbox-handoff.md).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { askHub, captureOutput } from "../helpers/assistant-ask";
import { AGENT_PATH, API_VERSION, sendToMock } from "../helpers/assistant-mock-harness";
import { assistantSeedQuestions, expectedFor, U2 } from "../helpers/assistant-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const START_TIME_LIMIT = 300_000;

/** The audience a JWT names, read from its payload (no signature check: this only reads what was issued). */
const audienceOf = (token: string): unknown => JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8")).aud;

describe("S-03 (a) simulated part: the hub's token never reaches the assistant (NFR-SEC-S03)", () => {
  let system: StartedSystem;
  let hubToken: string;
  beforeAll(async () => {
    system = await startSystem({ write: () => undefined });
    hubToken = await system.tokenFor(U2);
  }, START_TIME_LIMIT);
  afterAll(async () => { await system?.stop(); });

  it("the assistant token and the hub token name different audiences", () => {
    expect(audienceOf(system.assistant.tokenFor(U2))).not.toEqual(audienceOf(hubToken));
  });

  it("the assistant refuses the hub's own token, so a question that is answered was asked with the assistant token", async () => {
    const refused = await sendToMock(system.assistant, "POST", `${AGENT_PATH}?api-version=${API_VERSION}`, {
      authorization: `Bearer ${hubToken}`, "x-srih-mock-run": system.assistant.runCredential, "content-type": "application/json",
    }, {});
    expect([401, 403]).toContain(refused.status);

    const question = assistantSeedQuestions().find((candidate) => candidate.questionKind === "known"
      && expectedFor(candidate.questionId, "T-PERM-01", U2).outcome === "answered");
    const output = captureOutput();
    let reply;
    try {
      reply = await askHub(system, { token: hubToken, body: { question: question?.question } });
    } finally {
      output.stop();
    }
    expect(reply.json().outcome).toBe("answered");
    // Neither token is written to the backend's output (T-LOG-01 checks the same for every outcome).
    expect(output.lines.join("")).not.toContain(hubToken);
    expect(output.lines.join("")).not.toContain("eyJ");
  }, 60_000);
});
