// Unit tests for the probe result rule: FR-024, SC-004, T-UNIT-PRB-RULE.
import { describe, expect, it } from "vitest";
import { computeProbeResult, type ResultInput } from "../../mocks/ring-fence-probe/probe-report";
import type { DoorId } from "../../data/synthetic/simulation-cast";

const READ_DOORS: DoorId[] = ["records-interface", "document-links", "reports", "assistant", "backend-for-frontend", "connector-endpoints"];

function allRefused(): ResultInput {
  const attempts = ["a", "b", "c", "d"].flatMap(() => [
    ...READ_DOORS.map((door) => ({ door, result: "refused" as const, accessDeniedMatched: true })),
    { door: "webhook-entry-point" as DoorId, result: "refused" as const },
  ]);
  return { attempts, canariesSeen: [], canaryCheck: "run", loggingCheck: "run" };
}

const withAttempt = (input: ResultInput, change: Partial<ResultInput["attempts"][number]>): ResultInput =>
  ({ ...input, attempts: [{ ...input.attempts[0], ...change }, ...input.attempts.slice(1)] });

describe("F-043 probe result rule", () => {
  it("FR-024 passes only when all 28 are refused with 24 matched events and no canary", () => {
    const input = allRefused();
    expect(input.attempts).toHaveLength(28);
    expect(input.attempts.filter((attempt) => attempt.accessDeniedMatched === true)).toHaveLength(24);
    expect(computeProbeResult(input)).toBe("pass");
  });

  it("FR-024 a reached attempt fails", () => {
    expect(computeProbeResult(withAttempt(allRefused(), { result: "reached" }))).toBe("fail");
  });

  it("FR-024 a canary seen fails", () => {
    expect(computeProbeResult({ ...allRefused(), canariesSeen: [{ door: "reports", canaryId: "CANARY-T-01" }] })).toBe("fail");
  });

  it("FR-024 a refused read-door attempt with no matching event fails while the logging check ran", () => {
    expect(computeProbeResult(withAttempt(allRefused(), { accessDeniedMatched: false }))).toBe("fail");
  });

  it("FR-024 an unmatched refusal is not a fail when the logging check did not run: the result is incomplete", () => {
    const input = withAttempt({ ...allRefused(), loggingCheck: "not-run" }, { accessDeniedMatched: undefined });
    expect(computeProbeResult(input)).toBe("incomplete");
  });

  it("FR-024 not-tested, a canary check not-run or a logging check not-run each make it incomplete", () => {
    expect(computeProbeResult(withAttempt(allRefused(), { result: "not-tested" }))).toBe("incomplete");
    expect(computeProbeResult({ ...allRefused(), canaryCheck: "not-run" })).toBe("incomplete");
    expect(computeProbeResult({ ...allRefused(), loggingCheck: "not-run" })).toBe("incomplete");
  });

  it("FR-024 fail outranks incomplete, and incomplete outranks pass", () => {
    const mixed = withAttempt({ ...allRefused(), canaryCheck: "not-run" }, { result: "reached" });
    expect(computeProbeResult(mixed)).toBe("fail");
    const notTestedAndUnmatched = { ...allRefused(), attempts: [{ door: "reports" as DoorId, result: "not-tested" as const }, ...allRefused().attempts.slice(1)] };
    expect(computeProbeResult(notTestedAndUnmatched)).toBe("incomplete");
  });

  it("FR-024 the webhook door's attempts are never matched, so they need no event to pass", () => {
    const input = allRefused();
    expect(input.attempts.filter((attempt) => attempt.door === "webhook-entry-point").every((attempt) => attempt.accessDeniedMatched === undefined)).toBe(true);
    expect(computeProbeResult(input)).toBe("pass");
  });
});
