// Assistant question-set tests for FR-009 and NFR-AI-07.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("NFR-AI-07 assistant question set", () => {
  it("contains at least 60 source-backed questions", () => {
    const questionSet = JSON.parse(readFileSync("data/synthetic/answer-key/question-set.json", "utf8")) as Array<Record<string, unknown>>;
    expect(questionSet.length).toBeGreaterThanOrEqual(60);
    expect(questionSet.every((question) => Array.isArray(question.sourceReferences))).toBe(true);
  });
});
