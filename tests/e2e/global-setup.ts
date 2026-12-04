// Starts the local mocks and the backend once for the whole end-to-end run, with the same code `npm run start:local`
// uses, and gives the specs the mock-control address and credential so they can switch a fault mode on.
// Done in this process (not by a command) because the run's credential is made fresh at each start and is only
// known here. It is a credential for a mock run on this computer, kept in memory and in the environment of this run.
//
// T042: the run uses the generated, reviewed identity seed (no --identity-seed option), so the specs sign in as the
// seeded accounts the shell answer key describes.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { DEFAULT_LOCAL_PROFILE, startLocalSuite } from "../../scripts/start-local";
import { assertReviewedIdentitySeed } from "./e2e-seed";

const E2E_BACKEND_PROFILE = ".local/e2e/backend-profile.json";

/**
 * The backend's profile for this run: the default local profile `npm run start:local` uses (its hub and pick-up groups
 * are the generated seed's, F-009 PR feedback 1 decision 2) with one change. Written under .local/ (not committed).
 * The backend limits each client address to `backend.rateLimit` requests (120 a minute, a limit for one person).
 * Every test here comes from the same address, and the suite signs in a few hundred times, so the run raises the
 * limit to 1,000 a minute. The limit itself is tested by F-004's integration tests, not here.
 */
function writeE2eBackendProfile(): string {
  const profile = JSON.parse(readFileSync(DEFAULT_LOCAL_PROFILE, "utf8"));
  profile.backend.rateLimit = { requests: 1000, unit: "minute" };
  mkdirSync(".local/e2e", { recursive: true });
  writeFileSync(E2E_BACKEND_PROFILE, JSON.stringify(profile, null, 2));
  return E2E_BACKEND_PROFILE;
}

export default async function globalSetup(): Promise<() => Promise<void>> {
  assertReviewedIdentitySeed();
  const suite = await startLocalSuite({ profilePath: writeE2eBackendProfile() });
  process.env.SRIH_E2E_CONTROL_URL = suite.controlUrl;
  process.env.SRIH_E2E_CONTROL_CREDENTIAL = suite.controlCredential;
  return () => suite.stop();
}
