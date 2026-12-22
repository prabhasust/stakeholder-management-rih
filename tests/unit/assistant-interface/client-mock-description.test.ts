// T012 (F-029; FR-016, SIM-MCK-02, SIM-MCK-17, SIM-M365-05; T-MOCK-02): the assistant client mock describes itself. The
// expected version, the copied interface version and the list of what the mock leaves out are read from the approved
// mock specification, not from the mock, so a missing item fails here.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { describeAssistantClientMock } from "../../../mocks/assistant-client/description";

const SPECIFICATION = "specs/029-assistant-interface-for-other/mock-specification.md";
const CONTRACT = "specs/029-assistant-interface-for-other/contracts/assistant-interface.openapi.yaml";

/** The bullets under "What it leaves out", each without its closing `;` or `.` and without a list marker. */
function itemsItLeavesOut(): string[] {
  const text = readFileSync(SPECIFICATION, "utf8");
  const section = /## What it leaves out[^\n]*\n([\s\S]*?)\n## /.exec(text)?.[1] ?? "";
  return section.split("\n").filter((line) => line.startsWith("- ")).map((line) => line.slice(2).replace(/[;.]$/, "").trim());
}

const normal = (text: string) => text.toLowerCase().replace(/\s+/g, " ");

describe("the assistant client mock's description (T-MOCK-02)", () => {
  const description = describeAssistantClientMock();

  it("states its own version, which is the version the specification gives", () => {
    const version = /Version: \*\*([0-9.]+)\*\*/.exec(readFileSync(SPECIFICATION, "utf8"))?.[1];
    expect(version).toBe("1.0.0");
    expect(description.mockVersion).toContain(version);
  });

  it("states the interface version it copied, which is the contract's version", () => {
    const contractVersion = (parse(readFileSync(CONTRACT, "utf8")) as { info: { version: string } }).info.version;
    expect(contractVersion).toBe("1.0.0");
    expect(description.copiesInterfaceVersion).toBe(contractVersion);
  });

  it("lists every item of what it leaves out, and reads the specification's list (not zero items)", () => {
    const expected = itemsItLeavesOut();
    // The specification lists eight things the real Microsoft 365 Copilot does that the mock does not (the eighth, acting on
    // instructions in the reply text, was added at T035 for E09-29-01).
    expect(expected.length).toBe(8);
    const given = description.leavesOut.map(normal);
    for (const item of expected) expect(given, `missing: ${item}`).toContain(normal(item));
  });

  it("lists rules ACM-01 to ACM-06", () => {
    expect(description.rules.map((rule) => rule.ruleId)).toEqual(["ACM-01", "ACM-02", "ACM-03", "ACM-04", "ACM-05", "ACM-06"]);
  });

  it("prints the same description with --describe", () => {
    const printed = execFileSync("npx", ["tsx", "mocks/assistant-client/run.ts", "--describe"], { encoding: "utf8" });
    expect(JSON.parse(printed)).toEqual(description);
  }, 60_000);
});
