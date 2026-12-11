// F-034 T034 (FR-023 to FR-028; contracts/admin-bff.openapi.yaml readSuccessMeasures; data-model section 6):
//   GET /api/v1/admin/success-measures   the six FS section 11 measures against their targets, for the hub administrator
// The caller is decided by F-006 on the virtual kind `hub-totals` (class `totals`, CR-01) as the signed-in user, like the usage
// report. The figures are counted by the backend service identity with count-only queries (constitution P6), 4 counts for a page
// against the budget of 12 (D-34-01). The targets are the `measure.target.*` settings and the manual results are
// `srih_measureresult` rows, both read as the signed-in user. The status rules are in measure-rules.ts.
import type { CountQuery } from "../../../../connectors/record-store/port";
import { decideAction, type RecordFacts } from "../../../../packages/access-model";
import { addWeeks, weekStartOf } from "../../../../packages/canonical-model/weeks";
import { definitionOf, readStoredSetting } from "../../../../packages/settings-catalogue";
import { refuse } from "../access/access-logging-steps";
import { problem, unavailable } from "../api/register-write-doors";
import { checkedQuery, problemOfRead } from "../api/risk-door-call";
import { createRegisterReader, type RegisterReader } from "../register/register-reads";
import type { AdminDoor, AdminDoorOutcome, AdminDoorServices } from "./admin-door-call";
import {
  aiTrustMeasure, commitmentsMeasure, latestResultOf, manualResultMeasure, useMeasure, type MeasureOutcome, type StoredMeasureResult,
} from "./measure-rules";

/** The facts F-006 decides on for whole-hub figures: hub-wide and general, like a configuration row (CR-01). */
export const HUB_TOTALS: RecordFacts = { table: "hub-totals", kindClass: "totals", scope: "hub-wide", sensitivity: "general", hasParent: false, isLink: false };

/** The commitments the measure counts: not archived, and open, in progress or done (data-model section 6, R-09). */
const COUNTED_STATUSES = ["open", "in-progress", "done"];
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

type MeasureId = "capture-rate" | "six-week-question" | "briefing-time" | "commitments" | "ai-trust" | "use";
const MEASURES: ReadonlyArray<{ id: MeasureId; whereMeasured: string; targetKey: string }> = [
  { id: "capture-rate", whereMeasured: "FS-CAP-10", targetKey: "measure.target.captureRate" },
  { id: "six-week-question", whereMeasured: "FS-ASK-01", targetKey: "measure.target.sixWeekQuestion" },
  { id: "briefing-time", whereMeasured: "FS-BRF-01", targetKey: "measure.target.briefingTime" },
  { id: "commitments", whereMeasured: "FS-COM-01", targetKey: "measure.target.commitments" },
  { id: "ai-trust", whereMeasured: "FS-ACC-06", targetKey: "measure.target.aiTrust" },
  { id: "use", whereMeasured: "FS-ADM-03", targetKey: "measure.target.use" },
];

/** The features that will measure a measure that is not built yet (their published definition does not exist here). */
const NOT_MERGED: Partial<Record<MeasureId, string>> = { "capture-rate": "F-018", "briefing-time": "F-030" };

type TargetView = { settingKey: string; kind: "percentage" | "minutes" | "fixed-text"; number?: number; text?: string };

/** A target as the contract shows it, from the stored setting. Undefined when the row cannot be read. */
function targetOf(targetKey: string, rows: ReadonlyMap<string, string>): TargetView | undefined {
  const definition = definitionOf(targetKey);
  const text = rows.get(targetKey);
  if (definition === undefined || text === undefined) return undefined;
  const read = readStoredSetting(definition, text);
  if (!read.ok) return undefined;
  const kind = definition.kind as TargetView["kind"];
  return kind === "fixed-text" ? { settingKey: targetKey, kind, text: String(read.value) } : { settingKey: targetKey, kind, number: Number(read.value) };
}

const sundayOf = (monday: string): string => new Date(Date.parse(`${monday}T00:00:00Z`) + 6 * MILLISECONDS_PER_DAY).toISOString().slice(0, 10);

/** Every stored manual result, newest rules in measure-rules.ts. A read the store could not answer is a failure to report. */
async function storedResults(reader: RegisterReader) {
  const read = await reader.listAll("measure-result", { fields: ["measure", "met", "checkedOn", "checkedBy", "note", "createdOn"] });
  if (!read.ok) return { ok: false, failure: read.failure } as const;
  const results = read.value.rows.map((row): StoredMeasureResult => ({
    id: row.id, measure: row.measure as StoredMeasureResult["measure"], met: row.met === true, checkedOn: String(row.checkedOn),
    checkedBy: String(row.checkedBy), ...(typeof row.note === "string" ? { note: row.note } : {}), createdOn: String(row.createdOn ?? ""),
  }));
  return { ok: true, results } as const;
}

/** The latest result of each manual measure. */
const latestOf = (results: readonly StoredMeasureResult[], measure: StoredMeasureResult["measure"]) =>
  latestResultOf(results.filter((result) => result.measure === measure));

export const readSuccessMeasuresDoor: AdminDoor = async (services: AdminDoorServices, call): Promise<AdminDoorOutcome> => {
  const { refusal: queryRefusal } = checkedQuery(call.query, []);
  if (queryRefusal) return queryRefusal;
  const reader = createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
  if (!reader) return unavailable;
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfRead(reader, storeFailure, "many");
  const decision = decideAction(user, "view", HUB_TOTALS);
  if (!decision.allowed) {
    const logged = await refuse(reader.request, "readSuccessMeasures", "view", "hub-totals", decision);
    return problem(logged.error.category === "log_unavailable" ? "log_unavailable" : "not_allowed");
  }
  const countWhere = services.access.countWhere;
  if (countWhere === undefined) return unavailable;

  const settings = await reader.listAll("setting", { fields: ["key", "value"] });
  if (!settings.ok) return problemOfRead(reader, settings.failure, "many");
  const settingText = new Map(settings.value.rows.map((row) => [String(row.key), typeof row.value === "string" ? row.value : ""]));
  const stored = await storedResults(reader);
  if (!stored.ok) return problemOfRead(reader, stored.failure, "many");

  // The last full week, for Use; the counts are whole-hub and count-only.
  const lastFullWeek = addWeeks(weekStartOf((services.now ?? (() => new Date()))()), -1);
  const week = { field: "weekStart", from: lastFullWeek, to: addWeeks(lastFullWeek, 1) };
  const counted: CountQuery = { whereIn: { field: "status", values: COUNTED_STATUSES } };
  const queries = [
    countWhere("commitment", counted, call.requestId),
    countWhere("commitment", { ...counted, isSet: ["responsiblePerson", "dueDate"] }, call.requestId),
    countWhere("weekly-activity", { where: { mark: "held-business-role" }, range: week }, call.requestId),
    countWhere("weekly-activity", { where: { mark: "opened" }, range: week }, call.requestId),
  ];
  const answers = await Promise.all(queries);
  const numbers: number[] = [];
  for (const answer of answers) {
    if (answer.status !== "success") return problemOfRead(reader, answer, "many");
    numbers.push(answer.value);
  }
  const [commitmentsCounted, commitmentsComplete, pilotUsers, activeUsers] = numbers;

  const measures = [];
  for (const { id, whereMeasured, targetKey } of MEASURES) {
    const target = targetOf(targetKey, settingText);
    // A target that cannot be read gives no status that could be trusted: the page fails rather than guess (fail closed).
    if (target === undefined) return unavailable;
    const targetNumber = target.number ?? 0;
    let outcome: MeasureOutcome & { parts?: unknown[] };
    if (id === "capture-rate" || id === "briefing-time") outcome = { status: "not-measured-yet", statusReason: "not-merged", measuredBy: [NOT_MERGED[id]!] };
    else if (id === "six-week-question") outcome = manualResultMeasure(latestOf(stored.results, "six-week-question"));
    else if (id === "commitments") outcome = commitmentsMeasure({ counted: commitmentsCounted, complete: commitmentsComplete }, targetNumber);
    else if (id === "ai-trust") outcome = aiTrustMeasure(latestOf(stored.results, "ai-trust-permission-tests"));
    else outcome = { ...useMeasure({ activeUsers, pilotUsers }, targetNumber), periodFrom: lastFullWeek, periodTo: sundayOf(lastFullWeek) };
    measures.push({ id, whereMeasured, target, ...outcome });
  }
  return { kind: "ok", body: { measures } };
};
