// F-051 T034 (TS-19; FR-027; BI-02; SC-011): no screen shows a sales pattern, a score of a person, a photo of a person,
// decorative many-coloured tiles or another product's name. The scan reads the web app's source and stylesheets, and
// each rule is shown to find a planted example. The word rules (second person, no "scope") are design-words.test.ts.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const BANNED: Array<{ rule: string; pattern: RegExp; planted: string }> = [
  { rule: "stage bar or pipeline", pattern: /stage[- ]?bar|sales pipeline/i, planted: "<StageBar />" },
  { rule: "probability or campaign metric", pattern: /probability|chances of closing|next[- ]best|campaign|open rate|click rate/i, planted: "Campaign reach" },
  { rule: "photo of a person", pattern: /<img\b|photoUrl|avatarUrl|\$value\b.*photo|background-image:\s*url/i, planted: '<img src="/me.jpg">' },
  { rule: "decorative multi-colour tiles", pattern: /(linear|radial|conic)-gradient/i, planted: "background: linear-gradient(red, blue);" },
  { rule: "score or rating of a person", pattern: /\b(score|rating|star[- ]?rating|grade)s?\b/i, planted: "Relationship score" },
  { rule: "another product's name", pattern: /\b(salesforce|hubspot|dynamics|linkedin|zendesk|monday\.com|asana|trello|jira)\b/i, planted: "Looks like Salesforce" },
];

/** The shipped files of the web app: no tests. */
function sourceFiles(folder: string): string[] {
  return readdirSync(folder).flatMap((entry) => {
    const path = join(folder, entry);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(tsx?|css)$/.test(entry) && !/\.test\./.test(entry) ? [path] : [];
  });
}

/** What a person could see: the text with comments taken out. */
const withoutComments = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const findings = (path: string, text: string) => BANNED.filter((ban) => ban.pattern.test(withoutComments(text))).map((ban) => `${path}: ${ban.rule}`);

describe("banned patterns", () => {
  it("none of them is in the web app", () => {
    const files = sourceFiles("apps/web/src");
    expect(files.length).toBeGreaterThan(100);
    expect(files.flatMap((path) => findings(path, readFileSync(path, "utf8")))).toEqual([]);
  });

  it.each(BANNED)("the scan finds a planted $rule", ({ rule, planted }) => {
    expect(findings("Planted.tsx", planted)).toEqual([`Planted.tsx: ${rule}`]);
  });
});
