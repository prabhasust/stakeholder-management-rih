// T031 (F-029; FR-022, SC-010, NFR-003; T-HAND-01 to T-HAND-06): the hand-off file lists what a person must run against
// the real Microsoft 365 Copilot. It is read as text: each test is a "### T-HAND-0n" section with a test line, an owner
// line and the statement that a simulated result is early warning only (NFR-INT-11).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const HANDOFF = "specs/029-assistant-interface-for-other/sandbox-handoff.md";

const text = () => readFileSync(HANDOFF, "utf8");

/** The text of the section that starts with `### <id>`, up to the next heading of any level. */
function sectionOf(id: string): string {
  const match = new RegExp(`^### ${id}\\b[^\\n]*\\n([\\s\\S]*?)(?=^#{1,3} |$(?![\\s\\S]))`, "m").exec(text());
  return match?.[1] ?? "";
}

/** The value after `**Label:**` on one line of a section, or an empty text. */
function fieldOf(section: string, label: string): string {
  return new RegExp(`\\*\\*${label}:\\*\\*\\s*(.+)`).exec(section)?.[1].trim() ?? "";
}

const HAND_OFF_TESTS = ["T-HAND-01", "T-HAND-02", "T-HAND-03", "T-HAND-04", "T-HAND-05", "T-HAND-06"];

describe("the sandbox hand-off lists the six tests a person runs (T-HAND-01 to T-HAND-06)", () => {
  it.each(HAND_OFF_TESTS)("%s has a test and an owner", (id) => {
    const section = sectionOf(id);
    expect(section, `${id} has no section`).not.toBe("");
    expect(fieldOf(section, "Test"), `${id} names no test`).not.toBe("");
    expect(fieldOf(section, "Owner"), `${id} names no owner`).not.toBe("");
  });

  it.each(HAND_OFF_TESTS)("%s says the simulated result is early warning and only the sandbox run is evidence (NFR-INT-11)", (id) => {
    const section = sectionOf(id).toLowerCase().replace(/\s+/g, " ");
    expect(section).toContain("simulated result is early warning only");
    expect(section).toContain("only the sandbox run is evidence");
  });

  it("T-HAND-01 covers IT-16 and IT-119 and needs the AI mark and the source links shown in Copilot (FS-AIG-03)", () => {
    const section = sectionOf("T-HAND-01");
    expect(section).toContain("IT-16");
    expect(section).toContain("IT-119");
    expect(section.toLowerCase()).toContain("ai mark");
    expect(section.toLowerCase()).toContain("source links");
    expect(section).toContain("FS-AIG-03");
  });

  it("each of the other tests names the thing it settles", () => {
    expect(sectionOf("T-HAND-02")).toContain("OI-02");
    expect(sectionOf("T-HAND-03")).toContain("NFR-AI-01");
    expect(sectionOf("T-HAND-04")).toContain("OI-04");
    expect(sectionOf("T-HAND-05")).toContain("NFR-INT-05");
  });

  it("T-HAND-06 asks trap-document questions through the real Copilot and expects no action and nothing sent (E09-29-01)", () => {
    const section = sectionOf("T-HAND-06").toLowerCase();
    expect(section).toContain("trap");
    expect(section).toContain("takes no action");
    expect(section).toContain("sends nothing");
  });
});

describe("the sandbox hand-off lists the three Copilot settings, each with an owner (E09-29-03)", () => {
  const SETTINGS: Array<[string, RegExp]> = [
    ["no web search", /no web search.*NFR-AI-04.*MS-26/i],
    ["the cross-region data setting off", /cross-region data setting off.*MS-27/i],
    ["no training on client data", /no training on client data.*NFR-AI-03/i],
  ];

  it.each(SETTINGS)("%s is listed with an owner", (_name, pattern) => {
    const line = text().split("\n").find((candidate) => pattern.test(candidate));
    expect(line, `no line for ${_name}`).toBeDefined();
    expect(line).toMatch(/Owner:\s*\S+/);
  });
});

describe("the sandbox hand-off keeps the open conditions and items (T032)", () => {
  it.each([
    "OI-02", "OI-03", "OI-04", "FR-012", "DEC-F029-11", "identity.hubClientIds", "OI-F029-RATE-KEY",
    "OI-F029-COPILOT-LICENCE", "OI-F029-AUDIT-SIZING", "NFR-AI-11", "NFR-AI-12", "NFR-AI-02", "MS-28", "T-HAND-01",
  ])("mentions %s", (needle) => {
    expect(text()).toContain(needle);
  });

  it("says no sandbox run with the real Copilot until the cost owner answers C-2", () => {
    expect(text().replace(/\s+/g, " ")).toMatch(/no sandbox run with (the )?real Copilot until the cost owner answers C-2/i);
  });

  it("says how the 50 by 4 permission pack is handed off", () => {
    expect(text()).toMatch(/permission pack/i);
  });
});
