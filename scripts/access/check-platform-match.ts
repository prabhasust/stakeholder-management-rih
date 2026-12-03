// Command: npm run check:access-platform -- --mode simulated | sandbox  (F-006 FR-037, FR-009, NFR-INT-11, SC-019;
// research R-14; quickstart section 5). Compares the hub's access settings with the platform setup they assume: the
// owning team per (scope, level), the column profile (hidden fields and the roles that hold it), and record owner =
// owning team. Each difference is reported by name.
// - `--mode simulated`: against the records mock's description and the owners it sets. A mock is a copy, so the
//   result is labelled early warning, never proof.
// - `--mode sandbox`: this script never calls a tenant. It refuses unless a person runs it at a terminal, and in both
//   cases prints "sandbox: not run": the sandbox check is done by a person with their own read-only access (R-14).
// Every run prints "sandbox: not run", so a simulated match is never shown as the sandbox pass (SC-019).
import { readFileSync } from "node:fs";
import { describeRecordStoreMock } from "../../mocks/record-store/description";
import { idColumnOf, scopeKeyOf, sensitivityKeyOf } from "../../mocks/record-store/columns";
import { createRecordStoreMock } from "../../mocks/record-store/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { settingsReadOfRows, type AccessSettingRow } from "../../services/bff/src/access/access-settings-reader";

export interface OwningTeam { groupId: string; scope: string; level: string }
/** One record's owner as the store sets it, with the (scope, level) that decides its owning team. */
export interface RecordOwner { recordId: string; scope: string; sensitivity: string; ownerId: string }

/** The parts of the hub's access settings the platform must match (data-model section 5). */
export interface HubAccessSettings { owningTeams: OwningTeam[]; hiddenFields: string[]; columnProfileRoles: string[] }

/** What the records mock says it sets up (its description), standing in for the platform in simulated mode. */
export interface PlatformDescription { owningTeams: OwningTeam[]; columnProfile: { securedFields: string[]; holderRoles: string[] } }

export interface PlatformSources { hubSettings: HubAccessSettings; mockDescription: PlatformDescription; recordOwners: RecordOwner[] }

export interface OwnerMismatch { recordId: string; ownerId: string; owningTeamId: string }
export interface OwnerCheck { mismatches: OwnerMismatch[]; notCovered: string[] }

export interface RunOptions {
  loadSources?: () => Promise<PlatformSources>;
  write?: (text: string) => void;
  /** Whether a person runs the command at a terminal; the sandbox mode refuses otherwise. */
  isRunByPerson?: () => boolean;
}

const USAGE = "usage: npm run check:access-platform -- --mode simulated | sandbox\n";
const EXIT_CODES = { match: 0, differences: 1, sandboxNotRun: 2, usage: 64 } as const;
const SANDBOX_NOT_RUN = "sandbox: not run";
const TEAM_SCOPES = ["network", "retail-facing"];
/** No placeholder id: a record whose (scope, level) has no owning team in the settings is reported against "none". */
const NO_TEAM = "none";
const RECORDS_SEED_PATH = "data/synthetic/seeds/sys-006.json";

/**
 * Record owner = owning team (FR-009): each `network` or `retail-facing` record's owner must be the group the settings
 * name for its (scope, level). Records in `hub-wide` or `network-and-retail-facing` have no owner rule in this feature
 * (data-model section 10, an open item), so they are listed as not covered rather than passed.
 */
export function findOwnerMismatches(records: readonly RecordOwner[], teams: readonly OwningTeam[]): OwnerCheck {
  const mismatches: OwnerMismatch[] = [];
  const notCovered: string[] = [];
  for (const record of records) {
    if (!TEAM_SCOPES.includes(record.scope)) {
      notCovered.push(record.recordId);
      continue;
    }
    const owningTeamId = teams.find((team) => team.scope === record.scope && team.level === record.sensitivity)?.groupId ?? NO_TEAM;
    if (record.ownerId !== owningTeamId) mismatches.push({ recordId: record.recordId, ownerId: record.ownerId, owningTeamId });
  }
  return { mismatches, notCovered };
}

// The values one side holds and the other does not, each named, in both directions.
function namedDifferences(label: string, hubValues: readonly string[], platformValues: readonly string[]): string[] {
  const onlyInHub = hubValues.filter((value) => !platformValues.includes(value)).map((value) => `${label} ${value} is in the hub settings but not in the records mock`);
  const onlyInPlatform = platformValues.filter((value) => !hubValues.includes(value)).map((value) => `${label} ${value} is in the records mock but not in the hub settings`);
  return [...onlyInHub, ...onlyInPlatform];
}

const teamName = (team: OwningTeam): string => `${team.scope}/${team.level} (${team.groupId})`;

/** Every difference between the hub settings and the platform description, each named. */
export function findDifferences(sources: PlatformSources): string[] {
  const { hubSettings, mockDescription, recordOwners } = sources;
  const owners = findOwnerMismatches(recordOwners, hubSettings.owningTeams).mismatches
    .map((mismatch) => `record ${mismatch.recordId} is owned by ${mismatch.ownerId}, not by its owning team ${mismatch.owningTeamId}`);
  return [
    ...namedDifferences("owning team", hubSettings.owningTeams.map(teamName), mockDescription.owningTeams.map(teamName)),
    ...namedDifferences("hidden field", hubSettings.hiddenFields, mockDescription.columnProfile.securedFields),
    ...namedDifferences("column profile role", hubSettings.columnProfileRoles, mockDescription.columnProfile.holderRoles),
    ...owners,
  ];
}

interface SeedRecords { records: Array<{ mockSeedForm: Record<string, unknown> }> }

// The hub's own reading of the seeded setting rows (the BFF's reader and checkSettings), so the hub side is the hub's.
function hubSettingsOf(seed: SeedRecords): HubAccessSettings {
  const rows: AccessSettingRow[] = seed.records.map((record) => record.mockSeedForm)
    .filter((form) => form["@srih.entitySet"] === "srih_settings")
    .map((form) => ({ id: String(form.srih_settingid), version: "1", key: String(form.srih_key), valueText: form.srih_value }));
  const read = settingsReadOfRows(rows);
  if (read.kind !== "complete") throw new Error(`The seeded access settings are unusable: ${read.problems.map((problem) => problem.key).join(", ")}`);
  const { settings } = read;
  return {
    owningTeams: settings["identity.hubGroupClearances"].map((team) => ({ ...team })),
    hiddenFields: [...settings["access.hiddenFields"]],
    columnProfileRoles: [...settings["access.columnProfileRoles"]],
  };
}

// The owner the records mock sets on each seeded record, read from one in-process run (no port is opened).
function recordOwnersOf(seed: SeedRecords): RecordOwner[] {
  const mock = createRecordStoreMock({ manager: new MockRunManager() });
  const { runId } = mock.createRun("SEED-USER-004");
  const entitySets = [...new Set(seed.records.map((record) => record.mockSeedForm["@srih.entitySet"]))]
    .filter((entitySet): entitySet is string => typeof entitySet === "string");
  return entitySets.flatMap((entitySet) => mock.readRows(runId, entitySet).map((row) => ({
    recordId: String(row[idColumnOf(entitySet)]),
    scope: scopeKeyOf(row.srih_scope) ?? "",
    sensitivity: sensitivityKeyOf(row.srih_sensitivity) ?? "",
    ownerId: String(row._ownerid_value),
  })));
}

/** The hub settings, the records mock's description and the owners it sets, for simulated mode. */
export async function loadSimulatedSources(): Promise<PlatformSources> {
  const seed = JSON.parse(readFileSync(RECORDS_SEED_PATH, "utf8")) as SeedRecords;
  const description = describeRecordStoreMock();
  return {
    hubSettings: hubSettingsOf(seed),
    mockDescription: { owningTeams: description.owningTeams, columnProfile: description.columnProfile },
    recordOwners: recordOwnersOf(seed),
  };
}

function sandboxReport(isRunByPerson: boolean): string {
  const reason = isRunByPerson
    ? "this script calls no tenant. Compare the Dataverse business units, teams, column security profiles and the Conditional Access policy with the hub settings using your own read-only access (research R-14), and record the result."
    : "refused: the sandbox check is run by a person at a terminal, never by an agent or a pipeline.";
  return `${SANDBOX_NOT_RUN} (${reason})\n`;
}

async function simulatedReport(sources: PlatformSources): Promise<{ text: string; exitCode: number }> {
  const differences = findDifferences(sources);
  const notCovered = findOwnerMismatches(sources.recordOwners, sources.hubSettings.owningTeams).notCovered.length;
  const lines = [
    "platform match, simulated: early warning only; a mock is a copy of the platform, never proof (NFR-INT-11)",
    ...differences.map((difference) => `difference: ${difference}`),
    `not covered: ${notCovered} records in hub-wide or network-and-retail-facing (no owner rule in this feature; open item)`,
    differences.length === 0 ? "result: no difference against the mocks" : `result: ${differences.length} differences against the mocks`,
    SANDBOX_NOT_RUN,
  ];
  return { text: `${lines.join("\n")}\n`, exitCode: differences.length === 0 ? EXIT_CODES.match : EXIT_CODES.differences };
}

const isAtTerminal = (): boolean => process.stdin.isTTY === true && process.stdout.isTTY === true;

/** Runs the command and returns its exit code: 0 no difference, 1 differences, 2 sandbox not run, 64 usage. */
export async function runPlatformMatch(args: readonly string[], options: RunOptions = {}): Promise<number> {
  const write = options.write ?? ((text: string) => { process.stdout.write(text); });
  const modeAt = args.indexOf("--mode");
  const mode = modeAt >= 0 ? args[modeAt + 1] : undefined;
  if (mode === "sandbox") {
    // Read nothing and call nothing: the sandbox result can only come from a person (SC-019).
    write(sandboxReport((options.isRunByPerson ?? isAtTerminal)()));
    return EXIT_CODES.sandboxNotRun;
  }
  if (mode !== "simulated") {
    write(USAGE);
    return EXIT_CODES.usage;
  }
  const report = await simulatedReport(await (options.loadSources ?? loadSimulatedSources)());
  write(report.text);
  return report.exitCode;
}

if (process.argv[1]?.endsWith("check-platform-match.ts")) {
  void runPlatformMatch(process.argv.slice(2)).then((exitCode) => process.exit(exitCode));
}
