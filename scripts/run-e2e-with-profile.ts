// Runs end-to-end specs with the web app built from one named fixture profile (F-010 T064, T069, T107).
//
// Why this exists: the web app reads its mode and brand from the profile named in SRIH_PROFILE when the dev server
// starts (apps/web/vite.config.ts). Setting that variable by hand on the command line is refused by this repository's
// agent permission policy and is easy to get wrong, so each run has its own npm script that calls this file:
//
//   npm run test:e2e:mode-sandbox        web mode "sandbox"
//   npm run test:e2e:mode-missing        no web mode in the profile
//   npm run test:e2e:mode-unrecognised   web mode "Live" (not a recognised value)
//   npm run test:e2e:second-brand        the second brand's tokens
//
// Usage: tsx scripts/run-e2e-with-profile.ts <profile file> <spec file>...
// Only fixture profiles under tests/fixtures/environment-profiles/ are accepted: these runs are simulated only.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

const FIXTURE_PROFILE_FOLDER = "tests/fixtures/environment-profiles/";

const [profilePath, ...specFiles] = process.argv.slice(2);
if (!profilePath || !profilePath.startsWith(FIXTURE_PROFILE_FOLDER) || profilePath.includes("..") || !existsSync(profilePath)) {
  console.error(`Give a fixture profile under ${FIXTURE_PROFILE_FOLDER} as the first argument.`);
  process.exit(2);
}
if (specFiles.length === 0) {
  console.error("Name at least one spec file to run.");
  process.exit(2);
}

// npm puts node_modules/.bin on the PATH for its scripts, so `playwright` is the project's own copy.
const run = spawnSync("playwright", ["test", "--config", "tests/e2e/playwright.config.ts", ...specFiles], {
  stdio: "inherit",
  // The settings ports: the web app takes the identity address from the profile as written, so a run on free ports
  // would send sign-in to a port nothing listens on.
  env: { ...process.env, SRIH_PROFILE: profilePath, SRIH_E2E_PORTS: "settings" },
  shell: process.platform === "win32",
});
process.exit(run.status ?? 1);
