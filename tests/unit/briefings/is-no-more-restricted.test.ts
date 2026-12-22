// T005 (N1 unit cases of T-AI-05; CR-F030-03; FR-010, FR-012; research R-07, DEC-F030-09): a source is "no more restricted" than a
// target when every user who may see the target may also see the source, by F-006's `canSee`. The pair is judged from scope and
// level only, and an unknown scope or level fails (fail closed). Written before T006: it fails until the function exists.
import { describe, expect, it } from "vitest";
import * as accessModel from "../../../packages/access-model/index";

type Pair = { scope: string; sensitivity: string };

const check = (source: Pair, target: Pair): boolean => {
  const { isNoMoreRestricted } = accessModel as unknown as { isNoMoreRestricted?: (source: Pair, target: Pair) => boolean };
  if (typeof isNoMoreRestricted !== "function") throw new Error("packages/access-model does not export isNoMoreRestricted");
  return isNoMoreRestricted(source, target);
};

const at = (scope: string, sensitivity: string): Pair => ({ scope, sensitivity });
const LEVELS = ["general", "sensitive", "restricted"];

describe("isNoMoreRestricted: the same scope", () => {
  it.each(["network", "retail-facing", "hub-wide", "network-and-retail-facing"])("%s: an equal or lower level passes, a higher level fails", (scope) => {
    LEVELS.forEach((targetLevel, targetIndex) => {
      LEVELS.forEach((sourceLevel, sourceIndex) => {
        expect(check(at(scope, sourceLevel), at(scope, targetLevel)), `${sourceLevel} source under ${targetLevel} target`).toBe(sourceIndex <= targetIndex);
      });
    });
  });
});

describe("isNoMoreRestricted: different scopes", () => {
  it("a network source or a retail-facing source passes under the joint scope, at an equal or lower level", () => {
    expect(check(at("network", "general"), at("network-and-retail-facing", "sensitive"))).toBe(true);
    expect(check(at("retail-facing", "sensitive"), at("network-and-retail-facing", "sensitive"))).toBe(true);
  });

  it("but not at a higher level", () => {
    expect(check(at("network", "restricted"), at("network-and-retail-facing", "sensitive"))).toBe(false);
  });

  it("a joint-scope source fails under either team scope, because the target's reader is not cleared in the other", () => {
    expect(check(at("network-and-retail-facing", "general"), at("network", "restricted"))).toBe(false);
    expect(check(at("network-and-retail-facing", "general"), at("retail-facing", "restricted"))).toBe(false);
  });

  it("a source in the other of the two ring-fenced scopes fails, at any level", () => {
    expect(check(at("retail-facing", "general"), at("network", "restricted"))).toBe(false);
    expect(check(at("network", "general"), at("retail-facing", "restricted"))).toBe(false);
  });

  it("a hub-wide source fails under a team scope, and a team-scope source fails under hub-wide, because hub-wide clearance is separate", () => {
    for (const team of ["network", "retail-facing", "network-and-retail-facing"]) {
      expect(check(at("hub-wide", "general"), at(team, "restricted")), `hub-wide under ${team}`).toBe(false);
      expect(check(at(team, "general"), at("hub-wide", "restricted")), `${team} under hub-wide`).toBe(false);
    }
  });
});

describe("isNoMoreRestricted fails closed", () => {
  it("is false when the level or the scope of either side is unknown or missing", () => {
    const known = at("network", "general");
    for (const unknown of [at("network", "top-secret"), at("galaxy", "general"), at("", ""), { scope: "network" }, { sensitivity: "general" }, {}]) {
      expect(check(unknown as Pair, known), `source ${JSON.stringify(unknown)}`).toBe(false);
      expect(check(known, unknown as Pair), `target ${JSON.stringify(unknown)}`).toBe(false);
    }
  });
});
