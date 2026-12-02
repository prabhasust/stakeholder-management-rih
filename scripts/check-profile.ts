// Command: npm run check:profile -- <profile-file> [--json]  (contracts/commands.md section 1).
// Reads one file; writes nothing; no sign-in, no network call (FR-005, FR-023).
import { checkProfileFile, formatJson, formatText } from "./profile-check/check-profile";

const USAGE = "usage: npm run check:profile -- <profile-file> [--json]\n";
const EXIT_CODES = { accepted: 0, refused: 1, "not-ready-to-deploy": 2 } as const;

/** Runs the command and returns its exit code. */
export function runCheckProfile(args: string[]): number {
  const json = args.includes("--json");
  const rest = args.filter((arg) => arg !== "--json");
  if (rest.length !== 1 || rest[0].startsWith("--")) {
    process.stderr.write(USAGE);
    return 64;
  }
  const result = checkProfileFile(rest[0]);
  process.stdout.write(json ? formatJson(result) : formatText(result));
  return EXIT_CODES[result.result];
}

if (process.argv[1]?.endsWith("check-profile.ts")) {
  process.exit(runCheckProfile(process.argv.slice(2)));
}
