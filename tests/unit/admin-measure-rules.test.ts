// F-034 T033 (FR-025, FR-026, FR-027; data-model section 6): the status rules of the six success measures, as plain functions.
// The one that matters most: no data is never "Met" (an empty counted set of commitments is "Not measured yet", not 100%).
import { describe, expect, it } from "vitest";
import {
  aiTrustMeasure, commitmentsMeasure, latestResultOf, manualResultMeasure, useMeasure, type StoredMeasureResult,
} from "../../services/bff/src/admin/measure-rules";

const result = (overrides: Partial<StoredMeasureResult> = {}): StoredMeasureResult => ({
  id: "r1", measure: "six-week-question", met: true, checkedOn: "2026-11-27", checkedBy: "Synthetic Checker", createdOn: "2026-11-27T01:00:00.000Z", ...overrides,
});

describe("commitments", () => {
  it("fr_025 is the whole percentage of the counted set with an owner and a due date, and met when it reaches the target", () => {
    expect(commitmentsMeasure({ counted: 104, complete: 103 }, 100)).toEqual({ status: "not-met", value: { percentage: 99, counted: 104 } });
    expect(commitmentsMeasure({ counted: 104, complete: 103 }, 99)).toEqual({ status: "met", value: { percentage: 99, counted: 104 } });
    expect(commitmentsMeasure({ counted: 4, complete: 4 }, 100).status).toBe("met");
  });

  it("fr_026 an empty counted set is not measured yet with no data, never Met and never 100%", () => {
    expect(commitmentsMeasure({ counted: 0, complete: 0 }, 100)).toEqual({ status: "not-measured-yet", statusReason: "no-data" });
  });
});

describe("use", () => {
  it("fr_025 is met only when every pilot user was active and there is at least one", () => {
    expect(useMeasure({ activeUsers: 8, pilotUsers: 8 }, 100).status).toBe("met");
    expect(useMeasure({ activeUsers: 6, pilotUsers: 8 }, 100)).toEqual({ status: "not-met", value: { activeUsers: 6, pilotUsers: 8 } });
  });

  it("fr_026 no pilot users is not measured yet with no data", () => {
    expect(useMeasure({ activeUsers: 0, pilotUsers: 0 }, 100)).toEqual({ status: "not-measured-yet", statusReason: "no-data" });
  });
});

describe("manual results", () => {
  it("fr_027 the latest result is the one with the latest checkedOn, then the latest createdOn", () => {
    const older = result({ id: "a", checkedOn: "2026-11-01" });
    const newer = result({ id: "b", checkedOn: "2026-11-02", met: false });
    const sameDayLater = result({ id: "c", checkedOn: "2026-11-02", createdOn: "2026-11-30T00:00:00.000Z", met: true });
    expect(latestResultOf([older, newer, sameDayLater])?.id).toBe("c");
    expect(latestResultOf([])).toBeUndefined();
  });

  it("fr_027 the six-week question follows its latest result, and has no result yet before one is entered", () => {
    expect(manualResultMeasure(result({ met: false }))).toMatchObject({ status: "not-met" });
    expect(manualResultMeasure(result())).toMatchObject({ status: "met", periodFrom: "2026-11-27", periodTo: "2026-11-27" });
    expect(manualResultMeasure(undefined)).toEqual({ status: "not-measured-yet", statusReason: "no-result" });
  });
});

describe("AI trust", () => {
  it("fr_026 is met only when both parts are met; the AI lines are never measured yet, so it is not measured yet", () => {
    const measure = aiTrustMeasure(result({ measure: "ai-trust-permission-tests" }));
    expect(measure.status).toBe("not-measured-yet");
    expect(measure.parts.map((part) => [part.id, part.status])).toEqual([["ai-lines", "not-measured-yet"], ["permission-tests", "met"]]);
    expect(measure.parts[0]).toMatchObject({ statusReason: "not-merged", measuredBy: ["F-028", "F-030"] });
  });

  it("fr_026 a failed permission test is not met whatever the lines say", () => {
    expect(aiTrustMeasure(result({ met: false })).parts[1].status).toBe("not-met");
  });
});
