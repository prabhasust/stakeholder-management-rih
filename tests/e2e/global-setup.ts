// Starts the local mocks and the backend once for the whole end-to-end run, with the same code `npm run start:local`
// uses, and gives the specs the mock-control address and credential so they can switch a fault mode on.
// Done in this process (not by a command) because the run's credential is made fresh at each start and is only
// known here. It is a credential for a mock run on this computer, kept in memory and in the environment of this run.
import { startLocalSuite } from "../../scripts/start-local";
import { writeE2eIdentitySeed } from "./e2e-seed";

export default async function globalSetup(): Promise<() => Promise<void>> {
  // The variable that lets start:local accept the test-only --identity-seed option (see scripts/start-local.ts).
  process.env.SRIH_TEST_HARNESS = "1";
  const suite = await startLocalSuite({ identitySeedPath: writeE2eIdentitySeed() });
  process.env.SRIH_E2E_CONTROL_URL = suite.controlUrl;
  process.env.SRIH_E2E_CONTROL_CREDENTIAL = suite.controlCredential;
  return () => suite.stop();
}
