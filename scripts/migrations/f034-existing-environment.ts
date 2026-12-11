// F-034 T022 (FR-001, US1-s10; data-model section 2.4; ADR-F034-02): the migration of an existing environment to F-034's
// reference tables. It is a deployment step: a person runs it in a sandbox or a client environment; agents run it only
// with `--target mock`. It writes no F-006 log entry (the store's own audit records its writes) and it never writes an
// interaction or an assessment.
//
//   --step prepare   as the signed-in hub administrator, through CON-08: reads the two scale rows, the reminders row and
//                    F-016's `interaction.types`; if every one is as expected, makes the rating rows, the interaction type
//                    rows and the 14 new setting rows, and puts the reminders row in its stored form.
//   --step check     as the backend service identity, count-only: for each of the four coded fields, the records that hold
//                    any code and the records counted under a known code must be equal. No content or id is read.
//   --step archive   as the signed-in hub administrator, `--check-report <file>`: archives the two scale rows, but only on
//                    a passing check report, so there is one definition of each scale.
// A second run of any step changes nothing. A step that finds a row it does not expect stops before it writes anything.
//
// Targets: `mock` (an in-process records mock holding the pre-migration seed), `sandbox` (the UST test store: CON-08's
// own checks need CON08_SANDBOX_URL and a request limit, so an agent's environment is refused there) and `live`, which is
// always refused with an explicit error before any call (constitution P2; the factory refuses it too).
import { readFileSync } from "node:fs";
import { createRecordStoreConnector, readRecordStoreOptions } from "../../connectors/record-store";
import type { RecordStoreConnector } from "../../connectors/record-store/record-store-connector";
import { createServiceCallContext, type CallContext, type CountQuery, type ListQuery, type ServiceCallContext, type StoredRecord } from "../../connectors/record-store/port";
import { createRequestContext } from "../../connectors/shared/request-context";
import type { TableName } from "../../packages/canonical-model/types";
import { startMigrationMock } from "./mock-target";

// ----- what the steps work on -----

/** What a step is given: the connector, the hub administrator's context, and (for `check`) the service identity's. */
export interface MigrationTarget {
  connector: RecordStoreConnector;
  admin: CallContext;
  service?: ServiceCallContext;
}

/** The four coded fields of data-model section 2.4 item 6. */
const CODED_FIELDS = [
  { field: "interaction.interactionType", table: "interaction", name: "interactionType" },
  { field: "interaction.sentiment", table: "interaction", name: "sentiment" },
  { field: "assessment.sentiment", table: "assessment", name: "sentiment" },
  { field: "assessment.statusRating", table: "assessment", name: "statusRating" },
] as const satisfies ReadonlyArray<{ field: string; table: TableName; name: string }>;
type CodedField = typeof CODED_FIELDS[number]["field"];

/** Each scale's setting row, and the codes its names are matched to by position (data-model 2.4 item 2). */
const SCALES = [
  { key: "statusRating.scale", scale: "status-rating", codes: ["strong", "steady", "cooling", "at-risk"] },
  { key: "sentiment.scale", scale: "sentiment", codes: ["positive", "neutral", "negative"] },
] as const;

/** The six interaction types of FS-INT-01, with the names the screens use. */
const FS_INTERACTION_TYPES = [
  { code: "meeting", name: "Meeting" }, { code: "email", name: "Email" }, { code: "call", name: "Call" },
  { code: "briefing", name: "Briefing" }, { code: "workshop", name: "Workshop" }, { code: "informal", name: "Informal talk" },
] as const;

const INTERACTION_TYPES_KEY = "interaction.types";
const REMINDERS_KEY = "commitment.reminders";
/** F-021's stored form of FS 5.4's "7 days before, 1 day before, on the day, then weekly while overdue" (implementation-notes A-T015-01). */
const REMINDERS_STORED = JSON.stringify({ offsetsDays: [-7, -1, 0], overdueEveryDays: 7 });
const REMINDERS_PROSE = "7 days before, 1 day before, on the day, then weekly while overdue";

/**
 * The 14 setting rows F-034 adds, with their FS defaults (data-model section 4). The pack seeds the same values; a test
 * compares the two, so they cannot drift apart.
 */
export const NEW_SETTING_ROWS: ReadonlyArray<{ key: string; value: string; description: string }> = [
  { key: "notification.default.commitmentDue", value: "teams-and-email", description: "Commitment due soon or overdue (FS-NOT-01)" },
  { key: "notification.default.positionSubmitted", value: "teams", description: "Position submitted for approval (FS-NOT-02)" },
  { key: "notification.default.positionDecided", value: "teams", description: "Position approved or returned (FS-NOT-03)" },
  { key: "notification.default.riskEscalated", value: "teams-and-email", description: "Risk escalated (FS-NOT-04)" },
  { key: "notification.default.reviewOverdue", value: "weekly-digest", description: "Review overdue (FS-NOT-05)" },
  { key: "notification.default.captureItemsWaiting", value: "daily-teams-summary", description: "New capture items waiting (FS-NOT-06)" },
  { key: "notification.default.ownerChanged", value: "teams", description: "Relationship owner changed (FS-NOT-07)" },
  { key: "notification.digest.dayAndTime", value: JSON.stringify({ day: "monday", time: "07:00" }), description: "Weekly digest day and time (FS-DQ-05)" },
  { key: "measure.target.captureRate", value: "80", description: "Target: capture rate (FS 11, at least)" },
  { key: "measure.target.sixWeekQuestion", value: "Answered with sources; checked as accurate", description: "Target: six-week question (FS 11)" },
  { key: "measure.target.briefingTime", value: "5", description: "Target: briefing time in minutes (FS 11, under)" },
  { key: "measure.target.commitments", value: "100", description: "Target: commitments with owner and due date (FS 11)" },
  { key: "measure.target.aiTrust", value: "100", description: "Target: AI lines that carry a source (FS 11)" },
  { key: "measure.target.use", value: "100", description: "Target: pilot users active each week (FS 11, DEC-F034-09)" },
];

// ----- reports -----

export interface PrepareReport {
  step: "prepare";
  /** What this run made or changed, one text each; empty on a second run. */
  wrote: string[];
  /** Every known code of each coded field after the step: what `check` counts under. */
  codes: Array<{ field: CodedField; code: string }>;
}

export interface CheckReport {
  step: "check";
  passed: boolean;
  fields: Array<{ field: CodedField; total: number; sum: number; byCode: Record<string, number> }>;
  /** Why it did not pass: the field and the two totals, or that every total is zero. Never a record, an id or a value. */
  reason?: string;
}

export interface ArchiveReport { step: "archive"; archived: string[] }

/** A step that finds a row it does not expect: nothing was written. */
export class RowNotAsExpected extends Error {
  constructor(what: string) { super(`row not as expected: ${what}. Nothing was changed.`); }
}

// ----- store reads and writes, as the administrator -----

/** The text of a failed connector call, never a value from a record. */
function failed(operation: string, result: { error: { category: string } }): Error {
  return new Error(`${operation} failed in the record store (${result.error.category}). Nothing further was done.`);
}

async function listAll(target: MigrationTarget, table: TableName, query: ListQuery): Promise<StoredRecord[]> {
  const records: StoredRecord[] = [];
  let cursor: string | undefined;
  do {
    const page = await target.connector.listRecords(target.admin, table, { ...query, pageSize: 100, cursor });
    if (page.status !== "success") throw failed(`Reading ${table}`, page);
    records.push(...page.value.records);
    cursor = page.value.nextCursor;
  } while (cursor !== undefined);
  return records;
}

const settingRow = async (target: MigrationTarget, key: string, includeArchived = false): Promise<StoredRecord | undefined> =>
  (await listAll(target, "setting", { where: { key }, fields: ["key", "value"], includeArchived }))[0];

async function createRow(target: MigrationTarget, table: TableName, fields: Record<string, unknown>): Promise<void> {
  const made = await target.connector.createRecord(target.admin, table, fields);
  if (made.status !== "success") throw failed(`Creating a ${table} row`, made);
}

// ----- prepare -----

/** The names of a scale row: exactly as many comma-separated names as the scale has codes, or the row is not as expected. */
function namesOf(row: StoredRecord, codes: readonly string[], key: string): string[] {
  const names = String(row.value ?? "").split(",").map((name) => name.trim());
  if (names.length !== codes.length || names.some((name) => name === "")) throw new RowNotAsExpected(`${key} holds ${names.length} names, not ${codes.length}`);
  return names;
}

/** The reminders row in its stored form, or the text to write it as; a text that is none of the known forms is not as expected. */
function remindersToWrite(row: StoredRecord | undefined): string | undefined {
  if (row === undefined) throw new RowNotAsExpected(`${REMINDERS_KEY} has no row`);
  const text = String(row.value ?? "");
  if (text === REMINDERS_STORED) return undefined;
  const normalised = text.trim().replace(/\.$/, "").replace(/\s+/g, " ").toLowerCase();
  if (normalised === REMINDERS_PROSE) return REMINDERS_STORED;
  if (text.replace(/\s+/g, "") === "[7,1,0]") return REMINDERS_STORED;
  try {
    const parsed = JSON.parse(text) as { offsetsDays?: unknown; overdueEveryDays?: unknown };
    if (JSON.stringify(parsed.offsetsDays) === "[-7,-1,0]" && parsed.overdueEveryDays === 7) return undefined;
  } catch { /* not JSON: falls to the error below */ }
  throw new RowNotAsExpected(`${REMINDERS_KEY} is not the schedule of FS 5.4`);
}

/** F-016's types: the list the setting holds, or none when there is no row; a row that is not a list is not as expected. */
function typesOfSetting(row: StoredRecord | undefined): Array<{ code: string; name: string; internalOnly: boolean; active: boolean }> {
  if (row === undefined) return [];
  let list: unknown;
  try { list = JSON.parse(String(row.value ?? "")); } catch { throw new RowNotAsExpected(`${INTERACTION_TYPES_KEY} is not a list`); }
  if (!Array.isArray(list)) throw new RowNotAsExpected(`${INTERACTION_TYPES_KEY} is not a list`);
  return list.map((entry) => {
    if (typeof entry?.code !== "string" || typeof entry.name !== "string") throw new RowNotAsExpected(`${INTERACTION_TYPES_KEY} has an entry with no code or name`);
    return { code: entry.code, name: entry.name, internalOnly: entry.internalOnly === true, active: entry.active !== false };
  });
}

/**
 * Item 1 to 6 of the first step. Everything is read and checked before anything is written, so a row that is not as
 * expected leaves the store as it was. ASSUMPTION (T022): the types of F-016's setting `interaction.types` are the types the
 * environment already uses (FR-026), so each gets its row, a retired one such as `fax` included; the six FS-INT-01 types
 * fill in any the setting lacks. Without this a record holding a retired code would fail `check`.
 */
export async function prepare(target: MigrationTarget): Promise<PrepareReport> {
  const existingRatings = await listAll(target, "rating-value", { fields: ["scale", "code", "name", "order", "active"], includeArchived: true });
  const ratingPlans: Array<{ scale: string; code: string; name: string; order: number }> = [];
  for (const { key, scale, codes } of SCALES) {
    const row = await settingRow(target, key, true);
    const alreadyMade = existingRatings.some((rating) => rating.scale === scale);
    if (row === undefined) {
      if (!alreadyMade) throw new RowNotAsExpected(`${key} has no row and no ${scale} values exist`);
      continue;
    }
    const names = namesOf(row, codes, key);
    codes.forEach((code, index) => {
      if (!existingRatings.some((rating) => rating.scale === scale && rating.code === code)) ratingPlans.push({ scale, code, name: names[index], order: index + 1 });
    });
  }
  const remindersText = remindersToWrite(await settingRow(target, REMINDERS_KEY));
  const typeSetting = typesOfSetting(await settingRow(target, INTERACTION_TYPES_KEY));
  const existingTypes = await listAll(target, "interaction-type", { fields: ["code", "name", "internalOnly", "active"], includeArchived: true });
  const wantedTypes = [...typeSetting, ...FS_INTERACTION_TYPES.filter((type) => !typeSetting.some((entry) => entry.code === type.code))
    .map((type) => ({ ...type, internalOnly: false, active: true }))];
  const typePlans = wantedTypes.filter((type) => !existingTypes.some((row) => row.code === type.code));
  const haveKeys = new Set((await listAll(target, "setting", { whereIn: { field: "key", values: NEW_SETTING_ROWS.map((row) => row.key) }, fields: ["key"], includeArchived: true })).map((row) => String(row.key)));
  const settingPlans = NEW_SETTING_ROWS.filter((row) => !haveKeys.has(row.key));

  const wrote: string[] = [];
  for (const plan of ratingPlans) {
    await createRow(target, "rating-value", { scale: plan.scale, code: plan.code, name: plan.name, order: plan.order, active: true });
    wrote.push(`rating-value ${plan.scale} ${plan.code}`);
  }
  for (const plan of typePlans) {
    await createRow(target, "interaction-type", { code: plan.code, name: plan.name, internalOnly: plan.internalOnly, active: plan.active });
    wrote.push(`interaction-type ${plan.code}`);
  }
  for (const plan of settingPlans) {
    await createRow(target, "setting", plan);
    wrote.push(`setting ${plan.key}`);
  }
  if (remindersText !== undefined) {
    const row = (await settingRow(target, REMINDERS_KEY))!;
    const updated = await target.connector.updateRecord(target.admin, "setting", row.id, row.version, { value: remindersText });
    if (updated.status !== "success") throw failed("Changing the reminders row", updated);
    wrote.push(`setting ${REMINDERS_KEY}`);
  }

  const ratingRows = [...existingRatings.map((row) => ({ scale: String(row.scale), code: String(row.code) })), ...ratingPlans];
  const typeCodes = [...existingTypes.map((row) => String(row.code)), ...typePlans.map((plan) => plan.code)];
  const codesOf = (scale: string) => ratingRows.filter((row) => row.scale === scale).map((row) => row.code);
  return {
    step: "prepare", wrote,
    codes: [
      ...typeCodes.map((code) => ({ field: "interaction.interactionType" as const, code })),
      ...codesOf("sentiment").flatMap((code) => [{ field: "interaction.sentiment" as const, code }, { field: "assessment.sentiment" as const, code }]),
      ...codesOf("status-rating").map((code) => ({ field: "assessment.statusRating" as const, code })),
    ],
  };
}

// ----- check -----

export interface CheckOptions {
  /** For a test only: replaces every count (the case of a service identity without the column permission). */
  countOverride?: () => number;
}

/**
 * Item 6: counts only, as the backend service identity. For each coded field the number of records with the field set must
 * equal the sum of the records holding each known code, archived ones included. A total of zero everywhere does not pass:
 * a service identity without read permission on the secured columns counts zero twice and would match falsely (G3 item 3).
 */
export async function check(target: MigrationTarget, codes: ReadonlyArray<{ field: string; code: string }>, options: CheckOptions = {}): Promise<CheckReport> {
  if (target.service === undefined) throw new Error("The check step runs as the backend service identity, and none was given.");
  const { connector, service } = target;
  const count = async (table: TableName, query: CountQuery): Promise<number> => {
    if (options.countOverride !== undefined) return options.countOverride();
    const counted = await connector.countRecords(service, table, query);
    if (counted.status !== "success") throw failed(`Counting ${table}`, counted);
    return counted.value;
  };
  const fields: CheckReport["fields"] = [];
  for (const { field, table, name } of CODED_FIELDS) {
    const total = await count(table, { isSet: [name], includeArchived: true });
    const byCode: Record<string, number> = {};
    for (const code of new Set(codes.filter((entry) => entry.field === field).map((entry) => entry.code))) {
      byCode[code] = await count(table, { where: { [name]: code }, includeArchived: true });
    }
    fields.push({ field, total, sum: Object.values(byCode).reduce((first, second) => first + second, 0), byCode });
  }
  const mismatched = fields.filter((entry) => entry.total !== entry.sum);
  if (mismatched.length > 0) {
    return { step: "check", passed: false, fields, reason: mismatched.map((entry) => `${entry.field}: ${entry.total} records hold a code, ${entry.sum} are counted under a known code`).join("; ") };
  }
  if (fields.every((entry) => entry.total === 0)) {
    return { step: "check", passed: false, fields, reason: "every total is zero: confirm the service identity can read the secured columns before archiving" };
  }
  return { step: "check", passed: true, fields };
}

// ----- archive -----

/** Item 7: the two scale rows are archived, only on a passing check report. A row already archived is left alone. */
export async function archive(target: MigrationTarget, report: CheckReport | undefined): Promise<ArchiveReport> {
  if (report === undefined || report.step !== "check" || report.passed !== true) {
    throw new Error("The archive step needs a passing check report from the check step (--check-report). Nothing was archived.");
  }
  const archived: string[] = [];
  for (const { key } of SCALES) {
    const row = await settingRow(target, key);
    if (row === undefined) continue;
    const done = await target.connector.archiveRecord(target.admin, "setting", row.id, row.version);
    if (done.status !== "success") throw failed(`Archiving ${key}`, done);
    archived.push(key);
  }
  return { step: "archive", archived };
}

// ----- the command line -----

type Report = PrepareReport | CheckReport | ArchiveReport;

/** `--name value` pairs; a flag with no value is refused by the caller that needs it. */
function flagsOf(argv: readonly string[]): Map<string, string> {
  const flags = new Map<string, string>();
  for (let index = 0; index < argv.length; index += 2) flags.set(argv[index], argv[index + 1] ?? "");
  return flags;
}

const readReport = <Shape>(path: string): Shape => JSON.parse(readFileSync(path, "utf8")) as Shape;

/** A target a person runs: the connector from the CON08_* variables, and the identities' tokens from the environment, never printed. */
function sandboxTarget(env: Record<string, string | undefined>): MigrationTarget {
  // CON-08's own guard: sandbox mode needs CON08_SANDBOX_URL and a request limit, which an agent's environment does not have.
  const connector = createRecordStoreConnector({ ...readRecordStoreOptions(env, "developer"), mode: "sandbox" });
  const adminToken = env.F034_ADMIN_TOKEN;
  if (!adminToken) throw new Error("The sandbox target needs F034_ADMIN_TOKEN, the hub administrator's token.");
  const admin: CallContext = { identity: { kind: "signed-in", reference: "hub-administrator" }, userToken: adminToken, requestContext: createRequestContext() };
  const serviceToken = env.F034_SERVICE_TOKEN;
  const service = serviceToken ? createServiceCallContext("backend-service", serviceToken, createRequestContext()) : undefined;
  return { connector, admin, service };
}

/**
 * Runs one step. Throws for anything it will not do; the caller prints the message. `print` receives the report as JSON
 * (counts, codes and key names only). `--target mock` starts an in-process records mock holding the pre-migration seed.
 */
export async function main(argv: readonly string[], env: Record<string, string | undefined>, print: (line: string) => void = console.log): Promise<Report> {
  const flags = flagsOf(argv);
  const step = flags.get("--step");
  if (step !== "prepare" && step !== "check" && step !== "archive") throw new Error("--step must be prepare, check or archive.");
  const target = flags.get("--target");
  if (target !== "mock" && target !== "sandbox" && target !== "live") throw new Error("--target must be mock, sandbox or live.");
  if (target === "live") throw new Error("A live target is refused: this migration runs against the records mock, or in a sandbox or client environment by a person, never as a live connector.");
  const reportFile = flags.get("--check-report");
  if (step === "archive" && !reportFile) throw new Error("--step archive needs --check-report <file>, the report of a passing check step.");
  const prepareFile = flags.get("--prepare-report");
  if (step === "check" && !prepareFile) throw new Error("--step check needs --prepare-report <file>, the report of the prepare step, for the known codes.");

  const mock = target === "mock" ? await startMigrationMock() : undefined;
  try {
    const migrationTarget = mock?.target ?? sandboxTarget(env);
    const report: Report = step === "prepare" ? await prepare(migrationTarget)
      : step === "check" ? await check(migrationTarget, readReport<PrepareReport>(prepareFile!).codes)
        : await archive(migrationTarget, readReport<CheckReport>(reportFile!));
    print(JSON.stringify(report));
    return report;
  } finally {
    await mock?.close();
  }
}

// Run as a script: `npx tsx scripts/migrations/f034-existing-environment.ts --step prepare --target mock`.
if (process.argv[1]?.endsWith("f034-existing-environment.ts")) {
  main(process.argv.slice(2), process.env).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
