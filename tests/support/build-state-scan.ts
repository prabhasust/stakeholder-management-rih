// The scan behind tests/unit/style-guide-build-state-scan.test.ts (F-050 T031; G3 condition 6b).
// The style guide's "build state" (is F-021, F-024, F-030 or F-035 merged?) is a setting held in that page's memory so the
// page can show each case. No code outside the style-guide folder may read it: if a screen did, a setting meant for a
// preview would decide what real users see. This finds such reads in plain text.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/** The folder that owns the build state. Everything else is scanned. */
export const STYLE_GUIDE_FOLDER = "apps/web/src/features/style-guide";

const ADMIN_FOLDER = "apps/web/src/features/admin/";

/**
 * What counts as touching the build state outside its folder: its name, its words, or a module of the folder other than the
 * route file (the route file is the one door the shell uses, and it exports no build state).
 */
const BUILD_STATE_PATTERNS: readonly RegExp[] = [
  /build[-_ ]?state/i,
  /["']not-merged["']/,
  /features\/style-guide\/(?!style-guide-route["'])/,
];

export interface SourceFile {
  path: string;
  text: string;
}

/** Each line, as `path:line: text`, of the given files that touches the build state. Files inside the style-guide folder are skipped. */
export function buildStateReads(files: readonly SourceFile[]): string[] {
  return files
    .filter((file) => !file.path.startsWith(`${STYLE_GUIDE_FOLDER}/`))
    .flatMap((file) =>
      file.text.split("\n").flatMap((line, index) => {
        // A comment can mention the idea; only code can read the value.
        if (/^\s*(\/\/|\*|\/\*)/.test(line)) return [];
        // F-034: a success measure's `statusReason` is also named "not-merged" in its contract (admin-bff.openapi.yaml), which
        // is a different thing from the style guide's setting; the admin folder may use that word, and still not the other patterns.
        const patterns = file.path.startsWith(ADMIN_FOLDER) ? BUILD_STATE_PATTERNS.filter((pattern) => !pattern.test('"not-merged"')) : BUILD_STATE_PATTERNS;
        return patterns.some((pattern) => pattern.test(line)) ? [`${file.path}:${index + 1}: ${line.trim()}`] : [];
      }),
    );
}

/** Every .ts and .tsx source file under a folder (tests included: a test may not read the value either, except its own). */
export function sourceFilesUnder(folder: string): SourceFile[] {
  return readdirSync(folder).flatMap((entry) => {
    const path = join(folder, entry);
    if (statSync(path).isDirectory()) return sourceFilesUnder(path);
    return /\.tsx?$/.test(entry) ? [{ path: relative(".", path), text: readFileSync(path, "utf8") }] : [];
  });
}
