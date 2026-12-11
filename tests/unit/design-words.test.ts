// F-050 T017 part C (TS-22; FR-063, SC-015, NFR-UX-09, NFR-UX-10): the words F-050 puts in front of a person. Every string in
// the text module is second person, never says "scope" or "persona", and shows dates as "27 Nov 2026". A fixed list of quoted
// words must be there exactly; the test names each one that is not yet. The work-record and feed families are F-051's.
import { mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as messages from "../../apps/web/src/shared/design-messages";
import { brokenRules } from "../support/design-words";

/** Every string the module exports, flat: constants and the values of the word tables. */
function everyString(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (value !== null && typeof value === "object") return Object.values(value).flatMap(everyString);
  return [];
}

const MODULE_STRINGS = everyString(messages);

/** The quoted words the design fixes (FR-063; the trust-strip words of T014, the states of FS 9.5). */
const FIXED_WORDS = [
  "Entered in the hub", "From the directory", "From an email", "From a calendar meeting", "Imported",
  "AI-suggested, not yet confirmed", "Confirmed by a person", "Entered by a person", "Not checked by a person", "Unverified",
  "Hidden", "Overdue", "Due soon", "Follow", "Roles seen",
  "Ask a question to get started.",
  "The assistant is not available right now. You can keep working. Try again later.",
  "We can't find that record. It may have been removed, or the address may be wrong.",
];

describe("TS-22 the text module", () => {
  it("fr_063 holds strings", () => {
    expect(MODULE_STRINGS.length).toBeGreaterThan(5);
  });

  it("sc_015 every string is second person, has no scope or persona, and shows dates as 27 Nov 2026", () => {
    const faults = MODULE_STRINGS.map((text) => ({ text, broken: brokenRules(text) })).filter((entry) => entry.broken.length > 0);
    expect(faults).toEqual([]);
  });

  it.each(FIXED_WORDS)("fr_063 the exact words %j are present", (words) => {
    expect(MODULE_STRINGS, `design-messages.ts has no string equal to ${JSON.stringify(words)}`).toContain(words);
  });
});

describe("TS-22 the scan of the folder's visible words", () => {
  /** Source files of the shared components and the text module that F-050 owns (tests and CSS left out). */
  function sourceFiles(folder: string): string[] {
    return readdirSync(folder).flatMap((entry) => {
      const path = join(folder, entry);
      if (statSync(path).isDirectory()) return [];
      return /\.(tsx?)$/.test(entry) && !/\.test\./.test(entry) ? [path] : [];
    });
  }
  /** The lines that are not comments: what a person could read, or the code that makes it. */
  const codeLines = (path: string) => readFileSync(path, "utf8").split("\n").filter((line) => !/^\s*(\/\/|\*|\/\*)/.test(line));

  it("fr_063 finds none of the banned words about a person in the shared components or the text module", () => {
    const files = [...sourceFiles("apps/web/src/shared/components"), "apps/web/src/shared/design-messages.ts"];
    const hits = files.flatMap((path) => codeLines(path).filter((line) => brokenRules(line).some((rule) => /says/.test(rule))).map((line) => `${path}: ${line.trim()}`));
    expect(hits).toEqual([]);
  });

  it("fr_063 finds a banned word that is planted in a temporary file", () => {
    const folder = mkdtempSync(join(tmpdir(), "srih-words-"));
    const planted = join(folder, "Planted.tsx");
    writeFileSync(planted, 'export const bad = "Your chances of closing are high; see the stage bar and the rating.";\nexport const worse = "The user\'s scope is network on 2026-11-27.";\n');
    const found = codeLines(planted).flatMap((line) => brokenRules(line));
    expect(found).toEqual(expect.arrayContaining(['says "chances of closing"', 'says "stage bar"', 'says "rating"', 'says "scope"', "is not second person", 'shows a date other than "27 Nov 2026"']));
  });
});

// F-051 T034 (TS-19; FR-026): the words F-051 adds are in the web app exactly as written, and follow the same rules.
const F051_WORDS: Array<[string, string]> = [
  ["apps/web/src/features/sign-in/components/SignInPage.tsx", "One trusted place to manage your stakeholder relationships."],
  ["apps/web/src/features/shell/components/pages/greeting.ts", "Good morning"],
  ["apps/web/src/features/shell/components/pages/greeting.ts", "Good afternoon"],
  ["apps/web/src/features/shell/components/pages/greeting.ts", "Good evening"],
  ["apps/web/src/features/shell/components/pages/HomeRowCards.tsx", "Your next meetings with stakeholders will appear here."],
  ["apps/web/src/features/shell/components/pages/HomeBoard.tsx", "A weekly summary of what changed will appear here."],
  ["apps/web/src/features/shell/components/pages/HomeRowCards.tsx", "Overdue items and records due for review will appear here."],
  ["apps/web/src/features/shell/components/pages/HomeRowCards.tsx", "Commitments due in the next 7 days will appear here."],
  ["apps/web/src/features/shell/components/pages/HomeRowCards.tsx", "Interactions, commitments, issues and risks that change will appear here."],
  ["apps/web/src/features/shell/components/pages/HomeRowCards.tsx", "Meetings and emails the hub captures for you to confirm will appear here."],
  ["apps/web/src/features/style-guide/sections/UseTheTheme.tsx", "Use the theme"],
];

describe("F-051 words", () => {
  it.each(F051_WORDS)("%s holds %j, second person, with no scope or persona", (path, words) => {
    expect(readFileSync(path, "utf8")).toContain(words);
    expect(brokenRules(words)).toEqual([]);
  });
});
