// F-031 T012 (TS-38 static part; FR-002, FR-006; DEC-F031-13): no F-031 module decides by a role name. F-006 decides who
// may do what; the one exception is `bff/digest/digest-sections.ts`, which asks for `se_lead` because the digest's
// fourth section is defined by that role (FR-018). The test counts the files it read and fails when it read none.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ROLE_IDS } from "../../packages/access-model";

const FOLDERS = ["services/bff/src/data-quality", "services/bff/src/digest", "packages/data-quality-rules"];
const FILES = ["services/background/src/jobs/weekly-digest-notices.ts"];
const ALLOWED = ["services/bff/src/digest/digest-sections.ts"];
// "approver" is also the name of a column on a position (the list of fields the quality section reads), not a role tested for.
const FIELD_NAMES_THAT_LOOK_LIKE_ROLES: Record<string, string[]> = { "services/bff/src/data-quality/record-flags.ts": ["approver"] };

function sourceFilesIn(folder: string): string[] {
  if (!existsSync(folder)) return [];
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) return sourceFilesIn(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

// A role id as a quoted word ("data_steward") or a display name ("SRIH Data Steward"). Comments are removed first, so a
// comment may say why a rule exists.
const ROLE_WORDS = [...ROLE_IDS, "SRIH Data Steward", "SRIH S&E Lead", "SRIH Engager", "SRIH Hub Administrator"];

function withoutComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/([^:])\/\/.*$/gm, "$1");
}

describe("TS-38 no F-031 module tests a role name, except digest-sections.ts", () => {
  const files = [...FOLDERS.flatMap(sourceFilesIn), ...FILES.filter(existsSync)];

  it("reads at least one file (the rules package exists from T015)", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it("fr_002 finds no role name in code outside the allowed file", () => {
    const findings = files.filter((file) => !ALLOWED.includes(file)).flatMap((file) => {
      const code = withoutComments(readFileSync(file, "utf8"));
      return ROLE_WORDS.filter((word) => code.includes(word) && !FIELD_NAMES_THAT_LOOK_LIKE_ROLES[file]?.includes(word)).map((word) => `${file}: ${word}`);
    });
    expect(findings).toEqual([]);
  });
});
