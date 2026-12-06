// Developer quality commands for FR-003 and SC-002.
import { spawnSync } from "node:child_process";

/** Runs one repository quality command and forwards its result. */
export function runQualityCheck(command: string): number {
  if (command === "lint") {
    const foundationPaths = ["apps", "services", "connectors", "mocks", "packages", "scripts", "tests", "data/synthetic"];
    const eslintStatus = spawnSync(
      "./node_modules/.bin/eslint",
      [...foundationPaths, "--ext", ".ts,.tsx,.js,.jsx"],
      { stdio: "inherit" },
    ).status ?? 1;
    // F-050 FR-002, SC-002: screens take colour, size and motion from tokens only. In report mode (`--report`) the
    // findings are listed and do not fail the run; T035 removes the flag once every screen is themed.
    const tokenUseStatus = spawnSync("./node_modules/.bin/tsx", ["scripts/check-token-use.ts", "--report"], { stdio: "inherit" }).status ?? 1;
    return eslintStatus === 0 && tokenUseStatus === 0 ? 0 : 1;
  }
  if (command === "type-check") {
    // The web app has its own tsconfig (DOM types, JSX); both projects must pass.
    const rootStatus = spawnSync("./node_modules/.bin/tsc", ["--noEmit"], { stdio: "inherit" }).status ?? 1;
    const webStatus = spawnSync("./node_modules/.bin/tsc", ["--noEmit", "-p", "apps/web/tsconfig.json"], {
      stdio: "inherit",
    }).status ?? 1;
    return rootStatus === 0 && webStatus === 0 ? 0 : 1;
  }
  process.stderr.write(`quality: unknown command=${command}\n`);
  return 1;
}

const command = process.argv[2] ?? "";
if (process.argv[1]?.endsWith("run-quality-checks.ts")) {
  process.exit(runQualityCheck(command));
}
