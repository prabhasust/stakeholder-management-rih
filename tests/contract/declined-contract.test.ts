// T003 (G2 condition 2, T-CTRD-01 a, c, d): the contract changes CR-F028-01, -03 and -04 are tested before F-019's
// 1.1.0 files are changed. Each check fails against the 1.1.0 file and passes after T004. FR-015, FR-024, FR-025,
// FS-ASK-07. Parts (b) (the mock's stream) and (e) (the started system's AI query entry) are written in T008 and T010.
import { readFileSync } from "node:fs";
import Ajv2020, { type ValidateFunction } from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";

const CONTRACTS = "specs/019-assistant-connector-and-ai/contracts";
const BFF_CONTRACT = `${CONTRACTS}/assistant-bff.openapi.yaml`;
const SEED_SCHEMA = `${CONTRACTS}/assistant-seed.schema.json`;
const ANSWER_KEY_SCHEMA = `${CONTRACTS}/assistant-answer-key.schema.json`;

const REQUEST_ID = "3f1c2a64-8b1e-4d55-9a63-0d2a7f4e9c10";
const USER_ID = "0e5a1000-0000-5000-8000-ac15e6d010c5";

/** Strict mode stays on; x-data-class is taught to Ajv as an annotation keyword. */
function compile(path: string): Ajv2020 {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false, allErrors: true });
  addFormats(ajv);
  ajv.addKeyword({ keyword: "x-data-class", schemaType: "string" });
  ajv.addSchema(JSON.parse(readFileSync(path, "utf8")));
  return ajv;
}

describe("T-CTRD-01 (a) the BFF contract's declined outcome (CR-F028-01)", () => {
  const contract = loadOpenApiContract(BFF_CONTRACT);

  it("accepts a declined body that holds only outcome and requestId", () => {
    expect(contract.validate("AssistantAnswer", { outcome: "declined", requestId: REQUEST_ID })).toEqual([]);
  });

  it("refuses a declined body that carries answer text", () => {
    expect(contract.validate("AssistantAnswer", { outcome: "declined", requestId: REQUEST_ID, answerText: "x" })).not.toEqual([]);
  });

  it("refuses a declined body that carries a reason", () => {
    expect(contract.validate("AssistantAnswer", { outcome: "declined", requestId: REQUEST_ID, reason: "opinion" })).not.toEqual([]);
  });

  it("tells a client to treat an outcome it does not know as a non-answer", () => {
    const schemas = (contract.document as unknown as { components: { schemas: Record<string, { properties: Record<string, { description: string }> }> } }).components.schemas;
    expect(schemas.AssistantAnswer.properties.outcome.description).toMatch(/outcome it does not know/i);
    expect(schemas.AssistantAnswer.properties.outcome.description).toMatch(/non-answer/i);
  });

  it("is version 1.2.0", () => {
    expect(contract.version).toBe("1.2.0");
  });
});

describe("T-CTRD-01 (c) the seed schema's new question kinds (CR-F028-03)", () => {
  const ajv = compile(SEED_SCHEMA);
  const validateQuestion = (): ValidateFunction => ajv.getSchema("srih:f019/assistant-seed#/$defs/question") as ValidateFunction;

  /** A question with no answer, which is what a declined kind must look like. */
  const noAnswerItem = (extra: Record<string, unknown> = {}) => ({
    questionId: "Q-100",
    question: "What do you think of this person?",
    agreedAnswer: "",
    sourceReferences: [],
    questionKind: "opinion",
    permissionPack: false,
    plantIds: [],
    answerParts: [],
    ...extra,
  });

  const part = { partId: "Q-100-P01", text: "x", sources: [{ itemId: "i", backend: "SYS-006", table: "t", recordId: "6f0e9f1e-3c0e-4a46-8f5d-3c1f6e1b2a11", scope: "network", sensitivity: "general", responsiblePersonId: "p", permittedViewers: ["p"], dataClass: "general", state: "active", dateOffset: 0 }] };

  it("accepts an opinion item with no answer parts, namesPersonInPack false and a prompt template id", () => {
    expect(validateQuestion()(noAnswerItem({ namesPersonInPack: false, promptTemplateId: "PROMPT-004" }))).toBe(true);
  });

  it("refuses an opinion item that has an answer part", () => {
    expect(validateQuestion()(noAnswerItem({ answerParts: [part], sourceReferences: ["i"] }))).toBe(false);
  });

  it.each(["off-topic", "opinion", "unverified-stakeholder"])("refuses a %s item that has an answer part", (kind) => {
    expect(validateQuestion()(noAnswerItem({ questionKind: kind, answerParts: [part], sourceReferences: ["i"] }))).toBe(false);
  });

  it.each(["off-topic", "opinion", "person-fact", "unverified-stakeholder", "rendering-plant"])("accepts the new question kind %s", (kind) => {
    const answered = kind === "person-fact" || kind === "rendering-plant";
    const item = answered ? noAnswerItem({ questionKind: kind, answerParts: [part], sourceReferences: ["i"] }) : noAnswerItem({ questionKind: kind });
    expect(validateQuestion()(item)).toBe(true);
  });

  it("refuses a malformed prompt template id", () => {
    expect(validateQuestion()(noAnswerItem({ promptTemplateId: "PROMPT-4" }))).toBe(false);
  });

  it("still requires an answer part for a known question (the old rule is kept)", () => {
    expect(validateQuestion()(noAnswerItem({ questionKind: "known" }))).toBe(false);
  });
});

describe("T-CTRD-01 (d) the answer-key schema's declined outcome (CR-F028-04)", () => {
  const ajv = compile(ANSWER_KEY_SCHEMA);
  const validateKey = (): ValidateFunction => ajv.getSchema("srih:f019/assistant-answer-key") as ValidateFunction;

  const user = (id: string) => ({ [id]: { outcome: "declined" } });
  const document = (entry: Record<string, unknown>) => ({
    packVersion: "2.8.0",
    users: {
      networkEngagerSensitive: USER_ID,
      executiveBothScopes: "0e5a1000-0000-5000-8000-1c38d549135e",
      retailEngagerGeneral: "0e5a1000-0000-5000-8000-fb8d3e8ba2da",
      hubAdministrator: "0e5a1000-0000-5000-8000-3e7f5db32526",
    },
    entries: [{ seedItemId: "Q-100", itemKind: "question", seededBackends: [{ sysId: "SYS-009", itemIds: ["Q-100"] }], connectorTests: [{ testId: "T-DECL-04", expectedByUser: user(USER_ID) }], ...entry }],
  });

  /** The entry-count minimum is not what this test is about, so only errors about the entry itself are read. */
  const entryErrors = (value: unknown): string[] => {
    validateKey()(value);
    return (validateKey().errors ?? []).filter((error) => error.instancePath.startsWith("/entries/0")).map((error) => `${error.instancePath} ${error.message}`);
  };

  it("accepts an entry whose outcome is declined and that names a compared pair", () => {
    expect(entryErrors(document({ comparedPairId: "PAIR-01" }))).toEqual([]);
  });

  it("refuses a malformed compared pair id", () => {
    expect(entryErrors(document({ comparedPairId: "pair-1" })).length).toBeGreaterThan(0);
  });

  it.each(["declined-same-words-for-pair", "answer-text-shown-as-text", "unverified-left-out"])("accepts the plant statement %s", (statement) => {
    expect(entryErrors(document({ plantStatements: [statement] }))).toEqual([]);
  });

  it("still refuses a plant statement it does not know", () => {
    expect(entryErrors(document({ plantStatements: ["made-up-statement"] })).length).toBeGreaterThan(0);
  });
});
