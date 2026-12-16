// F-031 T111 (TS-45; FR-010, FR-021, NFR-UX-10): fault coverage. The 9 operations of the contract each have a fault run: a call of the fault clause
// (`expectReadFaults` or `expectWriteFaults`) in a test of tests/system whose label starts with the operation id. The check fails when an operation has
// none, or when it counted no operation (a check that read none proves nothing). The fault runs themselves are in the tests T034, T035, T044, T051,
// T074 and T085 and in data-quality-read-faults.test.ts; the job faults (T096) are BLOCKED by DEC-F031-01 and are not counted, so the count stays 9.
// The same contract file runs in sandbox mode by a person (T125).
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { declaredOperations } from "../support/data-quality-doors";

const FOLDER = "tests/system";
const FAULT_CALL = /\b(expectReadFaults|expectWriteFaults)\(/;

/** The labels of every fault-clause call under tests/system: the first quoted text after `system,` on the call. */
function faultLabels(): string[] {
  return readdirSync(FOLDER).filter((name) => name.endsWith(".test.ts") && name !== "data-quality-faults.test.ts").flatMap((name) => {
    const text = readFileSync(`${FOLDER}/${name}`, "utf8");
    if (!FAULT_CALL.test(text)) return [];
    return [...text.matchAll(/\b(?:expectReadFaults|expectWriteFaults)\([\s\S]*?\bsystem,\s*"([^"]+)"/g)].map((match) => match[1]);
  });
}

describe("TS-45 every operation of the contract has a fault run", () => {
  it("nfr_ux_10 the check counted the 9 operations and read some labels", () => {
    expect(declaredOperations()).toHaveLength(9);
    expect(faultLabels().length).toBeGreaterThan(0);
  });

  it("nfr_ux_10 each operation id starts the label of a fault run", () => {
    const labels = faultLabels();
    const missing = declaredOperations().map((operation) => operation.name).filter((name) => !labels.some((label) => label === name || label.startsWith(`${name} `)));
    expect(missing).toEqual([]);
  });
});
