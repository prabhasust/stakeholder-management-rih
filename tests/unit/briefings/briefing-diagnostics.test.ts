// F-030 T023 (NFR-SEC-L01, FR-020, FR-035; plan "Support and monitoring"): the payload-free diagnostics hold a fixed name, the
// request id and counts by a fixed reason, and nothing else. Written before the diagnostic file exists.
import { describe, expect, it } from "vitest";
import { briefingDiagnosticLine, writeBriefingDiagnostic } from "../../../services/bff/src/briefings/briefing-diagnostics";

describe("the briefing diagnostics are payload-free", () => {
  it("is one JSON line with the name, the request id and the counts", () => {
    const line = briefingDiagnosticLine("pdf_characters_replaced", "req-0001", { replaced: 3 });
    expect(JSON.parse(line)).toEqual({ diagnostic: "pdf_characters_replaced", requestId: "req-0001", counts: { replaced: 3 } });
    expect(line).not.toContain("\n");
  });

  it("writes a request id that is not a plain identifier as 'invalid', so no free text gets in", () => {
    const line = briefingDiagnosticLine("briefing_lines_dropped", "SIMULATED DATA a person's name", { "withheld-unapproved-source": 1 });
    expect(JSON.parse(line).requestId).toBe("invalid");
    expect(line).not.toContain("person");
  });

  it.each([
    ["a name outside the two", () => briefingDiagnosticLine("other" as never, "r", {})],
    ["a reason that is free text", () => briefingDiagnosticLine("pdf_characters_replaced", "r", { "SIMULATED DATA a title": 1 })],
    ["a count that is not a whole number", () => briefingDiagnosticLine("pdf_characters_replaced", "r", { replaced: 1.5 })],
    ["a negative count", () => briefingDiagnosticLine("pdf_characters_replaced", "r", { replaced: -1 })],
  ])("refuses %s", (_name, make) => {
    expect(make).toThrow();
  });

  it("hands the line to the writer it is given", () => {
    const written: string[] = [];
    writeBriefingDiagnostic("pdf_characters_replaced", "req-0002", { replaced: 2 }, (line) => written.push(line));
    expect(written).toHaveLength(1);
    expect(JSON.parse(written[0]).counts).toEqual({ replaced: 2 });
  });
});
