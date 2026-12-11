// F-034 T031 (FR-019 to FR-022; contracts/admin-bff.openapi.yaml readUsageReport; data-model section 5.3):
//   GET /api/v1/admin/usage[?week=YYYY-MM-DD]   the whole-hub figures of one week, for the hub administrator
// The caller is decided by F-006 on the virtual kind `hub-totals` (class `totals`, CR-01) as the signed-in user: the administrator
// may view it and nobody else may, so no role is named here. After that decision the figures are counted by the backend service
// identity with count-only queries (constitution P6): a number comes back and never a row, so the reply holds no person, no
// record id and no field, and no split by scope, sensitivity, organisation or person (FR-020). The week is the only filter.
// At most 8 counts are made for a page, under the budget of 12 (D-34-01).
import type { CountQuery } from "../../../../connectors/record-store/port";
import { decideAction, type RecordFacts } from "../../../../packages/access-model";
import type { TableName } from "../../../../packages/canonical-model/types";
import { addWeeks, weekBounds, weekStartOf } from "../../../../packages/canonical-model/weeks";
import { refuse } from "../access/access-logging-steps";
import { checkedQuery, problemOfRead } from "../api/risk-door-call";
import { problem, refused, unavailable } from "../api/register-write-doors";
import { createRegisterReader } from "../register/register-reads";
import type { AdminDoor } from "./admin-door-call";

/** How far back a week may be asked for. */
const MOST_WEEKS_BACK = 104;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;
const MONDAY = 1;

/** The facts F-006 decides on for the whole-hub figures: hub-wide and general, like a configuration row (CR-01). */
const HUB_TOTALS: RecordFacts = { table: "hub-totals", kindClass: "totals", scope: "hub-wide", sensitivity: "general", hasParent: false, isLink: false };

/** A date text that names a real Monday, or false. */
function isMonday(text: string): boolean {
  if (!DATE.test(text)) return false;
  const time = Date.parse(`${text}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === text && new Date(time).getUTCDay() === MONDAY;
}

const sundayOf = (monday: string): string => new Date(Date.parse(`${monday}T00:00:00Z`) + 6 * MILLISECONDS_PER_DAY).toISOString().slice(0, 10);

export const readUsageReportDoor: AdminDoor = async (services, call) => {
  const { values, refusal: queryRefusal } = checkedQuery(call.query, ["week"]);
  if (queryRefusal) return queryRefusal;
  const reader = createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
  if (!reader) return unavailable;
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfRead(reader, storeFailure, "many");
  const decision = decideAction(user, "view", HUB_TOTALS);
  if (!decision.allowed) {
    const logged = await refuse(reader.request, "readUsageReport", "view", "hub-totals", decision);
    return problem(logged.error.category === "log_unavailable" ? "log_unavailable" : "not_allowed");
  }

  const current = weekStartOf((services.now ?? (() => new Date()))());
  const earliest = addWeeks(current, -MOST_WEEKS_BACK);
  const week = values.week ?? current;
  if (!isMonday(week) || week > current || week < earliest) return refused("week");
  const countWhere = services.access.countWhere;
  if (countWhere === undefined) return unavailable;

  // The week as Canberra clock times for the capture and suggestion times, and as dates for the marks.
  const { from, to } = weekBounds(week);
  const inWeek = (field: string) => ({ field, from: from.toISOString(), to: to.toISOString() });
  const counts: ReadonlyArray<[TableName, CountQuery]> = [
    ["weekly-activity", { where: { mark: "held-business-role" }, range: { field: "weekStart", from: week, to: addWeeks(week, 1) } }],
    ["weekly-activity", { where: { mark: "opened" }, range: { field: "weekStart", from: week, to: addWeeks(week, 1) } }],
    ["capture-item", { range: inWeek("createdOn"), includeArchived: true }],
    ["capture-item", { where: { status: "confirmed" }, range: inWeek("modifiedOn") }],
    ["ai-suggestion", { range: inWeek("time") }],
    ["ai-suggestion", { where: { action: "accepted" }, range: inWeek("time") }],
    ["ai-suggestion", { where: { action: "edited" }, range: inWeek("time") }],
    ["ai-suggestion", { where: { action: "rejected" }, range: inWeek("time") }],
  ];
  const results = await Promise.all(counts.map(([table, query]) => countWhere(table, query, call.requestId)));
  const numbers: number[] = [];
  for (const result of results) {
    if (result.status !== "success") return problemOfRead(reader, result, "many");
    numbers.push(result.value);
  }
  const [pilotUsers, activeUsers, captures, confirmations, made, accepted, edited, rejected] = numbers;

  return {
    kind: "ok",
    body: {
      week: { start: week, end: sundayOf(week), timeZone: "Australia/Sydney" },
      currentWeek: current,
      earliestWeek: earliest,
      pilotUsers, activeUsers, captures, confirmations,
      aiSuggestions: { made, accepted, edited, rejected, acceptedIncludingEdited: accepted + edited },
      hasActivity: numbers.some((figure) => figure > 0),
    },
  };
};
