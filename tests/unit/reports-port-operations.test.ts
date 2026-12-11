// F-027 T005 (d), T-OPS-01: CON-10 has the five operations of contracts/reports-port.md and no other (FR-029, FR-035,
// SIM-CON-04). None of them writes to the reporting service.
import { describe, expect, it } from "vitest";
import { REPORTS_OPERATIONS, reportsCapabilities } from "../../connectors/reports/port";

describe("T-OPS-01 the operations of the port", () => {
  it("fr_029 capabilities lists exactly the five operations", () => {
    expect(reportsCapabilities()).toMatchObject({
      status: "success", operation: "capabilities",
      value: ["getReportDetails", "getViewerRows", "getRefreshStatus", "health", "capabilities"],
    });
  });

  it("fr_029 the list is the constant the connector uses, so the two cannot differ", () => {
    expect([...REPORTS_OPERATIONS]).toEqual(["getReportDetails", "getViewerRows", "getRefreshStatus", "health", "capabilities"]);
  });

  it("fr_029 no operation name creates, changes, deletes or sends", () => {
    const writing = /^(create|update|delete|put|post|patch|send|publish|refresh(?!Status))/i;
    expect(REPORTS_OPERATIONS.filter((name) => writing.test(name))).toEqual([]);
  });
});
