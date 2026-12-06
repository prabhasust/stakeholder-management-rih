// F-017 T033 (FR-014 docs check; SIM-CON-02): the written connector specifications CON-02 and CON-03 hold every item
// FR-014 names, and each connector's SPEC.md points to its specification instead of repeating it. T037 checks the
// values against the built code; this test fails when an item is missing altogether.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const FOLDER = "specs/017-outlook-mail-and-calendar/connector-specifications";

/** Each FR-014 item, the section heading it lives under, and a phrase the section must hold. */
const ITEMS: Array<[item: string, heading: RegExp, phrase: RegExp]> = [
  ["operations", /^## 3\. Operations/m, /\| Operation \|/],
  ["delegated permission", /^## 4\. Authentication and permissions/m, /delegated/],
  ["own account only", /^## 4\. Authentication and permissions/m, /own (mailbox|calendar)/],
  ["no read with no user present", /^## 10\. What the simulation cannot prove/m, /no user present/i],
  ["data classes", /^## 5\. Data/m, /Classes the target may receive/],
  ["limits", /^## 6\. Limits and behaviour/m, /Circuit breaker/],
  ["errors", /^## 7\. Errors/m, /\| 429/],
  ["modes", /^## 8\. Modes/m, /\| live \|/],
  ["what the simulation cannot prove", /^## 10\. What the simulation cannot prove/m, /cannot|early warning/i],
];

/** The text of one `## ` section, from its heading to the next. */
function section(text: string, heading: RegExp): string {
  const start = text.search(heading);
  if (start < 0) return "";
  const next = text.slice(start + 3).search(/^## /m);
  return next < 0 ? text.slice(start) : text.slice(start, start + 3 + next);
}

describe.each([
  ["CON-02", "connectors/outlook-mail/SPEC.md"],
  ["CON-03", "connectors/outlook-calendar/SPEC.md"],
])("FR-014 %s written specification", (id, pointer) => {
  const text = readFileSync(`${FOLDER}/${id}.md`, "utf8");

  it.each(ITEMS)("holds %s", (_item, heading, phrase) => {
    expect(section(text, heading)).toMatch(phrase);
  });

  it("gives an attempt time limit below 10 seconds", () => {
    const match = /Time limit per attempt \| ([\d,]+) ms/.exec(section(text, /^## 6\. Limits and behaviour/m));
    expect(match).not.toBeNull();
    expect(Number(match?.[1].replace(/,/g, ""))).toBeLessThan(10_000);
  });

  it(`${pointer} points to the specification and does not repeat it`, () => {
    const spec = readFileSync(pointer, "utf8");
    expect(spec).toContain(`${FOLDER}/${id}.md`);
    expect(spec).not.toMatch(/^## 7\. Errors/m);
  });
});

describe("FR-014 CON-03 calendar extras", () => {
  it("states the lookup time limit for notifications", () => {
    const text = readFileSync(`${FOLDER}/CON-03.md`, "utf8");
    expect(section(text, /^## 6\. Limits and behaviour/m)).toMatch(/[Ll]ookup time limit/);
  });
});
