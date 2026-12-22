// Answer-key isolation and audit completeness for FR-009 and FR-023 (F-003), and for F-048 NFR-AI-11 and NFR-AI-12:
// every item and every static content file written by the build-time agent is audited and stays pending review.
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** Every object key at every depth of a parsed JSON value. */
function collectObjectKeys(value: unknown, keys = new Set<string>()): Set<string> {
  if (Array.isArray(value)) {
    for (const entry of value) collectObjectKeys(entry, keys);
  } else if (value && typeof value === "object") {
    for (const [key, entry] of Object.entries(value)) {
      keys.add(key);
      collectObjectKeys(entry, keys);
    }
  }
  return keys;
}

describe("FR-023 answer-key audit completeness", () => {
  it("keeps audit and question sets outside runtime payloads", () => {
    const audit = JSON.parse(readFileSync("data/synthetic/answer-key/writing-audit.json", "utf8")) as Array<Record<string, unknown>>;
    const questionSet = JSON.parse(readFileSync("data/synthetic/answer-key/question-set.json", "utf8")) as Array<Record<string, unknown>>;
    const assistantSeed = JSON.parse(readFileSync("data/synthetic/seeds/sys-009.json", "utf8")) as Record<string, unknown>;

    expect(audit.length).toBeGreaterThan(0);
    expect(questionSet.length).toBeGreaterThanOrEqual(60);
    expect(Array.isArray(assistantSeed.questionSet)).toBe(true);
    expect((assistantSeed.questionSet as unknown[]).length).toBeGreaterThanOrEqual(60);
    expect(existsSync("data/synthetic/generated/pack.json")).toBe(true);
  });

  it("FR-023 keeps answer-key and source-reference fields out of the runtime payload", () => {
    const prohibitedFields = [
      "answerKey",
      "writingAuditTrail",
      "agreedAnswer",
      "sourceReferences",
      "extractedPeople",
      "extractedOrganisations",
      "roles",
      "interactionType",
      "topics",
      "decisions",
      "commitments",
      "issues",
      "risks",
      "seededBackends",
      "expectedConnectorResults",
      // F-041: the SaaS results.
      "saasTests",
      "seededInto",
      "writingRunId",
      "promptText",
      "modelSetting",
      "sourceFactIds",
      "safetyDecisionIds",
      "generatedOutput",
      "handEdit",
      "actorId",
      "approvedBy",
      "approvedAt",
    ];
    // File names are not field names, so they are still looked for as text.
    const prohibitedFileNames = ["writing-audit.json", "answer-key.json", "question-set.json"];
    const runtimeFiles = ["data/synthetic/generated/pack.json"];
    const seedFiles = readdirSync("data/synthetic/seeds")
      .filter((name) => name.endsWith(".json") && name !== "sys-009.json")
      .map((name) => `data/synthetic/seeds/${name}`);

    // F-048 exemptions, each fixed by an approved contract: the pack contract names `interactionType` in each
    // interaction (local-pack.schema.json), and SYS-018 holds the write attempts in a question set (IT-119).
    const allowedFieldsIn = (path: string): string[] => {
      if (path.endsWith("pack.json")) return ["interactionType"];
      if (path.endsWith("sys-018.json")) return ["agreedAnswer", "sourceReferences"];
      // F-027: `interactionType` is a column of the report's Interactions table, as the dataset names it (reports-seed.schema.json).
      if (path.endsWith("sys-008.json")) return ["interactionType"];
      // F-042: `interactionType` and `decisions` are fields of the warehouse's interaction row (data-warehouse.openapi.yaml, data-model 3.2).
      if (path.endsWith("sys-016.json")) return ["interactionType", "decisions"];
      // F-042: the opinion plant of the reporting seed is an interaction in its hub form (`hubRecord`, data-model section 8).
      if (path.endsWith("sys-026.json")) return ["interactionType"];
      return [];
    };
    for (const runtimeFile of [...runtimeFiles, ...seedFiles]) {
      const runtimePayload = readFileSync(runtimeFile, "utf8");
      // Keys only: a table name such as srih_roles, or the word "risks" in free text, is not an answer-key field (F-005 stop note, option 1).
      const keys = collectObjectKeys(JSON.parse(runtimePayload));
      for (const field of prohibitedFields.filter((name) => !allowedFieldsIn(runtimeFile).includes(name))) {
        expect(keys.has(field), `${field} must not be a key in ${runtimeFile}`).toBe(false);
      }
      for (const fileName of prohibitedFileNames) {
        expect(runtimePayload, `${fileName} must be absent from ${runtimeFile}`).not.toContain(fileName);
      }
    }
  });

  it("FR-023 still fails when an answer-key field name is a key in runtime data", () => {
    expect(collectObjectKeys({ records: [{ nested: { roles: ["owner"] } }] }).has("roles")).toBe(true);
    expect(collectObjectKeys({ records: [{ "@srih.entitySet": "srih_roles", srih_summary: "roles and risks" }] }).has("roles")).toBe(false);
  });

  // F-004, T110 (FR-031, SYN-KEY-04): the identity answer key is test-only, like the F-003 one.
  it("keeps the identity answer key out of every runtime payload and every shipped source", () => {
    expect(existsSync("data/synthetic/answer-key/identity-answer-key.json")).toBe(true);
    const payloads = ["data/synthetic/generated/pack.json", ...readdirSync("data/synthetic/seeds").filter((name) => name.endsWith(".json")).map((name) => `data/synthetic/seeds/${name}`)];
    for (const path of payloads) {
      const text = readFileSync(path, "utf8");
      for (const marker of ["expectedOutcome", "connectorTests", "identity-answer-key"]) expect(text, `${marker} must be absent from ${path}`).not.toContain(marker);
    }
    const sources = (folder: string): string[] => readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
      const path = `${folder}/${entry.name}`;
      if (entry.isDirectory()) return entry.name === "node_modules" ? [] : sources(path);
      return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
    });
    // F-041 (T014, T-KEY-02): any answer key, the main `answer-key.json` included, and the shared packages too.
    for (const folder of ["apps", "services", "connectors", "mocks", "packages"]) {
      for (const path of sources(folder)) expect(readFileSync(path, "utf8"), `${path} names an answer key`).not.toMatch(/answer-key/);
    }
  });

  // F-042 T009 (T-KEY-03, FR-029, SYN-KEY-04): a regression guard. The scan covers `services/`, `connectors/` and `mocks/` and names both
  // answer-key files; its mutation is a planted source file that reads the key, which the scan must report.
  it("T-KEY-03 no source under services/, connectors/ or mocks/ reads the answer key or the export expectations", () => {
    const readsAnswerKey = (text: string) => /answer-key|export-expectations/.test(text);
    const sourcesOf = (folder: string): string[] => readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
      const path = `${folder}/${entry.name}`;
      if (entry.isDirectory()) return entry.name === "node_modules" ? [] : sourcesOf(path);
      return /\.(ts|tsx|js|mjs|cjs|json)$/.test(entry.name) ? [path] : [];
    });
    // The mutation: this is the line a connector would have to contain.
    expect(readsAnswerKey(`import key from "../../data/synthetic/answer-key/answer-key.json";`)).toBe(true);
    expect(readsAnswerKey(`readFileSync("data/synthetic/answer-key/export-expectations.json")`)).toBe(true);
    let scanned = 0;
    for (const folder of ["services", "connectors", "mocks"]) {
      for (const path of sourcesOf(folder)) {
        scanned += 1;
        expect(readsAnswerKey(readFileSync(path, "utf8")), `${path} reads the answer key`).toBe(false);
      }
    }
    expect(scanned).toBeGreaterThan(0);
  });

  // F-029 T008 (T-PACK-05, FR-020, SYN-KEY-04): the import graph. No module of the hub, a connector, a mock or a shared package
  // imports the assistant answer key, the CON-18 expectation modules or the class cases. The mutation is a planted import.
  it("T-PACK-05 no hub or mock module imports the assistant answer key, the CON-18 modules or the class cases", () => {
    const importsKey = (text: string) => {
      const specifiers = [...text.matchAll(/(?:from|import|require)\s*\(?\s*["']([^"']+)["']/g)].map((match) => match[1]);
      return specifiers.some((specifier) => /assistant-answer-key|con18-question-set|con18-reply-class|con18-class-cases/.test(specifier));
    };
    // The mutation: these are the lines a hub or mock module would have to contain.
    expect(importsKey(`import { buildAssistantAnswerKey } from "../../data/synthetic/assistant-answer-key";`)).toBe(true);
    expect(importsKey(`const cases = await import("../../data/synthetic/con18-reply-class");`)).toBe(true);
    expect(importsKey(`import { loadMockSeed } from "../shared/seed-loader";`)).toBe(false);
    const sourcesOf = (folder: string): string[] => readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
      const path = `${folder}/${entry.name}`;
      if (entry.isDirectory()) return entry.name === "node_modules" ? [] : sourcesOf(path);
      return /\.(ts|tsx|js|mjs|cjs)$/.test(entry.name) ? [path] : [];
    });
    let scanned = 0;
    for (const folder of ["apps", "services", "connectors", "mocks", "packages"]) {
      for (const path of sourcesOf(folder)) {
        scanned += 1;
        const text = readFileSync(path, "utf8");
        expect(importsKey(text), `${path} imports the answer key or a CON-18 expectation module`).toBe(false);
        expect(text, `${path} names the class cases`).not.toContain("con18-class-cases");
      }
    }
    expect(scanned).toBeGreaterThan(0);
  });

  it("FR-023 requires every writing audit record to complete source and approval trace", () => {
    const audit = JSON.parse(readFileSync("data/synthetic/answer-key/writing-audit.json", "utf8")) as Array<Record<string, unknown>>;
    const pack = JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as { items: Array<{ itemId: string }> };
    const requiredFields = [
      "writingRunId",
      "promptText",
      "modelSetting",
      "sourceFactIds",
      "safetyDecisionIds",
      "generatedOutput",
      "handEdit",
      "itemId",
      "reviewStatus",
    ];

    // F-048 also audits each static content file it wrote (NFR-AI-11), so the audit holds more records than items.
    const auditedIds = new Set(audit.map((record) => record.itemId));
    for (const item of pack.items) expect(auditedIds.has(item.itemId), item.itemId).toBe(true);
    expect(audit.length).toBeGreaterThanOrEqual(pack.items.length);
    for (const record of audit) {
      for (const field of requiredFields) {
        expect(record[field]).not.toBeNull();
        expect(record[field]).not.toBeUndefined();
      }
      expect(record.reviewStatus).toBe("pending");
      expect(record.actorId).toBeNull();
      expect(record.approvedBy).toBeNull();
      expect(record.approvedAt).toBeNull();
    }
  });
});
