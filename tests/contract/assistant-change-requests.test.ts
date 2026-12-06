// T003: the three additive change requests F-019 makes to merged features' artefacts (architecture/change-requests.md).
// CR-F019-02 (FR-007, T-LOG-01): the access log takes an `ai-query` entry with `aiOutcome` in its detail.
// CR-F019-04 (FR-009, FR-019, T-FLT-01, T-CTL-06): the BFF can say "timed out", "bad data" and "Auto is not available".
// CR-F019-01 (FR-028, SYN-SEED-02): F-003's mock-seed schema takes the assistant question fields, optional.
// Nothing existing changes: old entries, old problem kinds and old question items still pass.
import { readFileSync } from "node:fs";
import type { ServerResponse } from "node:http";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { sendProblem, type ProblemKind } from "../../services/bff/src/api/problem";
import { compileOpenApiSchema, loadOpenApi } from "../helpers/contract-validator";

type Json = Record<string, unknown>;

const REQUEST_ID = "00000000-0000-4000-8000-0000000000ab";

function compiledJsonSchema(path: string) {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  return ajv.compile(JSON.parse(readFileSync(path, "utf8")) as Json);
}

describe("CR-F019-02 the access log takes one ai-query entry per question", () => {
  const validateEntry = compiledJsonSchema("packages/canonical-model/schemas/access-log-entry.schema.json");
  const entry = {
    id: "6f1c2b9e-4d2a-4c1e-9f7a-1b2c3d4e5f60",
    actingUser: "0e5a1000-0000-5000-8000-ac15e6d010c5",
    requestId: "2b4c6d8e-0000-4000-8000-000000000001",
    action: "ai-query",
    outcome: "refused",
    recordTable: "assistant_question",
    recordIds: "interaction:6f1c2b9e-4d2a-4c1e-9f7a-1b2c3d4e5f61",
    recordCount: 1,
    detail: "aiOutcome=denied",
  };

  it("validates an ai-query entry whose detail holds aiOutcome", () => {
    expect(validateEntry(entry), JSON.stringify(validateEntry.errors)).toBe(true);
  });

  it("still validates aiOutcome alongside the existing detail keys", () => {
    expect(validateEntry({ ...entry, detail: "door=assistant;requestId=r-1;aiOutcome=withheld_unapproved_source" })).toBe(true);
  });

  it("still refuses an action that is not on the list", () => {
    expect(validateEntry({ ...entry, action: "ai-answer" })).toBe(false);
  });

  it("still refuses a detail key that is not on the list", () => {
    expect(validateEntry({ ...entry, detail: "question=hello" })).toBe(false);
  });

  it("keeps every existing action", () => {
    for (const action of ["read", "export", "create", "edit", "archive", "approve", "scope-change", "settings-change", "log-read", "job-action", "repair"]) {
      expect(validateEntry({ ...entry, action, detail: "door=backend-for-frontend" }), action).toBe(true);
    }
  });
});

interface CapturedReply {
  status: number;
  body: Json;
}

function replyFor(kind: ProblemKind): CapturedReply {
  let text = "";
  const response = { statusCode: 0, setHeader() {}, end(chunk: string) { text = chunk; } };
  sendProblem(response as unknown as ServerResponse, kind, REQUEST_ID);
  return { status: response.statusCode, body: JSON.parse(text) as Json };
}

describe("CR-F019-04 three new problem kinds", () => {
  const validateProblem = compileOpenApiSchema(loadOpenApi("access-bff.openapi.yaml", "specs/006-access-model/contracts"), "Problem");
  const expected: Array<[ProblemKind, number]> = [["timeout", 504], ["bad_data", 502], ["auto_not_available", 422]];

  for (const [kind, status] of expected) {
    it(`${kind} is sent as ${status} with its own type, valid against F-006's Problem schema`, () => {
      const reply = replyFor(kind);
      expect(reply.status).toBe(status);
      expect(reply.body.type).toBe(`urn:srih:problem:${kind}`);
      expect(validateProblem(reply.body), JSON.stringify(validateProblem.errors)).toBe(true);
    });
  }

  it("auto_not_available says plainly that Auto is not available in this build", () => {
    expect(replyFor("auto_not_available").body.detail).toBe("Auto is not available in this build.");
  });

  it("keeps the status of every existing kind", () => {
    const existing: Array<[ProblemKind, number]> = [
      ["not_signed_in", 401], ["not_allowed", 403], ["bad_request", 400], ["throttled", 429], ["identity_unavailable", 503],
      ["not_found", 404], ["unavailable", 503], ["log_unavailable", 503], ["conflict", 409], ["incomplete_settings", 422],
      ["outcome_unknown", 503], ["token_predates_change", 401],
    ];
    for (const [kind, status] of existing) expect(replyFor(kind).status, kind).toBe(status);
  });
});

describe("CR-F019-01 F-003's mock-seed schema takes the assistant question fields", () => {
  const validateSeed = compiledJsonSchema("specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json");
  const seedWith = (question: Json) => ({
    seedName: "sys-009", packId: "srih-local-pack", packVersion: "2.6.0", targetSysId: "SYS-009", targetConId: "CON-11",
    marker: "SIMULATED DATA", records: [], questionSet: [question],
  });
  const oldQuestion = { questionId: "Q-001", question: "Who did we meet?", agreedAnswer: "A meeting.", sourceReferences: ["INT-001"] };
  const assistantQuestion = {
    ...oldQuestion,
    questionKind: "known",
    permissionPack: true,
    plantIds: ["CANARY-012"],
    answerParts: [{
      partId: "Q-001-P01",
      text: "A meeting.",
      sources: [{
        itemId: "INT-001", backend: "SYS-006", table: "interaction", recordId: "6f1c2b9e-4d2a-4c1e-9f7a-1b2c3d4e5f60",
        scope: "network", sensitivity: "general", responsiblePersonId: "SEED-USER-001", permittedViewers: ["SEED-USER-001"],
        dataClass: "general", state: "active", dateOffset: -3,
      }],
    }],
  };

  it("accepts a question item holding questionKind, permissionPack, plantIds and answerParts", () => {
    expect(validateSeed(seedWith(assistantQuestion)), JSON.stringify(validateSeed.errors)).toBe(true);
  });

  it("still accepts an item with only the four existing fields", () => {
    expect(validateSeed(seedWith(oldQuestion))).toBe(true);
  });

  it("refuses an undeclared property on a question item", () => {
    expect(validateSeed(seedWith({ ...assistantQuestion, hiddenNotes: "x" }))).toBe(false);
  });

  it("refuses a question kind outside the list and a source data class SYS-009 may not receive", () => {
    expect(validateSeed(seedWith({ ...assistantQuestion, questionKind: "chat" }))).toBe(false);
    const opinionSource = structuredClone(assistantQuestion);
    opinionSource.answerParts[0].sources[0].dataClass = "opinion";
    expect(validateSeed(seedWith(opinionSource))).toBe(false);
  });
});
