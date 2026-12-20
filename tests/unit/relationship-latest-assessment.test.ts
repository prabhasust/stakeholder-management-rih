// F-025 T016 (TS-18 part; FR-006, SC-005): "the latest assessment" has one definition. It is the one with the latest
// `assessedOn`; two with the same `assessedOn` are told apart by `createdOn`, then by id, so the answer never depends on
// the order the store returned them in. One assessment is its own latest, and none gives null.
import { describe, expect, it } from "vitest";
import { assessmentsNewestFirst, latestAssessmentOf, type AssessmentStamp } from "../../services/bff/src/relationships/latest-assessment";

const stamp = (id: string, assessedOn: string, createdOn: string): AssessmentStamp => ({ id, assessedOn, createdOn });

describe("TS-18 the latest assessment", () => {
  it("fr_006 none gives null, and one is its own latest", () => {
    expect(latestAssessmentOf([])).toBeNull();
    const only = stamp("a", "2026-11-01T00:00:00.000Z", "2026-11-01T00:00:01.000Z");
    expect(latestAssessmentOf([only])).toBe(only);
  });

  it("fr_006 the latest assessedOn wins, whatever order the store returned them in", () => {
    const older = stamp("a", "2026-10-01T00:00:00.000Z", "2026-12-08T00:00:00.000Z");
    const newer = stamp("b", "2026-11-27T00:00:00.000Z", "2026-11-27T00:00:00.000Z");
    expect(latestAssessmentOf([older, newer])?.id).toBe("b");
    expect(latestAssessmentOf([newer, older])?.id).toBe("b");
  });

  it("fr_006 an equal assessedOn is broken by createdOn: the one saved later is the latest", () => {
    const first = stamp("z", "2026-11-27T00:00:00.000Z", "2026-11-27T01:00:00.000Z");
    const second = stamp("a", "2026-11-27T00:00:00.000Z", "2026-11-27T02:00:00.000Z");
    expect(latestAssessmentOf([first, second])?.id).toBe("a");
    expect(latestAssessmentOf([second, first])?.id).toBe("a");
  });

  it("fr_006 an equal assessedOn and createdOn is broken by id, the same way in either order", () => {
    const low = stamp("0000", "2026-11-27T00:00:00.000Z", "2026-11-27T00:00:00.000Z");
    const high = stamp("ffff", "2026-11-27T00:00:00.000Z", "2026-11-27T00:00:00.000Z");
    expect(latestAssessmentOf([low, high])?.id).toBe("ffff");
    expect(latestAssessmentOf([high, low])?.id).toBe("ffff");
  });

  it("fr_006 the history is the same order, newest first, and its first entry is the latest", () => {
    const a = stamp("a", "2026-10-01T00:00:00.000Z", "2026-10-01T00:00:00.000Z");
    const b = stamp("b", "2026-11-01T00:00:00.000Z", "2026-11-01T00:00:00.000Z");
    const c = stamp("c", "2026-11-01T00:00:00.000Z", "2026-11-02T00:00:00.000Z");
    const ordered = assessmentsNewestFirst([a, b, c]);
    expect(ordered.map((one) => one.id)).toEqual(["c", "b", "a"]);
    expect(ordered[0]).toBe(latestAssessmentOf([a, b, c]));
  });

  it("fr_006 sorting does not change the list it was given", () => {
    const list = [stamp("a", "2026-10-01T00:00:00.000Z", "x"), stamp("b", "2026-11-01T00:00:00.000Z", "y")];
    assessmentsNewestFirst(list);
    expect(list.map((one) => one.id)).toEqual(["a", "b"]);
  });
});
