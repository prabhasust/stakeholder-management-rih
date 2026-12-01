// T017: answer-key entries for the six flows items (FR-019, SYN-KEY-04, SYN-KEY-06, TS-38).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { AnswerKeyRecord } from "../../data/synthetic/types";

const answerKey = JSON.parse(readFileSync("data/synthetic/answer-key/answer-key.json", "utf8")) as AnswerKeyRecord[];
const flowEntries = answerKey.filter((entry) => entry.itemId.startsWith("FLOW-RUN-"));

describe("answer key for flows items", () => {
  it("has one entry for each of the six flows items, seeded for SYS-007", () => {
    expect(flowEntries.map((entry) => entry.itemId).sort()).toEqual([
      "FLOW-RUN-001", "FLOW-RUN-002", "FLOW-RUN-003", "FLOW-RUN-004", "FLOW-RUN-005", "FLOW-RUN-006",
    ]);
    for (const entry of flowEntries) expect(entry.seededBackends).toEqual(["SYS-007"]);
  });

  it("names IT-110 and the five fault tests as expected results", () => {
    expect(flowEntries).toHaveLength(6);
    for (const entry of flowEntries) {
      const results = entry.expectedConnectorResults.join(" | ");
      expect(results).toContain("IT-110");
      for (const fault of ["down", "slow", "throttled", "bad_data", "duplicate"]) {
        expect(results, `${entry.itemId} must name the ${fault} fault`).toContain(fault);
      }
    }
  });

  it("is not read by any file under services/ or connectors/", () => {
    const { readdirSync, statSync } = require("node:fs") as typeof import("node:fs");
    const sources: string[] = [];
    const walk = (directory: string): void => {
      for (const name of readdirSync(directory)) {
        if (name === "node_modules") continue;
        const path = `${directory}/${name}`;
        if (statSync(path).isDirectory()) walk(path);
        else if (path.endsWith(".ts")) sources.push(path);
      }
    };
    walk("services");
    walk("connectors");
    for (const path of sources) {
      const text = readFileSync(path, "utf8");
      expect(text, `${path} must not read the answer key`).not.toMatch(/answer-key|answerKey|question-set|writing-audit/);
    }
  });
});
