// T008 (F-019; FR-026, SIM-M365-03, SIM-M365-05, SIM-MCK-17): T-MCK-03, the assistant mock describes itself. The
// expected values are read from the approved mock specification and the vendor contract, not from the mock.
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { describeAssistantMock } from "../../mocks/assistant/description";
import { sendToMock, startAssistantMockAlone, type RunningAssistantMock } from "../helpers/assistant-mock-harness";

const MOCK_SPECIFICATION = "specs/019-assistant-connector-and-ai/mock-specification.md";
const VENDOR_CONTRACT = "specs/019-assistant-connector-and-ai/contracts/assistant-copilot-studio.openapi.yaml";

/** The items of "What it leaves out", split at the semicolons the specification uses. */
function leftOutOfSpecification(): string[] {
  const text = readFileSync(MOCK_SPECIFICATION, "utf8");
  const section = /## What it leaves out[^\n]*\n\n([^\n]+)/.exec(text)?.[1] ?? "";
  return section.replace(/\.$/, "").split(/;\s*(?:and\s+)?/).map((item) => item.trim().toLowerCase());
}

let running: RunningAssistantMock;
beforeAll(async () => { running = await startAssistantMockAlone(); });
afterAll(async () => { await running.close(); });

describe("T-MCK-03 the assistant mock's description", () => {
  it("names the mock version, the interface it copies and the contract version it serves", () => {
    const contract = parse(readFileSync(VENDOR_CONTRACT, "utf8")) as { info: { version: string; "x-copies-interface": string } };
    const description = describeAssistantMock();
    expect(description.mockVersion).toBe("1.3.0"); // F-028 adds AST-12 (CR-F028-03); F-020 adds AST-13 (CR-F020-02); F-030 adds AST-14 (CR-F030-01)
    expect(description.contractVersion).toBe(contract.info.version);
    expect(description.copies).toBe(contract.info["x-copies-interface"]);
    expect(description.simulated).toBe(true);
  });

  it("lists AST-01 to AST-14, each with what it does", () => {
    const description = describeAssistantMock();
    expect(description.rules.map((rule) => rule.ruleId)).toEqual(Array.from({ length: 14 },(_, index) => `AST-${String(index + 1).padStart(2, "0")}`));
    for (const rule of description.rules) expect(rule.summary.length, rule.ruleId).toBeGreaterThan(20);
  });

  it("holds every item the specification says it leaves out, and says it sends no change notifications", () => {
    const description = describeAssistantMock();
    const leftOut = description.leftOut.map((item) => item.toLowerCase());
    const expected = leftOutOfSpecification();
    expect(expected.length).toBeGreaterThanOrEqual(5);
    for (const item of expected) expect(leftOut.some((entry) => entry.includes(item)), item).toBe(true);
    expect(description.changeNotifications.toLowerCase()).toContain("sends no change notifications");
  });

  it("serves the same description at /_srih/description", async () => {
    const reply = await sendToMock(running, "GET", "/_srih/description", {});
    expect(reply.status).toBe(200);
    expect(JSON.parse(reply.text)).toEqual(describeAssistantMock());
  });
});
