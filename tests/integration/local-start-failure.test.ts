// Tests local-start continuation and failure reporting for FR-004 and CHK011.
import { describe, expect, it } from "vitest";
import { startLocalPlaceholders } from "../../scripts/start-local";

describe("F-001 local-start failure", () => {
  it("FR-004 continues after an exception and reports a non-zero overall result", () => {
    const reportedResults: string[] = [];
    const write = process.stderr.write;
    process.stderr.write = ((text: string) => {
      reportedResults.push(text);
      return true;
    }) as typeof process.stderr.write;

    try {
      const overallSuccess = startLocalPlaceholders([
        { name: "first-placeholder", run: () => true },
        { name: "second-placeholder", run: () => {
          throw new Error("placeholder setup failed");
        } },
        { name: "third-placeholder", run: () => true },
      ]);

      expect(overallSuccess).toBe(false);
      expect(reportedResults).toContain(
        "local-start: placeholder=first-placeholder result=success\n",
      );
      expect(reportedResults).toContain(
        "local-start: placeholder=second-placeholder result=failure\n",
      );
      expect(reportedResults).toContain(
        "local-start: placeholder=third-placeholder result=success\n",
      );
    } finally {
      process.stderr.write = write;
    }
  });
});
