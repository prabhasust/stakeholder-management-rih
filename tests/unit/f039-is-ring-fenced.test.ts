// CR-F039-06 (F-039 T011): `isRingFenced` is exported from F-006's logged-read module with its behaviour unchanged,
// so the caller-application rule and the app-action filter can ask the same question the access log asks.
import { describe, expect, it } from "vitest";
import { isRingFenced } from "../../packages/access-model/logged-read";

describe("isRingFenced (CR-F039-06)", () => {
  it("is true for a scope the setting ring-fences", () => {
    expect(isRingFenced("network", ["network"])).toBe(true);
  });

  it("is false for an ordinary scope", () => {
    expect(isRingFenced("retail-facing", ["network"])).toBe(false);
  });

  it("is false for hub-wide and for no scope", () => {
    expect(isRingFenced("hub-wide", ["network", "retail-facing"])).toBe(false);
    expect(isRingFenced(undefined, ["network", "retail-facing"])).toBe(false);
  });

  it("treats a composite scope as ring-fenced when either of its team scopes is (CHK013)", () => {
    expect(isRingFenced("network-and-retail-facing", ["retail-facing"])).toBe(true);
    expect(isRingFenced("network-and-retail-facing", [])).toBe(false);
  });
});
