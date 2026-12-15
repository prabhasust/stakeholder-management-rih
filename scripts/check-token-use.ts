// The token-use check (F-050 FR-002, FR-043, SC-002; UI-C1): screens take colour, size, spacing, radius, elevation,
// motion, font weight and font family only from tokens. This finds, in CSS and TSX files, a colour literal, a length or
// duration literal, a weight or family literal, and a `var()` that is not a semantic or component token. The token package and the theme folder are where values live, so
// they are skipped. Each finding prints with file and line; any finding makes the check exit 1.
//   tsx scripts/check-token-use.ts [--report] [folder ...]
// `--report` prints the findings and exits 0: the mode used until the last theme task turns the check on (T035).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, sep } from "node:path";

export type TokenUseKind = "colour" | "length" | "duration" | "font" | "variable";

export interface TokenUseProblem {
  file: string;
  line: number;
  kind: TokenUseKind;
  text: string;
}

/** Folders that hold values on purpose. A path containing one of these is not scanned. */
const ALLOWED_FOLDERS = [["packages", "design-tokens"], ["apps", "web", "src", "shared", "theme"]].map((parts) => parts.join(sep));

/** The folders the repository check scans. */
const DEFAULT_ROOTS = ["apps/web/src"];

const COLOUR = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/;
// A length literal: a number with a unit, other than 0 and the relative units that carry no fixed size.
// The 1 px hairline border and a full-viewport height or width (100vh, 100vw) are allowed (research R-11): no token names them.
const LENGTH = /(?<![\w.-])-?(?!(?:1px|100vh|100vw)\b)\d*\.?\d+(?:px|rem|em|vh|vw|pt)\b/;
const DURATION = /(?<![\w.-])\d*\.?\d+m?s\b/;
// A weight or font family written out (F-052 FR-014), in CSS or in a style object. Only a token or `inherit` may follow
// `font-weight`, `font-family` or the `font` shorthand, so a face or a weight cannot be chosen outside the theme.
const FONT = /(?<![\w-])(?:font(?:-weight|-family)?|fontWeight|fontFamily)\s*:\s*(?!\s|["']?(?:var\(|inherit\b))/;
// A custom property read that is not a token: tokens are --color-, --font-, --radius-, --space-, --elevation-,
// --motion-, --density-, --size-, --focus-, --line-, --button- and --component- names.
const TOKEN_VARIABLE = /^--(color|font|radius|space|elevation|motion|density|size|focus|line|button|component)-/;
const VARIABLE_READ = /var\(\s*(--[\w-]+)/g;

function isAllowed(path: string): boolean {
  return ALLOWED_FOLDERS.some((folder) => path.includes(`${sep}${folder}${sep}`) || path.startsWith(`${folder}${sep}`));
}

function filesUnder(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (name === "node_modules" || name === "dist") return [];
    if (statSync(path).isDirectory()) return isAllowed(path) ? [] : filesUnder(path);
    return /\.(css|tsx)$/.test(name) && !/\.test\.tsx$/.test(name) && !isAllowed(path) ? [path] : [];
  });
}

/** Text of a line without a `//` or block comment, so a comment that quotes a value is not a finding. */
function withoutComment(line: string): string {
  return line.replace(/\/\*.*?\*\//g, "").replace(/(^|\s)\/\/.*$/, "");
}

function problemsInLine(file: string, number: number, raw: string): TokenUseProblem[] {
  const line = withoutComment(raw);
  // A media query's breakpoint is a layout rule (FS 9.7), not a token value: custom properties cannot be used in one.
  if (/^\s*@media\b/.test(line)) return [];
  const found: TokenUseProblem[] = [];
  const add = (kind: TokenUseKind, text: string) => found.push({ file, line: number, kind, text: text.trim() });
  if (COLOUR.test(line)) add("colour", line);
  // A length or duration only counts in a CSS declaration or a style object value, not in prose or an import path.
  const isStyleLine = /:\s*[^/]/.test(line) && !/^\s*(import|export)\b/.test(line);
  if (isStyleLine && LENGTH.test(line)) add("length", line);
  if (isStyleLine && DURATION.test(line.replace(/var\([^)]*\)/g, ""))) add("duration", line);
  if (FONT.test(line)) add("font", line);
  for (const match of line.matchAll(VARIABLE_READ)) if (!TOKEN_VARIABLE.test(match[1])) add("variable", line);
  return found;
}

/** Every finding in the CSS and TSX files under `roots`, skipping the token package and the theme folder. */
export function findTokenUseProblems(roots: readonly string[] = DEFAULT_ROOTS): TokenUseProblem[] {
  return roots.flatMap(filesUnder).flatMap((file) => readFileSync(file, "utf8").split("\n").flatMap((line, index) => problemsInLine(file, index + 1, line)));
}

/** Prints the findings and returns the exit code: 1 when there is any finding, unless `--report` was given. */
export function runTokenUseCheck(args: readonly string[]): number {
  const reportOnly = args.includes("--report");
  const folders = args.filter((arg) => !arg.startsWith("--"));
  const problems = findTokenUseProblems(folders.length > 0 ? folders : DEFAULT_ROOTS);
  for (const problem of problems) process.stdout.write(`token-use: ${problem.file}:${problem.line}: ${problem.kind}: ${problem.text}\n`);
  process.stdout.write(`token-use: ${problems.length} finding${problems.length === 1 ? "" : "s"}${reportOnly ? " (report mode)" : ""}\n`);
  return problems.length > 0 && !reportOnly ? 1 : 0;
}

if (process.argv[1]?.endsWith("check-token-use.ts")) process.exit(runTokenUseCheck(process.argv.slice(2)));
