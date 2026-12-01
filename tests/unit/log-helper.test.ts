// T083: every domain log call goes through a helper that takes identifiers and categories only
// (FR-004, FR-007, BE-20, T-05).
import { describe, expect, it } from "vitest";
import { createSafeLogger } from "../../services/background/src/domain/safe-log";

function capture() {
  const lines: string[] = [];
  return { lines, logger: createSafeLogger((line) => lines.push(line)) };
}

describe("safe log helper", () => {
  it("writes one line for identifiers, categories, numbers and booleans", () => {
    const { lines, logger } = capture();
    logger.info("run.ended", {
      runId: "6f1c1b9e-0c1d-4a53-9a51-3f4f8d8f2a10",
      jobId: "synthetic-test-job",
      outcome: "partial",
      itemsHandled: 5,
      late: false,
    });
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0])).toMatchObject({ event: "run.ended", jobId: "synthetic-test-job", itemsHandled: 5, late: false });
  });

  it("refuses a free-text value", () => {
    const { lines, logger } = capture();
    expect(() => logger.info("run.ended", { jobId: "the reminder says hello to the minister" })).toThrow(/log/i);
    expect(lines).toHaveLength(0);
  });

  it("refuses a token", () => {
    const { logger } = capture();
    expect(() => logger.info("call.refused", { jobId: "MOCK-TOKEN-4f1c1b9e" })).toThrow(/log/i);
    expect(() => logger.info("call.refused", { jobId: "Bearer abc" })).toThrow(/log/i);
  });

  it("refuses a recipient", () => {
    const { logger } = capture();
    expect(() => logger.info("item.notified", { itemRef: "synthetic-test-job:a@example.test" })).toThrow(/log/i);
  });

  it("refuses a field it does not know by name, and a value that is an object", () => {
    const { logger } = capture();
    expect(() => logger.info("run.ended", { body: "ok" })).toThrow(/log/i);
    expect(() => logger.info("run.ended", { jobId: { nested: "x" } as never })).toThrow(/log/i);
  });
});
