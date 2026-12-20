// Starts the whole system once for the end-to-end run through the shared helper (F-013 FR-004, T015), which starts what
// `npm run start:local` starts, the web app included. It starts on free ports, so two checkouts on one computer can run
// their browser tests at the same time without waiting for each other. The specs read the web app's and the identity
// mock's addresses from SRIH_E2E_WEB_ORIGIN and SRIH_E2E_IDENTITY_ORIGIN, set here (tests/e2e/support.ts). A config
// that must use the settings ports (5173 and 3101), such as the shell speed test whose preview server takes 5173, sets
// SRIH_E2E_PORTS=settings. It also gives the specs the mock-control address and credential so they can switch a fault
// mode on. Done in this process because the run's credential is made fresh at each start and is
// only known here. It is a credential for a mock run on this computer, kept in memory and in the environment of this run.
//
// T042: the run uses the generated, reviewed identity seed (no --identity-seed option), so the specs sign in as the
// seeded accounts the shell answer key describes.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { ASSISTANT_TEST_USERS } from "../../data/synthetic/assistant-answer-key";
import { DEFAULT_LOCAL_PROFILE } from "../../scripts/local-system/start-system";
import { startSystem } from "../helpers/started-system";
import { MASTER_WORKBOOK_PATH, masterWorkbookTable, networkSteward } from "../helpers/migration-batches";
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
  // F-013 T031: the test-only proving write door, so the form specs can save through the real backend (GAP-F013-01).
  // F-028: a shorter attempt limit for CON-11, so the `slow` fault shows MSG-TIMED-OUT in seconds (T-FLT-01 uses the same).
  const system = await startSystem({
    ports: process.env.SRIH_E2E_PORTS === "settings" ? "settings" : "free", profilePath: writeE2eBackendProfile(), provingWriteDoor: true,
    assistantHarness: { connectorVariables: { CON11_ATTEMPT_TIMEOUT_MS: "8000" } },
    // F-018: calendar matching stays off, as shipped, unless a capture run asks for it (data-model §3.1).
    calendarMatchingTestSwitch: process.env.SRIH_E2E_CALENDAR_MATCHING === "on",
  });
  // F-023: the local start runs F-014's internal-people sync only after a later directory pick-up, so until then most
  // hub users have no name. The risk review pictures must name them, so that run alone syncs first.
  // F-018: the capture pictures too, so a review names the user's colleagues as a system in use would.
  // F-033: a session is planned with a hub user as its participant, found by name, so the migration specs need the sync too.
  const migrationSpecs = process.argv.some((argument) => /migration-/.test(argument)) || process.env.MIGRATION_E2E === "on";
  // F-035: the activity feed names the colleague who made each change, so its specs sync first (`npm run test:e2e:activity`).
  // Naming an activity spec on the command line syncs too, as naming a migration spec does: without it a mention's
  // colleague has no internal person yet and the feed says "Hub user" where the answer key gives their name.
  const activitySpecs = process.env.SRIH_E2E_INTERNAL_PEOPLE === "on" || process.argv.some((argument) => /activity-/.test(argument));
  // F-031: a steward is chosen from the hub users the sync has named, so the data quality page specs sync first too.
  const dataQualitySpecs = process.argv.some((argument) => /data-quality-/.test(argument));
  const peopleSynced = process.env.RISK_SHOTS === "take" || Boolean(process.env.CAPTURE_SHOTS) || migrationSpecs || activitySpecs || dataQualitySpecs;
  if (peopleSynced) await system.runInternalPeopleSync();
  // Tells the specs that need the hub users' names whether this run made them.
  process.env.SRIH_E2E_PEOPLE_SYNCED = peopleSynced ? "on" : "off";
  // F-033: the S&E master spreadsheet in the network data steward's own drive, so the migration journey can load it first
  // (FS-MIG-04). The same table the pack's seed holds; the run's own copy, so a spec that changes it leaves the seed alone.
  const workbooks = system.notesWorkbooks.workbooks;
  workbooks.mock.placeTable(workbooks.runId, networkSteward().hubUserId, MASTER_WORKBOOK_PATH, masterWorkbookTable());
  process.env.SRIH_E2E_WEB_ORIGIN = system.addresses["web-app"];
  process.env.SRIH_E2E_IDENTITY_ORIGIN = system.addresses["identity-mock"];
  process.env.SRIH_E2E_CONTROL_URL = system.addresses["mock-control"];
  process.env.SRIH_E2E_CONTROL_CREDENTIAL = system.controlCredential;
  // F-013: the records mock's run, so the framework specs can set its fault modes (TS-10, TS-25).
  process.env.SRIH_E2E_RECORDS_RUN_ID = system.records.runId;
  process.env.SRIH_E2E_RECORDS_CREDENTIAL = system.records.controlCredential;
  // F-018: the mail mock's run, so the capture speed check can make mail slow (TS-45).
  process.env.SRIH_E2E_MAIL_RUN_ID = system.outlook.mail.runId;
  process.env.SRIH_E2E_MAIL_CREDENTIAL = system.mockRunCredential(system.outlook.mail.runId);
  // F-024: the documents mock's run, and the labels mock run, so the upload form spec can set the store's fault modes (T067).
  process.env.SRIH_E2E_DOCUMENTS_RUN_ID = system.documents.runId;
  process.env.SRIH_E2E_DOCUMENTS_CREDENTIAL = system.mockRunCredential(system.documents.runId);
  process.env.SRIH_E2E_LABELS_RUN_ID = system.labels.runId;
  process.env.SRIH_E2E_LABELS_CREDENTIAL = system.mockRunCredential(system.labels.runId);
  // F-028: the assistant mock's run and the hub administrator's token, so the pane specs can set a fault or switch AI off.
  process.env.SRIH_E2E_ASSISTANT_RUN_ID = system.assistant.runId;
  process.env.SRIH_E2E_ASSISTANT_CREDENTIAL = system.assistant.controlCredential;
  // F-027: the reports mock's run, so the dashboard speed check can make the reporting service slow (T063).
  process.env.SRIH_E2E_REPORTS_RUN_ID = system.reports.runId;
  process.env.SRIH_E2E_REPORTS_CREDENTIAL = system.reports.runCredential;
  process.env.SRIH_E2E_ADMIN_TOKEN = await system.tokenFor(ASSISTANT_TEST_USERS.hubAdministrator);
  process.env.SRIH_E2E_BFF_URL = system.addresses.backend ?? "";
  return () => system.stop();
}
