// `npm run tokens:contrast` (F-010 FR-019, SC-005): writes the contrast report and exits non-zero when any pair fails.
//   tsx packages/design-tokens/write-contrast-report.ts [--profile <file>] [--output <file>]
// With --profile, the profile's shell.theme overrides are checked as well, so a new brand is tested before it ships.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { buildContrastReport } from "./contrast";
import type { TokenOverrides, TokenSetName } from "./tokens";

const DEFAULT_OUTPUT = "test-results/contrast-report.json";

interface ProfileThemeShape {
  profileId?: string;
  shell?: { theme?: Partial<Record<TokenSetName, TokenOverrides>> };
}

/** The value after a flag such as `--output`, or undefined. */
function flagValue(args: readonly string[], flag: string): string | undefined {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : undefined;
}

/** Writes the report and returns the exit code: 0 when every pair passes, 1 when any fails or the profile cannot be read. */
export function runContrastReport(args: readonly string[]): number {
  const output = flagValue(args, "--output") ?? DEFAULT_OUTPUT;
  const profilePath = flagValue(args, "--profile");
  let profile: ProfileThemeShape = {};
  if (profilePath) {
    try {
      profile = JSON.parse(readFileSync(profilePath, "utf8")) as ProfileThemeShape;
    } catch {
      process.stderr.write("contrast: the profile file could not be read, so nothing was checked.\n");
      return 1;
    }
  }
  const report = buildContrastReport({ profileId: profile.profileId ?? null, overrides: profile.shell?.theme });
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, `${JSON.stringify(report, null, 2)}\n`);
  const failing = report.rows.filter((row) => !row.passes);
  for (const row of failing) {
    process.stderr.write(`contrast: ${row.set}: ${row.foreground} on ${row.background} is ${row.ratio}:1, needs ${row.required}:1\n`);
  }
  return report.allPass ? 0 : 1;
}

// Runs only when this file is the one started, so a test can import runContrastReport without side effects.
if (process.argv[1]?.endsWith("write-contrast-report.ts")) {
  process.exit(runContrastReport(process.argv.slice(2)));
}
