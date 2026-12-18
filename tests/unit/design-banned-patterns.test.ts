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

// F-023 FR-003: a risk has a rating (likelihood x consequence). It is a fact about a risk, never about a person, so the
// one word "rating" is allowed in the risks feature folder. "Score", "grade" and "star rating" stay banned there too.
const RISK_FOLDER = join("apps", "web", "src", "features", "risks");
const allowingRiskRating = (path: string, text: string) => (path.startsWith(RISK_FOLDER) ? text.replace(/(?<!star[- ]?)\bratings?\b/gi, "") : text);

// F-025: the types generated from the approved relationship contract name a schema `Score` (a 1 to 5 level a user types, never
// shown as a score of a person). Only that one generated file may hold the word; the form and the screens may not.
const RELATIONSHIP_CONTRACT_TYPES = join("apps", "web", "src", "features", "relationships", "relationship-types.ts");
const allowingContractSchemaName = (path: string, text: string) => (path === RELATIONSHIP_CONTRACT_TYPES ? text.replace(/\bScore\b/g, "") : text);

// F-034 CR-17: the one exact string `"status-rating"` (the name of a reference list) is let through; see the test below.
const allowingStatusRatingListName = (text: string) => text.replace(/(?<![\w-])"status-rating"(?![\w-])/g, "");

const findings = (path: string, text: string) => {
  const seen = allowingStatusRatingListName(allowingContractSchemaName(path, allowingRiskRating(path, withoutComments(text))));
  return BANNED.filter((ban) => ban.pattern.test(seen)).map((ban) => `${path}: ${ban.rule}`);
};

describe("banned patterns", () => {
  it("none of them is in the web app", () => {
    const files = sourceFiles("apps/web/src");
    expect(files.length).toBeGreaterThan(100);
    expect(files.flatMap((path) => findings(path, readFileSync(path, "utf8")))).toEqual([]);
  });

  it.each(BANNED)("the scan finds a planted $rule", ({ rule, planted }) => {
    expect(findings("Planted.tsx", planted)).toEqual([`Planted.tsx: ${rule}`]);
  });

  // F-034 CR-17 (D-06): the reference list of the relationship status scale is named `status-rating` in the register contract
  // and the admin screen. It is a list name, never a rating of a person, so that one double-quoted string is let through and
  // every other use of the word stays banned, in the admin folder as everywhere else.
  it("fr_002 lets through the list name \"status-rating\" and nothing else with the word rating", () => {
    const inAdmin = join("apps", "web", "src", "features", "admin", "Planted.tsx");
    expect(findings(inAdmin, 'const list = "status-rating";')).toEqual([]);
    for (const planted of ["Status rating", "'status-rating'", '"status-rating-score"', '"status-ratings"', "Relationship rating", '"status-rating" Score']) {
      expect(findings(inAdmin, planted), planted).toHaveLength(1);
    }
  });

  it("fr_003 allows a risk's rating in the risks folder only, and no score, grade or star rating there", () => {
    const inRisks = join("apps", "web", "src", "features", "risks", "Planted.tsx");
    expect(findings(inRisks, "Rating")).toEqual([]);
    for (const planted of ["Relationship score", "Star rating", "Grade"]) expect(findings(inRisks, planted), planted).toHaveLength(1);
    expect(findings(join("apps", "web", "src", "features", "register", "Planted.tsx"), "Rating")).toHaveLength(1);
  });
});
