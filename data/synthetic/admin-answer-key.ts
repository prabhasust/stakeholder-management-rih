// F-034 T015 (FR-034, SYN-KEY-01, SYN-KEY-04, SYN-KEY-06, SYN-PRN-04, SYN-PRN-07; data-model section 11; contract
// specs/034-administration/contracts/admin-answer-key.schema.json): the answer key of the administration area, made
// before the items and never loaded into the hub (NFR-SEC-D07). It is the oracle the tests of T017 onward are checked
// against, so it is worked out here from the seed rows and the data-model's own tables. It does not import the hub's
// code. It uses the generator's own copy of the access rules (access-answer-key.ts), which is also not the hub's.
// Every entry names the seed items it is checked against and the tests that use it.
import { weekBounds } from "../../packages/canonical-model/weeks";
import { inventedUuid, type AdminFacts } from "./admin-items";
import { userMayAct } from "./access-answer-key";
import type { SeededHubUserEntry } from "./seeded-users";

type Row = Record<string, unknown>;

/** One row of the records seed, as the key reads it. */
export interface KeySeedRow { itemId: string; mockSeedForm: Row }

type Trace = { seedItemIds: string[]; testIds: string[] };
type ListName = "role" | "stakeholder-group" | "topic" | "category" | "organisation-type" | "organisation-status" | "interaction-type" | "status-rating" | "sentiment";

interface ListValue {
  id: string; code?: string; name: string; active: boolean; side?: string; order?: number; parent?: string | null;
  liveFromRelease?: string; internalOnly?: boolean; description?: string;
}

export interface AdminAnswerKey { packVersion: string; [part: string]: unknown }

export interface ElevationPeriodInput { inputId: string; submittedOffsetMinutes: number }

export interface AdminKeyInputs {
  packVersion: string;
  users: readonly SeededHubUserEntry[];
  facts: AdminFacts;
  rows: readonly KeySeedRow[];
  elevationInputs: readonly ElevationPeriodInput[];
}

const LISTS: readonly ListName[] = ["role", "stakeholder-group", "topic", "category", "organisation-type", "organisation-status", "interaction-type", "status-rating", "sentiment"];
// The two parent rows of the organisation lists (DEC-F014-05): they belong to no list, and the lists are their children.
const ORGANISATION_TYPE_PARENT = hubCategoryId(3001);
const ORGANISATION_STATUS_PARENT = hubCategoryId(3006);
const ORGANISATION_PARENTS = [ORGANISATION_TYPE_PARENT, ORGANISATION_STATUS_PARENT];
function hubCategoryId(number: number): string { return `5eed0010-0000-4000-8000-${String(number).padStart(12, "0")}`; }

const RELEASES = ["F", "MVP", "R2", "R3"];
const BUSINESS_ROLES = ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive"];
const SAMPLE_LIMIT = 25;

const text = (value: unknown): string => String(value ?? "");
const byName = (first: ListValue, second: ListValue) => first.name.localeCompare(second.name);
const byOrderThenName = (first: ListValue, second: ListValue) => (first.order ?? 0) - (second.order ?? 0) || first.name.localeCompare(second.name);

export function createAdminAnswerKey(inputs: AdminKeyInputs): AdminAnswerKey {
  const { packVersion, users, facts, rows, elevationInputs } = inputs;
  const setOf = (entitySet: string) => rows.filter((row) => row.mockSeedForm["@srih.entitySet"] === entitySet);
  const idsOf = (entries: readonly KeySeedRow[]) => entries.map((entry) => entry.itemId);

  // ---- referenceLists ----
  const valueOf = (form: Row, idColumn: string): ListValue => ({
    id: text(form[idColumn]), name: text(form.srih_name), active: form.srih_active !== false,
    ...(form._srih_parent_value !== undefined ? { parent: text(form._srih_parent_value) } : {}),
  });
  const listRows = (list: ListName): Array<{ entry: KeySeedRow; value: ListValue }> => {
    const make = (entitySet: string, idColumn: string, extra: (form: Row) => Partial<ListValue> = () => ({}), keep: (form: Row) => boolean = () => true) =>
      setOf(entitySet).filter((entry) => keep(entry.mockSeedForm)).map((entry) => ({ entry, value: { ...valueOf(entry.mockSeedForm, idColumn), ...extra(entry.mockSeedForm) } }));
    const parentOf = (form: Row) => text(form._srih_parent_value);
    switch (list) {
      case "role": return make("srih_roles", "srih_roleid", (form) => ({ side: text(form.srih_side), order: Number(form.srih_order ?? 0), description: text(form.srih_description) }));
      case "stakeholder-group": return make("srih_stakeholdergroups", "srih_stakeholdergroupid", (form) => ({ ...(RELEASES.includes(text(form.srih_livefromrelease)) ? { liveFromRelease: text(form.srih_livefromrelease) } : {}), description: text(form.srih_description) }));
      case "topic": return make("srih_topics", "srih_topicid");
      case "category": return make("srih_categories", "srih_categoryid", () => ({}), (form) => !ORGANISATION_PARENTS.includes(text(form.srih_categoryid)) && !ORGANISATION_PARENTS.includes(parentOf(form)));
      case "organisation-type": return make("srih_categories", "srih_categoryid", () => ({}), (form) => parentOf(form) === ORGANISATION_TYPE_PARENT);
      case "organisation-status": return make("srih_categories", "srih_categoryid", () => ({}), (form) => parentOf(form) === ORGANISATION_STATUS_PARENT);
      case "interaction-type": return make("srih_interactiontypes", "srih_interactiontypeid", (form) => ({ code: text(form.srih_code), internalOnly: form.srih_internalonly === true }));
      case "status-rating": return make("srih_ratingvalues", "srih_ratingvalueid", (form) => ({ code: text(form.srih_code), order: Number(form.srih_order) }), (form) => form.srih_scale === "status-rating");
      case "sentiment": return make("srih_ratingvalues", "srih_ratingvalueid", (form) => ({ code: text(form.srih_code), order: Number(form.srih_order) }), (form) => form.srih_scale === "sentiment");
    }
  };
  const orderedValues = (list: ListName, values: ListValue[]) => [...values].sort(list === "role" || list === "status-rating" || list === "sentiment" ? byOrderThenName : byName);
  const referenceLists = LISTS.map((list) => {
    const found = listRows(list);
    return { list, values: orderedValues(list, found.map((one) => one.value)), trace: { seedItemIds: idsOf(found.map((one) => one.entry)), testIds: ["T-AREF-01"] } };
  });

  // ---- scriptedChanges: the admin test script, as the seeded hub administrator ----
  const topicRetired = listRows("topic").find((one) => one.value.name === "Fleet and depot charging")!.value;
  const cooling = listRows("status-rating").find((one) => one.value.code === "cooling")!.value;
  const roleIdsInOrder = orderedValues("role", listRows("role").map((one) => one.value)).map((value) => value.id);
  const scriptedChanges = [
    { step: 1, operation: "addReferenceValue", target: "role", body: { name: "Delegate Liaison", side: "client" }, expected: "allowed" },
    { step: 2, operation: "addReferenceValue", target: "topic", body: { name: "neighbourhood BATTERIES" }, expected: "refused", expectedField: "name" },
    { step: 3, operation: "addReferenceValue", target: "topic", body: { name: "Grid resilience planning" }, expected: "allowed" },
    { step: 4, operation: "changeReferenceValue", target: `topic/${topicRetired.id}`, body: { active: false }, expected: "allowed" },
    { step: 5, operation: "changeReferenceValue", target: `topic/${topicRetired.id}`, body: { active: true }, expected: "allowed" },
    { step: 6, operation: "changeReferenceValue", target: `status-rating/${cooling.id}`, body: { active: true }, expected: "allowed" },
    { step: 7, operation: "reorderReferenceValues", target: "role", body: { values: [...roleIdsInOrder].reverse() }, expected: "allowed" },
    { step: 8, operation: "changeAdminSetting", target: "measure.target.captureRate", body: { value: 90 }, expected: "allowed" },
    { step: 9, operation: "changeAdminSetting", target: "measure.target.use", body: { value: 90 }, expected: "refused", expectedField: "value" },
    { step: 10, operation: "changeAdminSetting", target: "notification.default.riskEscalated", body: { value: "none" }, expected: "refused", expectedField: "value" },
    { step: 11, operation: "addManualMeasureResult", target: "six-week-question", body: { met: false, checkedOn: "2026-11-30", checkedBy: facts.checkedBy.displayName }, expected: "allowed" },
  ];

  // ---- pickLists: the active values a seeded engager gets, before and after each step that changes a list ----
  const asUser = facts.firstEngager;
  const pickOf = (list: ListName, values: ListValue[], side?: string) =>
    orderedValues(list, values.filter((value) => value.active && (side === undefined || value.side === side))).map((value) => ({ id: value.id, name: value.name }));
  const pickLists: Array<Record<string, unknown>> = [];
  const traceFor = (list: ListName): Trace => ({ seedItemIds: idsOf(listRows(list).map((one) => one.entry)), testIds: ["T-AREF-03"] });
  for (const list of LISTS) {
    const values = listRows(list).map((one) => one.value);
    if (list === "role") for (const side of ["stakeholder", "client"]) pickLists.push({ list, side, afterStep: 0, asUser, values: pickOf(list, values, side), trace: traceFor(list) });
    else pickLists.push({ list, afterStep: 0, asUser, values: pickOf(list, values), trace: traceFor(list) });
  }
  // After the steps: the role added (1) and the cooling status reinstated (6), the topic added (3) and the topic retired then reinstated (4, 5).
  const roleValues = listRows("role").map((one) => one.value);
  const addedRole: ListValue = { id: inventedUuid("f034-step-1-role"), name: "Delegate Liaison", active: true, side: "client", order: Math.max(...roleValues.map((value) => value.order ?? 0)) + 1 };
  pickLists.push({ list: "role", side: "client", afterStep: 1, asUser, values: pickOf("role", [...roleValues, addedRole], "client"), trace: traceFor("role") });
  const topicValues = listRows("topic").map((one) => one.value);
  const addedTopic: ListValue = { id: inventedUuid("f034-step-3-topic"), name: "Grid resilience planning", active: true };
  pickLists.push({ list: "topic", afterStep: 3, asUser, values: pickOf("topic", [...topicValues, addedTopic]), trace: traceFor("topic") });
  pickLists.push({ list: "topic", afterStep: 4, asUser, values: pickOf("topic", [...topicValues.map((value) => (value.id === topicRetired.id ? { ...value, active: false } : value)), addedTopic]), trace: traceFor("topic") });
  pickLists.push({ list: "topic", afterStep: 5, asUser, values: pickOf("topic", [...topicValues, addedTopic]), trace: traceFor("topic") });
  const ratingValues = listRows("status-rating").map((one) => one.value);
  pickLists.push({ list: "status-rating", afterStep: 6, asUser, values: pickOf("status-rating", ratingValues.map((value) => (value.id === cooling.id ? { ...value, active: true } : value))), trace: traceFor("status-rating") });

  // ---- retiredCarriers: the records and links that carry each retired value ----
  const carriersOf = (entitySet: string, test: (form: Row) => boolean) => setOf(entitySet).filter((entry) => test(entry.mockSeedForm)).map((entry) => entry.itemId);
  const retiredCarriers: Array<Record<string, unknown>> = [];
  for (const list of LISTS) {
    for (const { entry, value } of listRows(list).filter((one) => !one.value.active)) {
      const carriedBy: string[] = (() => {
        switch (list) {
          case "role": return carriersOf("srih_links", (form) => form._srih_role_value === value.id);
          case "stakeholder-group": return [...carriersOf("accounts", (form) => form._srih_group_value === value.id), ...carriersOf("contacts", (form) => form._srih_group_value === value.id)];
          case "topic": return carriersOf("srih_interactions", (form) => (Array.isArray(form["@srih.topics"]) ? (form["@srih.topics"] as string[]) : []).includes(value.id));
          case "category": return carriersOf("srih_issues", (form) => form._srih_category_value === value.id);
          case "organisation-type": return carriersOf("accounts", (form) => form.srih_organisationtype === value.id);
          case "interaction-type": return carriersOf("srih_interactions", (form) => form.srih_interactiontype === value.code);
          case "status-rating": return carriersOf("srih_assessments", (form) => form.srih_statusrating === value.code);
          default: return [];
        }
      })();
      // A retired value that nothing carries is not a carrier case (the register's own retired category list holds some).
      if (carriedBy.length > 0) retiredCarriers.push({ list, valueId: value.id, carriedBy: carriedBy.slice(0, 200), trace: { seedItemIds: [entry.itemId, ...carriedBy.slice(0, SAMPLE_LIMIT)], testIds: ["T-AREF-08"] } });
    }
  }

  // ---- codeCounts: records holding each code, archived records included (T-AMIG-01) ----
  const codeCounts: Array<Record<string, unknown>> = [];
  const countField = (field: string, entitySet: string, column: string, codes: readonly string[]) => {
    for (const code of codes) {
      // A planted fault fixture (FAULT-...) is a deliberate copy of a real row, so it is not a second holder of the code.
      const holders = setOf(entitySet).filter((entry) => !entry.itemId.startsWith("FAULT-") && entry.mockSeedForm[column] === code);
      codeCounts.push({ field, code, records: holders.length, trace: { seedItemIds: idsOf(holders).slice(0, SAMPLE_LIMIT), testIds: ["T-AMIG-01"] } });
    }
  };
  const codesOf = (list: ListName) => listRows(list).map((one) => one.value.code!);
  countField("interaction.interactionType", "srih_interactions", "srih_interactiontype", codesOf("interaction-type"));
  countField("interaction.sentiment", "srih_interactions", "srih_sentiment", codesOf("sentiment"));
  countField("assessment.sentiment", "srih_assessments", "srih_sentiment", codesOf("sentiment"));
  countField("assessment.statusRating", "srih_assessments", "srih_statusrating", codesOf("status-rating"));

  // ---- settings: each non-access key's start value and the values to refuse ----
  const settingRow = (key: string) => setOf("srih_settings").find((entry) => entry.mockSeedForm.srih_key === key);
  const NUMBER_REFUSED = ["0", "-1", "abc"];
  const CHANNEL_REFUSED = ["fax", "teams,email", ""];
  const settingPlan: Array<[string, unknown[]]> = [
    ["review.months.personAndOrganisation", [...NUMBER_REFUSED, "25"]],
    ["review.months.position", [...NUMBER_REFUSED, "25"]],
    ["stale.days", [...NUMBER_REFUSED, "366"]],
    ["commitment.reminders", ["[]", "[0,0]", "[91]", "[1,2,3,4,5,6]", "7"]],
    ["notification.default.commitmentDue", CHANNEL_REFUSED],
    ["notification.default.positionSubmitted", CHANNEL_REFUSED],
    ["notification.default.positionDecided", CHANNEL_REFUSED],
    ["notification.default.riskEscalated", [...CHANNEL_REFUSED, "none"]],
    ["notification.default.reviewOverdue", CHANNEL_REFUSED],
    ["notification.default.captureItemsWaiting", CHANNEL_REFUSED],
    ["notification.default.ownerChanged", CHANNEL_REFUSED],
    ["notification.digest.dayAndTime", [JSON.stringify({ day: "funday", time: "07:00" }), JSON.stringify({ day: "monday", time: "24:00" }), "monday 07:00"]],
    ["measure.target.captureRate", [...NUMBER_REFUSED, "101"]],
    ["measure.target.sixWeekQuestion", ["", "x".repeat(501)]],
    ["measure.target.briefingTime", [...NUMBER_REFUSED, "61"]],
    ["measure.target.commitments", [...NUMBER_REFUSED, "101"]],
    ["measure.target.aiTrust", [...NUMBER_REFUSED, "101"]],
    // DEC-F034-09: the use target stays at 100 until the product owner sets another in writing.
    ["measure.target.use", ["99", "0", "101"]],
    ["records.listPageSize", [...NUMBER_REFUSED, "101"]],
  ];
  const settings = settingPlan.map(([key, refusedValues]) => {
    const row = settingRow(key);
    if (!row) throw new Error(`admin-answer-key-no-setting ${key}`);
    return { key, startValue: row.mockSeedForm.srih_value, refusedValues, trace: { seedItemIds: [row.itemId], testIds: ["T-ASET-01"] } };
  });

  // ---- usageWeeks: offsets -2 and -1 from the items, and offset 0 after one pick-up run ----
  const aiCounts = (actions: Array<string | null>) => {
    const count = (wanted: string) => actions.filter((action) => action === wanted).length;
    return { made: actions.length, accepted: count("accepted"), edited: count("edited"), rejected: count("rejected"), acceptedIncludingEdited: count("accepted") + count("edited") };
  };
  // data-model 5.3: `aiSuggestions` counts every `ai-suggestion` row whose `time` is in the week (Canberra time), whichever
  // feature made it, so the key reads them from the records seed, not only from this feature's own items. F-015's decided
  // role suggestions are such rows (PACK-AIS-10013 is in week -1). A pending row has no `time` and is in no week.
  const suggestionsInWeek = (weekStart: string) => {
    const { from, to } = weekBounds(weekStart);
    return setOf("srih_aisuggestions").filter((entry) => {
      const time = entry.mockSeedForm.srih_time;
      if (typeof time !== "string") return false;
      const at = Date.parse(time);
      return at >= from.getTime() && at < to.getTime();
    });
  };
  const usageWeeks: Array<Record<string, unknown>> = facts.usageWeeks.map((week) => {
    const suggestions = suggestionsInWeek(week.weekStart);
    return {
      weekOffset: week.weekOffset,
      pilotUsers: week.pilotUsers.length, activeUsers: week.activeUsers.length,
      captures: week.captures.length, confirmations: week.captures.filter((capture) => capture.status === "confirmed").length,
      aiSuggestions: aiCounts(suggestions.map((entry) => (typeof entry.mockSeedForm.srih_action === "string" ? entry.mockSeedForm.srih_action : null))),
      trace: { seedItemIds: [...week.captures.map((capture) => capture.itemId), ...suggestions.map((entry) => entry.itemId)], testIds: ["T-AUSE-01"] },
    };
  });
  // Offset 0 holds no capture or AI row. Its M is every seeded user who holds a business role (the pick-up run writes one
  // `held-business-role` mark for each), and its N is the users named in `openedBy`, on a fresh start.
  const businessUsers = users.filter((user) => user.roles.some((role) => BUSINESS_ROLES.includes(role)));
  usageWeeks.push({
    weekOffset: 0, openedBy: facts.openedByAtStart, pilotUsers: businessUsers.length, activeUsers: facts.openedByAtStart.length, captures: 0, confirmations: 0,
    aiSuggestions: aiCounts([]), trace: { seedItemIds: [], testIds: ["T-AUSE-08"] },
  });

  // ---- measures: target, value and status, before and after the scripted target change and manual result ----
  const commitmentRows = setOf("srih_commitments").filter((entry) => entry.mockSeedForm.statecode !== 1 && ["open", "in-progress", "done", "overdue"].includes(text(entry.mockSeedForm.srih_status)));
  const complete = commitmentRows.filter((entry) => entry.mockSeedForm._srih_responsibleperson_value !== undefined && entry.mockSeedForm.srih_duedate !== undefined && entry.mockSeedForm.srih_duedate !== null);
  const commitmentPercent = Math.floor((complete.length * 100) / commitmentRows.length);
  const lastFull = facts.usageWeeks.find((week) => week.weekOffset === -1)!;
  const resultRow = (measure: string) => setOf("srih_measureresults").find((entry) => entry.mockSeedForm.srih_measure === measure)!;
  const sixWeek = resultRow("six-week-question");
  const permission = resultRow("ai-trust-permission-tests");
  const measureTrace = (ids: string[]): Trace => ({ seedItemIds: ids, testIds: ["T-AMEA-01"] });
  const use = lastFull.activeUsers.length === lastFull.pilotUsers.length && lastFull.pilotUsers.length > 0;
  const measures = [
    { afterStep: 0, id: "capture-rate", target: 80, value: { measuredBy: "F-018" }, status: "not-measured-yet", statusReason: "not-merged", trace: measureTrace([]) },
    { afterStep: 0, id: "six-week-question", target: "Answered with sources; checked as accurate", value: { met: sixWeek.mockSeedForm.srih_met, checkedOn: sixWeek.mockSeedForm.srih_checkedon }, status: "met", trace: measureTrace([sixWeek.itemId]) },
    { afterStep: 0, id: "briefing-time", target: 5, value: { measuredBy: "F-030" }, status: "not-measured-yet", statusReason: "not-merged", trace: measureTrace([]) },
    { afterStep: 0, id: "commitments", target: 100, value: { percent: commitmentPercent, counted: commitmentRows.length, complete: complete.length }, status: commitmentPercent >= 100 ? "met" : "not-met", trace: measureTrace([facts.migratedCommitment.itemId]) },
    { afterStep: 0, id: "ai-trust", target: 100, value: { aiLines: "not-measured", permissionTests: { met: permission.mockSeedForm.srih_met, checkedOn: permission.mockSeedForm.srih_checkedon } }, status: "not-measured-yet", statusReason: "not-merged", trace: measureTrace([permission.itemId]) },
    { afterStep: 0, id: "use", target: 100, value: { activeUsers: lastFull.activeUsers.length, pilotUsers: lastFull.pilotUsers.length, weekStart: lastFull.weekStart }, status: use ? "met" : "not-met", trace: measureTrace((facts.itemIdsByKind["weekly-activity"] ?? []).slice(0, SAMPLE_LIMIT)) },
    // After step 8 the capture-rate target is 90; after step 11 the six-week result is not met.
    { afterStep: 8, id: "capture-rate", target: 90, value: { measuredBy: "F-018" }, status: "not-measured-yet", statusReason: "not-merged", trace: measureTrace([]) },
    { afterStep: 11, id: "six-week-question", target: "Answered with sources; checked as accurate", value: { met: false, checkedOn: "2026-11-30" }, status: "not-met", trace: measureTrace([sixWeek.itemId]) },
  ];

  // ---- doorOutcomes and navigation: each seeded user against each F-034 door ----
  const DOORS: Array<{ operationId: string; action: "view" | "create" | "edit"; kind: string }> = [
    { operationId: "listAdminSettings", action: "edit", kind: "srih_settings" },
    { operationId: "changeAdminSetting", action: "edit", kind: "srih_settings" },
    { operationId: "readSetting", action: "view", kind: "srih_settings" },
    { operationId: "readUsageReport", action: "view", kind: "hub-totals" },
    { operationId: "readSuccessMeasures", action: "view", kind: "hub-totals" },
    { operationId: "addManualMeasureResult", action: "create", kind: "srih_measureresults" },
    { operationId: "listReferenceValues", action: "view", kind: "srih_roles" },
    { operationId: "addReferenceValue", action: "create", kind: "srih_roles" },
    { operationId: "changeReferenceValue", action: "edit", kind: "srih_roles" },
    { operationId: "reorderReferenceValues", action: "edit", kind: "srih_roles" },
  ];
  const doorOutcomes = users.flatMap((user) => DOORS.map((door) => {
    const allowed = userMayAct(user, door.action, door.kind, false);
    return { hubUserId: user.hubUserId, operationId: door.operationId, expected: allowed ? "allowed" : "refused", status: allowed ? 200 : 403, trace: { seedItemIds: [], testIds: ["T-AACC-01"] } };
  }));
  // ASSUMPTION: the access report is shown to a user who holds the report class view, as F-008's door decides (FR-035).
  const navigation = users.map((user) => ({
    hubUserId: user.hubUserId, admin: userMayAct(user, "edit", "srih_settings", false), accessReport: userMayAct(user, "view", "srih_accesslogentry", false),
    trace: { seedItemIds: [], testIds: ["T-ASHL-01"] },
  }));

  // ---- accessReportPeriods: minutes from 00:00 UTC on the run week's Monday (data-model 5.1a), as F-008's inputs carry them ----
  const idsBetween = (from: number, to: number) => elevationInputs.filter((input) => input.submittedOffsetMinutes >= from && input.submittedOffsetMinutes <= to).map((input) => input.inputId);
  const period = (fromOffsetMinutes: number, toOffsetMinutes: number, refusal?: "outside_retention" | "from_after_to") => ({
    fromOffsetMinutes, toOffsetMinutes, expectedRequestIds: refusal ? [] : idsBetween(fromOffsetMinutes, toOffsetMinutes),
    ...(refusal ? { expectedRefusal: refusal } : {}), trace: { seedItemIds: [], testIds: ["T-AREP-01"] },
  });
  const accessReportPeriods = [
    period(-20_000, -2_000), period(-3_500, -2_800), period(-1_000, -500),
    period(-2_000, -20_000, "from_after_to"), period(-5_000_000, -2_000, "outside_retention"),
  ];

  // ---- retiredRoleFilter (threat I-34-09) ----
  const hidden = facts.hiddenLink;
  const roleItem = setOf("srih_roles").find((entry) => entry.mockSeedForm.srih_roleid === hidden.roleId)!;
  const personItem = setOf("contacts").find((entry) => entry.mockSeedForm.contactid === hidden.personId)!;
  const retiredRoleFilter = [{
    personId: hidden.personId, roleId: hidden.roleId,
    outcomes: [{ hubUserId: facts.firstEngager, expected: "absent" }, { hubUserId: facts.secondEngager, expected: "offered" }],
    trace: { seedItemIds: [...hidden.itemIds, roleItem.itemId, personItem.itemId], testIds: ["T-AREF-12", "T-AREF-14"] },
  }];

  return {
    packVersion,
    seededUsers: users.map((user) => ({ hubUserId: user.hubUserId, roles: [...user.roles] })),
    referenceLists, scriptedChanges, pickLists, retiredCarriers, codeCounts, settings, usageWeeks, measures, doorOutcomes, navigation, accessReportPeriods, retiredRoleFilter,
    migratedLegacyCommitment: facts.migratedCommitment.itemId,
  };
}
