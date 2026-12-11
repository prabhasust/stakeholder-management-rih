// F-027 T044 (FR-024, NFR-UX-07): the Power BI theme file, made from the design tokens so reports and screens share one
// set of colours and a profile's brand reaches both with no code change.
//   tsx packages/design-tokens/powerbi-theme.ts [--profile <file>] [--output <file>]
// The shape of the file is [Confirm] with Power BI (DEC-F027-18); nothing imports it into a tenant here.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { resolveColour, type SemanticTokenName, type TokenOverrides, type TokenSetName } from "./tokens";

// Not committed: the file is made for the profile of the environment that takes it.
const DEFAULT_OUTPUT = ".local/powerbi/srih-theme.json";
const CATEGORIES = [1, 2, 3, 4, 5, 6, 7, 8] as const;

export interface PowerBiTheme {
  name: string;
  dataColors: string[];
  background: string;
  foreground: string;
  tableAccent: string;
}

/** The theme of the light set, with a profile's overrides applied as the web app applies them. */
export function buildPowerBiTheme(overrides: Partial<Record<TokenSetName, TokenOverrides>> = {}): PowerBiTheme {
  const colour = (name: SemanticTokenName) => resolveColour("light", name, overrides);
  return {
    name: "SRIH",
    dataColors: CATEGORIES.map((number) => colour(`color.chart.category.${number}`)),
    background: colour("color.surface"),
    foreground: colour("color.text"),
    tableAccent: colour("color.brand.primary"),
  };
}

/** The value after a flag such as `--output`, or undefined. */
function flagValue(args: readonly string[], flag: string): string | undefined {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : undefined;
}

/** Writes the theme file and returns the exit code: 1, with nothing written, when the profile cannot be read. */
export function runPowerBiTheme(args: readonly string[]): number {
  const profilePath = flagValue(args, "--profile");
  let overrides: Partial<Record<TokenSetName, TokenOverrides>> = {};
  if (profilePath) {
    try {
      overrides = JSON.parse(readFileSync(profilePath, "utf8")).shell?.theme ?? {};
    } catch {
      process.stderr.write("powerbi-theme: the profile file could not be read, so nothing was written.\n");
      return 1;
    }
  }
  const output = flagValue(args, "--output") ?? DEFAULT_OUTPUT;
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, `${JSON.stringify(buildPowerBiTheme(overrides), null, 2)}\n`);
  return 0;
}

// Runs only when this file is the one started, so a test can import it without side effects.
if (process.argv[1]?.endsWith("powerbi-theme.ts")) {
  process.exit(runPowerBiTheme(process.argv.slice(2)));
}
