// F-035 T078 (TS-25; FR-021, FR-022, NFR-SEC-D08, FS-SOC-06, SC-004, SC-006): the activity code adds no social extras and sends nothing
// outside the hub. A source scan of the web parts and the backend parts finds:
// - no `dangerouslySetInnerHTML` (every name and note is shown as text);
// - no control, test id, label or route named like, react, reaction, emoji, comment, reply, share, embed, email, post or export
//   (the word "export" as the JavaScript keyword, the HTTP method POST, and the backend's own "kept reply" are not controls);
// - no web address outside the hub, and no role key (`se_lead`, `engager`, ...): access is decided by F-006, never by a role name here.
// It fails when it scans no file, and it is first shown to find a planted `likeButton`.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const WEB = ["apps/web/src/features/activity", "apps/web/src/shared/feed"];
const BACKEND = ["services/bff/src/activity"];
const BACKEND_DOORS = "services/bff/src/api";

const SOCIAL_WORDS = new Set(["like", "likes", "react", "reaction", "reactions", "emoji", "comment", "comments", "reply", "replies", "share", "embed", "email", "post", "export"]);
const ROLE_KEYS = ["se_lead", "engager", "relationship_owner", "data_steward", "hub_administrator", "compliance_reviewer", "support_admin"];

/**
 * Names that hold a social word and are not a control. Each is listed so a reviewer can see the whole exception:
 * the library's own name (`react`, `React`, `ReactNode`), a local variable for the backend's answer to a call (`reply`),
 * and the register's field "work email", which the feed names in a sentence about a change (`workEmail`, `email`).
 */
const ALLOWED_NAMES = new Set(["react", "React", "ReactNode", "reply", "workEmail", "email"]);
/** The generated contract types name the HTTP verbs `post` and the contract's own words; they are not hand-written code. */
const GENERATED = new Set(["apps/web/src/features/activity/activity-types.ts"]);

function filesUnder(folder: string, keep: (name: string) => boolean): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    return entry.isDirectory() ? filesUnder(path, keep) : keep(entry.name) ? [path] : [];
  });
}

const isSource = (name: string): boolean => /\.(ts|tsx)$/.test(name) && !name.includes(".test.");
const withoutComments = (source: string): string => source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

/** Social words in the names and strings of a source text (not in its comments), split at capitals, dashes, dots and underscores. */
export function socialNamesIn(source: string): string[] {
  const found = new Set<string>();
  for (const token of withoutComments(source).matchAll(/[A-Za-z][A-Za-z0-9_-]*/g)) {
    const text = token[0];
    if (text === "export" || text === "POST" || ALLOWED_NAMES.has(text)) continue;
    for (const word of text.replace(/([a-z0-9])([A-Z])/g, "$1 $2").split(/[\s_-]+/).map((part) => part.toLowerCase())) {
      if (SOCIAL_WORDS.has(word)) found.add(text);
    }
  }
  return [...found];
}

const webFiles = (): string[] => WEB.flatMap((folder) => filesUnder(folder, isSource)).filter((file) => !GENERATED.has(file));
const backendFiles = (): string[] => [
  ...BACKEND.flatMap((folder) => filesUnder(folder, isSource)),
  ...filesUnder(BACKEND_DOORS, (name) => isSource(name) && name.startsWith("activity-")),
];

describe("TS-25 no social extras in the activity code (FR-021, FR-022)", () => {
  it("fr_021 the scan reads files, and finds a planted likeButton so it can fail", () => {
    expect(webFiles().length).toBeGreaterThan(10);
    expect(backendFiles().length).toBeGreaterThan(5);
    expect(socialNamesIn("export function likeButton() { return null; }")).toEqual(["likeButton"]);
    expect(socialNamesIn("const a = 'data-testid=\"reply-box\"';")).toEqual(["reply-box"]);
  });

  it("fr_021 no web file uses dangerouslySetInnerHTML", () => {
    expect(webFiles().filter((file) => readFileSync(file, "utf8").includes("dangerouslySetInnerHTML"))).toEqual([]);
  });

  it("fr_021 no web file names a control, label or route like, react, emoji, comment, reply, share, embed, email, post or export", () => {
    const offenders = webFiles().map((file) => ({ file, names: socialNamesIn(readFileSync(file, "utf8")) })).filter((one) => one.names.length > 0);
    expect(offenders).toEqual([]);
  });

  it("fr_022 no activity file, web or backend, holds a web address or a role key", () => {
    const offenders = [...webFiles(), ...backendFiles()].flatMap((file) => {
      const code = withoutComments(readFileSync(file, "utf8"));
      const found = [...(code.match(/https?:\/\/[^\s"'`)]+/g) ?? []), ...ROLE_KEYS.filter((role) => code.includes(role))];
      return found.length > 0 ? [`${file}: ${found.join(", ")}`] : [];
    });
    expect(offenders).toEqual([]);
  });
});
