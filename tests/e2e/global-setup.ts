// Starts the local mocks and the backend once for the whole end-to-end run, with the same code `npm run start:local`
// uses, and gives the specs the mock-control address and credential so they can switch a fault mode on.
// Done in this process (not by a command) because the run's credential is made fresh at each start and is only
// known here. It is a credential for a mock run on this computer, kept in memory and in the environment of this run.
//
// T042: the run uses the generated, reviewed identity seed (no --identity-seed option), so the specs sign in as the
// seeded accounts the shell answer key describes.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { readIdentitySeed } from "../../mocks/identity/identity-seed";
import { startLocalSuite } from "../../scripts/start-local";
import { assertReviewedIdentitySeed } from "./e2e-seed";

const FIXTURE_PROFILE = "tests/fixtures/environment-profiles/simulated.json";
const E2E_BACKEND_PROFILE = ".local/e2e/backend-profile.json";
const IDENTITY_SEED = "data/synthetic/seeds/sys-001.json";

/**
 * The backend's profile for this run: the fixture profile with two changes. Written under .local/ (not committed).
 * 1. The backend limits each client address to `backend.rateLimit` requests (120 a minute in the fixture, a limit for
 *    one person). Every test here comes from the same address, and the suite signs in a few hundred times, so the run
 *    raises the limit to 1,000 a minute. The limit itself is tested by F-004's integration tests, not here.
 * 2. F-009's directory pick-up reads every group in `directoryPickup.groupIds` and refuses the whole read if one is not
 *    in the directory (fail closed, so every request would be 503). The fixture's list also holds the two hub groups of
 *    F-004's small test seed, which the generated seed this run uses does not hold. So the run keeps only the groups
 *    the generated seed holds, in the pick-up list and in the hub groups and their roles (the profile requires every
 *    hub group to be picked up). `local-start.test.ts` does the same the other way round: it adds the groups to its
 *    seed. The all-or-nothing rule itself is tested by F-009's integration tests (`f009-fail-closed.test.ts`).
 */
function writeE2eBackendProfile(): string {
  const profile = JSON.parse(readFileSync(FIXTURE_PROFILE, "utf8"));
  profile.backend.rateLimit = { requests: 1000, unit: "minute" };
  const seededGroups = new Set(readIdentitySeed(IDENTITY_SEED).groups.map((group) => group.id));
  const isSeeded = (groupId: string) => seededGroups.has(groupId);
  profile.directoryPickup.groupIds = profile.directoryPickup.groupIds.filter(isSeeded);
  profile.identity.hubGroupIds = profile.identity.hubGroupIds.filter(isSeeded);
  profile.identity.hubGroupRoles = profile.identity.hubGroupRoles.filter((entry: { groupId: string }) => isSeeded(entry.groupId));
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
