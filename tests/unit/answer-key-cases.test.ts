// The one place every answer-key test counts what it ran (F-042 T039; P10, constitution 1.6.0 L167; FR-029,
// SYN-KEY-06, NFR-INT-07). A test that checks seeded records must run at least one answer-key case, or it fails.
import { describe, expect, it } from "vitest";
import { expectRanAtLeastOne, runAnswerKeyCases } from "../helpers/answer-key-cases";

const cases = [
  { name: "CT-DEMO-1", expected: "loaded" },
  { name: "CT-DEMO-2", expected: "not-loaded" },
  { name: "CT-DEMO-3", expected: "loaded" },
];

describe("runAnswerKeyCases and expectRanAtLeastOne", () => {
  it("runs each of three cases once, hands over its expected value, and returns 3", () => {
    const seen: string[] = [];
    const count = runAnswerKeyCases(cases, ({ name, expected }) => seen.push(`${name}=${expected}`));
    expect(count).toBe(3);
    expect(seen).toEqual(["CT-DEMO-1=loaded", "CT-DEMO-2=not-loaded", "CT-DEMO-3=loaded"]);
    expect(() => expectRanAtLeastOne(count)).not.toThrow();
  });

  it("fails, naming the running test, when no case was run", () => {
    const count = runAnswerKeyCases([], () => undefined);
    expect(count).toBe(0);
    expect(() => expectRanAtLeastOne(count)).toThrow(/ran 0 answer-key cases/);
    expect(() => expectRanAtLeastOne(count)).toThrow(/fails, naming the running test/);
  });

  it("fails, naming the explicit test name when one is given", () => {
    expect(() => expectRanAtLeastOne(0, "T-WH-01 CT-WH-LOAD-EXEC-SENSITIVE")).toThrow(/T-WH-01 CT-WH-LOAD-EXEC-SENSITIVE/);
  });

  it("throws, and does not skip, a case whose expected value is missing from the key", () => {
    const ran: string[] = [];
    const withGap = [cases[0], { name: "CT-DEMO-GAP", expected: undefined }, cases[2]];
    expect(() => runAnswerKeyCases(withGap, ({ name }) => ran.push(name))).toThrow(/CT-DEMO-GAP/);
    expect(ran).toEqual(["CT-DEMO-1"]);
  });

  it("lets a failing check through, so the caller sees the failure", () => {
    expect(() => runAnswerKeyCases(cases, ({ name }) => { if (name === "CT-DEMO-2") throw new Error("row differs"); })).toThrow("row differs");
  });
});
