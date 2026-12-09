// T012 (F-028 US1; FR-002, BI-002, NFR-INT-06; Story 1 scenarios 1 and 2; ADR-F028-03): the Ask pane's suggested
// questions through the started system, as the web app calls them. `GET /api/v1/assistant/suggested-questions` reads
// the setting `assistant.suggestedQuestions` as the signed-in user and gives `{questions}`.
//   T-SUGG-01 each of four users gets the seeded three in stored order; the body fits the contract (no extra property)
//   T-SUGG-02 401, 403, 429 with Retry-After, 400 for a query string, 503 when the store is down, and `200 []` plus the
//             diagnostic `suggested_questions_unreadable` for a setting that is missing, not JSON, 6 items or too long
// Synthetic data only. The diagnostic holds the key and the reason, never a question.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { parse } from "yaml";
import { ASSISTANT_TEST_USERS } from "../../data/synthetic/assistant-answer-key";
import { RecordStoreConnector, type CallContext } from "../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import { createRequestContext } from "../../connectors/shared/request-context";
import { captureOutput, callHub, profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { compileOpenApiSchema, type OpenApiDocument } from "../helpers/contract-validator";
import { assistantSeedQuestions, U4, U5 } from "../helpers/assistant-key";
import { sendRequest } from "../helpers/identity-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const START_TIME_LIMIT = 300_000;
const PATH = "/api/v1/assistant/suggested-questions";
const KEY = "assistant.suggestedQuestions";
const CONTRACT = "specs/028-ask-in-plain-english/contracts/ask-pane-bff.openapi.yaml";
const USERS = Object.values(ASSISTANT_TEST_USERS);

const document = parse(readFileSync(CONTRACT, "utf8")) as OpenApiDocument;
const validateBody = compileOpenApiSchema(document, "SuggestedQuestions");
const bodyProblems = (body: unknown): string[] => (validateBody(body) ? [] : [JSON.stringify(validateBody.errors)]);

describe("T012 the suggested-questions route (US1)", () => {
  let system: StartedSystem;
  let records: RecordStoreConnector;
  const tokens: Record<string, string> = {};
  /** The setting row as the seed made it (the records run goes back to it after each case). */
  let original: { id: string; value: string } | undefined;

  const asAdministrator = (): CallContext => ({
    identity: { kind: "signed-in", reference: U4 }, userToken: system.recordsMock.run.tokens[U4], requestContext: createRequestContext(),
  });
  async function row(): Promise<{ id: string; version: string; value: string }> {
    const listed = await records.listRecords(asAdministrator(), "setting", { where: { key: KEY }, fields: ["key", "value"], pageSize: 10 });
    if (listed.status === "failure") throw new Error("Could not read the setting row.");
    const [found] = listed.value.records;
    return { id: found.id, version: found.version, value: String(found.value) };
  }
  async function setValue(value: string): Promise<void> {
    const current = await row();
    const saved = await records.updateRecord(asAdministrator(), "setting", current.id, current.version, { value });
    if (saved.status === "failure") throw new Error(`Could not set the row: ${saved.error.category}`);
  }
  const ask = (user: string, query = "") => sendRequest(system.certificate, `${system.addresses.backend}${PATH}${query}`, {
    method: "GET", headers: { authorization: `Bearer ${tokens[user]}`, "x-request-id": randomUUID() },
  });

  beforeAll(async () => {
    system = await startSystem({ write: () => undefined });
    records = new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: system.recordsMock.baseUrl, caCertificatePem: system.recordsMock.certificatePem });
    for (const user of [...USERS, U5]) tokens[user] = await system.tokenFor(user);
    original = await row();
  }, START_TIME_LIMIT);
  afterEach(() => {
    system?.records.setFault("none");
    // The records run alone goes back to its seed (the identity keys stay, so the tokens above still work).
    system?.records.reset();
  });
  afterAll(async () => { await system?.stop(); });

  it("T-SUGG-01 us1_s1 each of the four users gets the seeded three, in stored order, and the body fits the contract", async () => {
    const stored = JSON.parse(original!.value) as string[];
    expect(stored).toHaveLength(3);
    // The seeded three are questions the hub's own pack holds (the six-week question first).
    const seeded = new Set(assistantSeedQuestions().map((question) => question.question));
    for (const question of stored) expect(seeded.has(question), question).toBe(true);
    for (const user of USERS) {
      const reply = await ask(user);
      expect(reply.status, user).toBe(200);
      expect(reply.json(), user).toEqual({ questions: stored });
      expect(bodyProblems(reply.json()), user).toEqual([]);
      expect(bodyProblems({ ...reply.json(), extra: "not in the contract" }), user).not.toEqual([]);
      expect(reply.headers["x-request-id"], user).toBeDefined();
    }
  });

  it("T-SUGG-02 a request with no token is 401, and a user with no hub role is 403", async () => {
    const unsigned = await sendRequest(system.certificate, `${system.addresses.backend}${PATH}`, { method: "GET", headers: { "x-request-id": randomUUID() } });
    expect(unsigned.status).toBe(401);
    expect(unsigned.json().type).toBe("urn:srih:problem:not_signed_in");
    const noRole = await ask(U5);
    expect(noRole.status).toBe(403);
    expect(noRole.json().type).toBe("urn:srih:problem:not_allowed");
  });

  it("T-SUGG-02 a query string is 400", async () => {
    const reply = await ask(ASSISTANT_TEST_USERS.executiveBothScopes, "?q=anything");
    expect(reply.status).toBe(400);
    expect(reply.json().type).toBe("urn:srih:problem:bad_request");
  });

  it("T-SUGG-02 the setting store down is 503 and nothing partial", async () => {
    system.records.setFault("down");
    const reply = await ask(ASSISTANT_TEST_USERS.executiveBothScopes);
    expect(reply.status).toBe(503);
    expect(reply.json().questions).toBeUndefined();
  });

  const UNREADABLE: Array<[string, () => Promise<void>, string]> = [
    ["not JSON", () => setValue("this is not json"), "not_json"],
    ["not a list of text", () => setValue(JSON.stringify({ questions: ["one"] })), "not_a_list_of_text"],
    ["an empty list", () => setValue("[]"), "wrong_count"],
    ["six items", () => setValue(JSON.stringify(["1?", "2?", "3?", "4?", "5?", "6?"])), "wrong_count"],
    ["an item of 2,001 characters", () => setValue(JSON.stringify(["q".repeat(2001)])), "too_long"],
    ["an empty item", () => setValue(JSON.stringify([""])), "not_a_list_of_text"],
    ["a missing row", async () => {
      const current = await row();
      const archived = await records.archiveRecord(asAdministrator(), "setting", current.id, current.version);
      if (archived.status === "failure") throw new Error("Could not remove the row.");
    }, "missing"],
  ];
  it.each(UNREADABLE)("T-SUGG-02 a setting that is %s gives 200 with an empty list and one payload-free diagnostic", async (_name, spoil, reason) => {
    await spoil();
    const output = captureOutput();
    let reply;
    try {
      reply = await ask(ASSISTANT_TEST_USERS.executiveBothScopes);
    } finally {
      output.stop();
    }
    expect(reply.status).toBe(200);
    expect(reply.json()).toEqual({ questions: [] });
    const lines = output.lines.join("").split("\n").filter((line) => line.includes("suggested_questions_unreadable"));
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0])).toMatchObject({ diagnostic: "suggested_questions_unreadable", key: KEY, reason });
    // No question text in the diagnostic.
    expect(lines[0]).not.toMatch(/q{20}/);
    expect(lines[0]).not.toContain("not json");
  });

  it("T-SUGG-02 a repeat of the request is not kept: a change to the setting is read at once", async () => {
    await setValue(JSON.stringify(["Which synthetic meetings are open?"]));
    expect((await ask(ASSISTANT_TEST_USERS.executiveBothScopes)).json()).toEqual({ questions: ["Which synthetic meetings are open?"] });
  });
});

describe("T-SUGG-02 the per-client limit", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(5) }); }, START_TIME_LIMIT);
  afterAll(async () => { await system?.stop(); });

  it("over the limit is 429 with Retry-After", async () => {
    const token = await system.tokenFor(ASSISTANT_TEST_USERS.executiveBothScopes);
    let last;
    for (let call = 0; call < 12; call += 1) last = await callHub(system, "GET", PATH, token);
    expect(last?.status).toBe(429);
    expect(Number(last?.headers["retry-after"])).toBeGreaterThanOrEqual(1);
    expect(last?.json().type).toBe("urn:srih:problem:throttled");
  });
});
