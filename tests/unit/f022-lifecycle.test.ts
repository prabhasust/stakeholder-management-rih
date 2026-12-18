// F-022 T036 (FR-014, FR-020, FR-021; data-model sections 2.1, 2.2): the allowed moves of a version and of a position row.
import { describe, expect, it } from "vitest";
import { mayChangeOwner, mayRetire, newVersionKind, versionStatusAfter } from "../../services/bff/src/positions/lifecycle";

describe("T036 the lifecycle of a version", () => {
  it("fr_014 each allowed move gives the status of data-model 2.1", () => {
    expect(versionStatusAfter("create", undefined)).toBe("draft");
    expect(versionStatusAfter("submit", "draft")).toBe("in-review");
    expect(versionStatusAfter("approve", "in-review")).toBe("approved");
    expect(versionStatusAfter("return", "in-review")).toBe("draft");
    expect(versionStatusAfter("return-to-draft", "in-review")).toBe("draft");
    expect(versionStatusAfter("discard", "draft")).toBe("discarded");
    expect(versionStatusAfter("discard-open-draft", "draft")).toBe("discarded");
  });

  it("fr_014 nothing leaves approved or discarded, and an in-review version is never discarded", () => {
    for (const move of ["update", "submit", "approve", "return", "return-to-draft", "discard", "discard-open-draft"] as const) {
      expect(versionStatusAfter(move, "approved"), `approved ${move}`).toBeUndefined();
      expect(versionStatusAfter(move, "discarded"), `discarded ${move}`).toBeUndefined();
    }
    expect(versionStatusAfter("discard", "in-review")).toBeUndefined();
    expect(versionStatusAfter("discard-open-draft", "in-review")).toBeUndefined();
    expect(versionStatusAfter("approve", "draft")).toBeUndefined();
  });

  it("fr_021 a position is retired only with a current approved version and no open version", () => {
    expect(mayRetire("approved", true, false)).toBe(true);
    expect(mayRetire("approved", true, true)).toBe(false);
    expect(mayRetire("approved", false, false)).toBe(false);
    expect(mayRetire("never-approved", false, false)).toBe(false);
    expect(mayRetire("retired", false, false)).toBe(false);
  });

  it("fr_020 the owner changes only while no version is open", () => {
    expect(mayChangeOwner(false)).toBe(true);
    expect(mayChangeOwner(true)).toBe(false);
  });

  it("fr_014 a new version starts from the approved wording, or blank after every version was discarded, and never on a retired position", () => {
    expect(newVersionKind("approved", false, false)).toBe("from-approved");
    expect(newVersionKind("approved", true, false)).toBeUndefined();
    expect(newVersionKind("never-approved", false, true)).toBe("blank");
    expect(newVersionKind("never-approved", false, false)).toBeUndefined();
    expect(newVersionKind("never-approved", true, false)).toBeUndefined();
    expect(newVersionKind("retired", false, true)).toBeUndefined();
  });
});
