// F-034 T015 (FR-033, FR-034, SYN-PRN-04, SYN-PRN-07; data-model section 11): the records the administration area is
// tested on. Reference rows for the interaction types and the two rating scales, two parents of topics, the 14 new
// setting rows, two weeks of usage, one commitment with no due date that the pack says came from the old system, two
// manual measure results, and the hidden-link case of threat I-34-09. Every value is invented, and the same inputs
// always give the same items. Item ids are `PACK-ADM-nnnn`.
import { createHash } from "node:crypto";
import { addWeeks, weekStartOf } from "../../packages/canonical-model/weeks";
import { usageMarkIdOf } from "../../connectors/record-store/usage-mark";
import { hubDaysBeforeT, hubRowId, makeHubRecordItem, PLACEHOLDER_CLIENT_ROLE_ID, recordOwnerFor, referenceRowPlacement, type HubKind, type Placement } from "./hub-records";
import type { RecordPerson } from "./hub-records";
import type { PackItem } from "./types";

type Row = Record<string, unknown>;

const BUSINESS_ROLES = ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive"];
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;
const MILLISECONDS_PER_HOUR = 60 * 60 * 1000;

/** The row numbers of this feature's rows, clear of every earlier feature's (3001, 7001, 8001, 9001 to 9608 and the pack's own 100 up). */
const FIRST_ROW = 20001;

const byHubUserId = (first: RecordPerson, second: RecordPerson) => first.hubUserId.localeCompare(second.hubUserId);

/** A uuid made from a label by hashing, so the same label always gives the same id (the form of usage-mark.ts). */
export function inventedUuid(label: string): string {
  const hex = createHash("sha256").update(label).digest("hex");
  const variant = ((Number.parseInt(hex.slice(16, 18), 16) & 0x3f) | 0x80).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-${variant}${hex.slice(18, 20)}-${hex.slice(20, 32)}`;
}

// ---------------------------------------------------------------------------------------------
// What the answer key needs to know about the items

/** The two usage weeks of the pack: -2 and -1 whole weeks before the pack week, named by their Monday (data-model 5.1a). */
export interface UsageWeekFacts {
  weekOffset: -2 | -1;
  weekStart: string;
  /** Users with a `held-business-role` mark, and the subset with an `opened` mark. */
  pilotUsers: string[];
  activeUsers: string[];
  /** One entry per capture item made in the week: its status. */
  captures: Array<{ itemId: string; status: "new" | "confirmed" | "dismissed" }>;
  suggestions: Array<{ itemId: string; action: "accepted" | "edited" | "rejected" | null }>;
}

export interface AdminFacts {
  packWeek: string;
  usageWeeks: UsageWeekFacts[];
  /** The two engagers of the hidden-link case: the first cannot open the interaction, the second can. */
  firstEngager: string;
  secondEngager: string;
  hiddenLink: { personId: string; roleId: string; interactionId: string; linkId: string; itemIds: string[] };
  /** The hub administrator and the invented name of who checked the manual measure results. */
  checkedBy: { hubUserId: string; displayName: string };
  /** The users who open the hub in offset 0 of the usage figures. */
  openedByAtStart: string[];
  migratedCommitment: { itemId: string; rowId: string };
  /** The pack items of the new tables, by kind, so the key can name them. */
  itemIdsByKind: Record<string, string[]>;
}

export interface AdminLayout { items: PackItem[]; facts: AdminFacts }

// ---------------------------------------------------------------------------------------------
// The builder

interface AdminInputs {
  people: readonly RecordPerson[];
  /** Display names of the identity seed's users, by hub user id: the invented name of who checked is one of these. */
  displayNameOf: ReadonlyMap<string, string>;
}

const INTERACTION_TYPES: Array<{ code: string; name: string; internalOnly: boolean; active: boolean }> = [
  { code: "meeting", name: "Meeting", internalOnly: false, active: true },
  { code: "email", name: "Email", internalOnly: false, active: true },
  { code: "call", name: "Call", internalOnly: false, active: true },
  // DEC-F034-10: the pack sets `briefing` internal only.
  { code: "briefing", name: "Briefing", internalOnly: true, active: true },
  // F-016's setting `interaction.types` already makes `workshop` internal only, and its tests rely on it, so the row keeps it.
  { code: "workshop", name: "Workshop", internalOnly: true, active: true },
  // DEC-F034-COORD-10: `informal` stays active, as F-016's setting has it, so earlier features are untouched.
  { code: "informal", name: "Informal talk", internalOnly: false, active: true },
  // The retired interaction type (DEC-F034-COORD-10, data-model 11): F-016's setting already retires `fax`, and one
  // interaction carries it.
  { code: "fax", name: "Fax", internalOnly: false, active: false },
];

// `cooling` is retired: the scale case of data-model 11 reinstates it. No sentiment is retired.
const RATING_VALUES: Array<{ scale: "status-rating" | "sentiment"; code: string; name: string; active: boolean }> = [
  { scale: "status-rating", code: "strong", name: "Strong", active: true },
  { scale: "status-rating", code: "steady", name: "Steady", active: true },
  { scale: "status-rating", code: "cooling", name: "Cooling", active: false },
  { scale: "status-rating", code: "at-risk", name: "At risk", active: true },
  { scale: "sentiment", code: "positive", name: "Positive", active: true },
  { scale: "sentiment", code: "neutral", name: "Neutral", active: true },
  { scale: "sentiment", code: "negative", name: "Negative", active: true },
];

/** The 8 notification rows and the 6 target rows (data-model section 4), with their FS defaults. */
const NEW_SETTINGS: Array<[string, string, string]> = [
  ["notification.default.commitmentDue", "teams-and-email", "Commitment due soon or overdue (FS-NOT-01)"],
  ["notification.default.positionSubmitted", "teams", "Position submitted for approval (FS-NOT-02)"],
  ["notification.default.positionDecided", "teams", "Position approved or returned (FS-NOT-03)"],
  ["notification.default.riskEscalated", "teams-and-email", "Risk escalated (FS-NOT-04)"],
  ["notification.default.reviewOverdue", "weekly-digest", "Review overdue (FS-NOT-05)"],
  ["notification.default.captureItemsWaiting", "daily-teams-summary", "New capture items waiting (FS-NOT-06)"],
  ["notification.default.ownerChanged", "teams", "Relationship owner changed (FS-NOT-07)"],
  ["notification.digest.dayAndTime", JSON.stringify({ day: "monday", time: "07:00" }), "Weekly digest day and time (FS-DQ-05)"],
  ["measure.target.captureRate", "80", "Target: capture rate (FS 11, at least)"],
  ["measure.target.sixWeekQuestion", "Answered with sources; checked as accurate", "Target: six-week question (FS 11)"],
  ["measure.target.briefingTime", "5", "Target: briefing time in minutes (FS 11, under)"],
  ["measure.target.commitments", "100", "Target: commitments with owner and due date (FS 11)"],
  ["measure.target.aiTrust", "100", "Target: AI lines that carry a source (FS 11)"],
  ["measure.target.use", "100", "Target: pilot users active each week (FS 11, DEC-F034-09)"],
];

type CaptureStatus = "new" | "confirmed" | "dismissed";
type SuggestionAction = "accepted" | "edited" | "rejected" | null;

// The two usage weeks. Pilot users are named by their position in the sorted list of business users; the leaver is
// an invented id that is in no directory. Week -2: pilots 6 and 7 are not active, and the leaver is. Week -1: the
// leaver has gone, and pilots 2 and 7 are not active.
const PILOT_COUNT = 8;
const WEEK_PLAN: Array<{
  offset: -2 | -1; pilotIndexes: number[]; leaver: boolean; activeIndexes: number[];
  captures: CaptureStatus[]; suggestions: SuggestionAction[];
}> = [
  {
    offset: -2, pilotIndexes: [0, 1, 2, 3, 4, 5, 6, 7], leaver: true, activeIndexes: [0, 1, 2, 3, 4, 5],
    captures: ["new", "new", "confirmed", "confirmed", "dismissed"], suggestions: ["accepted", "accepted", "edited", "rejected"],
  },
  {
    offset: -1, pilotIndexes: [0, 1, 2, 3, 4, 5, 6, 7], leaver: false, activeIndexes: [0, 1, 3, 4, 5, 6],
    captures: ["new", "confirmed", "confirmed", "confirmed", "dismissed"], suggestions: ["accepted", "edited", "rejected", "rejected", null],
  },
];

/** A UTC instant `days` after the Monday and between 02:00 and 04:00, so a daylight-saving change never moves it (data-model 5.1a). */
function usageInstant(weekStart: string, days: number, slot: number): string {
  const minutes = (slot % 4) * 30;
  return new Date(Date.parse(`${weekStart}T00:00:00Z`) + days * MILLISECONDS_PER_DAY + 2 * MILLISECONDS_PER_HOUR + minutes * 60_000).toISOString();
}

/** The proposed values of a meeting saved to the inbox (F-018 ProposedFields): one hour from `startsAt`, no files, no marks. */
function savedMeetingFields(title: string, startsAt: string) {
  return {
    origin: "saved", title, interactionType: "meeting", occurredAt: startsAt,
    endsAt: new Date(Date.parse(startsAt) + MILLISECONDS_PER_HOUR).toISOString(), attachments: [], filesNotListed: 0, storedMarks: [],
  };
}

export function layoutAdmin(inputs: AdminInputs): AdminLayout {
  const { people, displayNameOf } = inputs;
  const items: PackItem[] = [];
  const itemIdsByKind: Record<string, string[]> = {};

  /** Adds one item, with its `PACK-ADM-nnnn` id, and says which kind it is. */
  function add(kind: HubKind, rowNumber: number, row: Row, placement: Placement, dataClass: PackItem["dataClass"]): PackItem {
    const made = makeHubRecordItem(kind, rowNumber, row, placement, dataClass);
    const item = { ...made, itemId: `PACK-ADM-${String(items.length + 1).padStart(4, "0")}` };
    items.push(item);
    (itemIdsByKind[kind] ??= []).push(item.itemId);
    return item;
  }

  const referenceOf = (number: number) => referenceRowPlacement(people, number);
  const rowId = hubRowId;

  // ---- The people the cases use ----
  const engagers = people.filter((person) => person.roles.includes("engager"));
  const firstEngager = [...engagers].filter((person) => person.scopes.length === 1 && person.scopes[0] === "network" && person.clearance.network === "general").sort(byHubUserId)[0];
  const secondEngager = [...engagers].filter((person) => person.scopes.length === 1 && person.scopes[0] === "network" && person.clearance.network === "restricted").sort(byHubUserId)[0];
  const administrator = [...people].filter((person) => person.roles.includes("hub_administrator")).sort(byHubUserId)[0];
  if (!firstEngager || !secondEngager || !administrator) throw new Error("admin-items-no-seeded-user");
  const checkerName = displayNameOf.get(administrator.hubUserId);
  if (!checkerName) throw new Error("admin-items-no-display-name");
  const pilots = people.filter((person) => person.roles.some((role) => BUSINESS_ROLES.includes(role))).sort(byHubUserId).slice(0, PILOT_COUNT);
  if (pilots.length < PILOT_COUNT) throw new Error("admin-items-too-few-pilots");
  const leaver = inventedUuid("f034-pilot-leaver");

  // ---- Topics: two parents with one child each (FR-033) ----
  const topics: Array<{ name: string; parent?: number }> = [
    { name: "Energy transition programs" }, { name: "Community and customers" },
    { name: "Gas appliance replacement", parent: 0 }, { name: "Neighbourhood batteries", parent: 1 },
  ];
  topics.forEach((topic, index) => {
    const row: Row = { srih_name: topic.name, srih_active: true };
    if (topic.parent !== undefined) row._srih_parent_value = rowId("topic", FIRST_ROW + topic.parent);
    add("topic", FIRST_ROW + index, row, referenceOf(10 + index), "general");
  });

  // ---- A retired role, carried only by the hidden link below ----
  const retiredRoleId = rowId("role", FIRST_ROW);
  add("role", FIRST_ROW, {
    srih_name: "Former Advisor", srih_side: "stakeholder", srih_description: "A role no longer offered; one link still carries it", srih_active: false, srih_order: 9,
  }, referenceOf(20), "general");

  // ---- Interaction types and rating values (CR-03) ----
  INTERACTION_TYPES.forEach((type, index) => {
    add("interaction-type", FIRST_ROW + index, {
      srih_code: type.code, srih_name: type.name, srih_internalonly: type.internalOnly, srih_active: type.active,
    }, referenceOf(30 + index), "general");
  });
  RATING_VALUES.forEach((value, index) => {
    const order = RATING_VALUES.filter((other, otherIndex) => other.scale === value.scale && otherIndex <= index).length;
    add("rating-value", FIRST_ROW + index, {
      srih_scale: value.scale, srih_code: value.code, srih_name: value.name, srih_order: order, srih_active: value.active,
    }, referenceOf(40 + index), "general");
  });

  // ---- The 14 new setting rows ----
  NEW_SETTINGS.forEach(([key, value, description], index) => {
    add("setting", FIRST_ROW + index, { srih_key: key, srih_value: value, srih_description: description }, referenceOf(50 + index), "general");
  });

  // ---- Two new assessments with the retired status `cooling`, dated before every other assessment ----
  const networkGeneral = { scope: "network", sensitivity: "general" as const };
  const ownerOf = (person: RecordPerson, dateOffset: number): Placement => ({ ...networkGeneral, responsiblePersonId: person.hubUserId, dateOffset });
  for (const index of [0, 1]) {
    add("assessment", FIRST_ROW + index, {
      _srih_stakeholder_value: rowId("person", 1), srih_statusrating: "cooling", srih_sentiment: "neutral", srih_power: 3, srih_proximity: 3,
      srih_interest: 3, srih_urgency: 2, srih_priorityscore: 3, srih_comment: `Synthetic assessment under a retired status ADM-${index + 1}.`,
      _srih_assessedby_value: secondEngager.hubUserId, srih_assessedon: hubDaysBeforeT(400 + index),
    }, ownerOf(secondEngager, -(400 + index)), "opinion");
  }

  // ---- An issue under the retired category "Legacy program" ----
  add("issue", FIRST_ROW, {
    srih_title: "Synthetic issue under a retired category ADM", srih_issuetype: "issue", srih_status: "open",
    srih_stateofplay: "Synthetic state of play ADM.", srih_description: "A synthetic issue that carries a retired category.",
    _srih_category_value: rowId("category", 7005), _srih_responsibleperson_value: recordOwnerFor("network", people).hubUserId,
  }, ownerOf(recordOwnerFor("network", people), -9), "sensitive");

  // ---- The hidden-link case (threat I-34-09): the person is general, the interaction is sensitive ----
  const interactionRowId = rowId("interaction", FIRST_ROW);
  const linkRowId = rowId("link", FIRST_ROW);
  const personRowId = rowId("person", 1);
  const sensitiveNetwork: Placement = { scope: "network", sensitivity: "sensitive", responsiblePersonId: secondEngager.hubUserId, dateOffset: -8 };
  const interaction = add("interaction", FIRST_ROW, {
    // A call, not a meeting: the six-week answer holds every meeting of the last 42 days with a government attendee, and
    // its source limit has a margin of exactly 10 that one more meeting would use up (assistant-six-week-answer.test.ts).
    srih_subject: "Synthetic precinct call ADM", srih_interactiontype: "call", srih_occurredat: hubDaysBeforeT(8),
    srih_sourcetype: "synthetic", srih_status: "confirmed", srih_summary: "Discussion of a synthetic precinct topic ADM.",
    srih_sentiment: "neutral", _srih_responsibleperson_value: secondEngager.hubUserId,
  }, sensitiveNetwork, "sensitive");
  const link = add("link", FIRST_ROW, {
    _srih_person_value: personRowId, _srih_artefact_value: interactionRowId, srih_linktype: "attendee", _srih_role_value: retiredRoleId,
    srih_rolesource: "user", srih_linkdate: hubDaysBeforeT(8).slice(0, 10),
  }, sensitiveNetwork, "general");

  // A confirmed interaction also needs an internal person (FS-DM-02): the network internal person, in the client-side role.
  add("link", FIRST_ROW + 1, {
    _srih_person_value: rowId("person", 7), _srih_artefact_value: interactionRowId, srih_linktype: "attendee", _srih_role_value: PLACEHOLDER_CLIENT_ROLE_ID,
    srih_rolesource: "user", srih_linkdate: hubDaysBeforeT(8).slice(0, 10),
  }, sensitiveNetwork, "general");

  // ---- The one commitment with no due date, marked as migrated (FS-MIG-01, FS-MIG-03) ----
  const migratedRow = rowId("commitment", FIRST_ROW);
  const migrated = add("commitment", FIRST_ROW, {
    srih_title: "Share the revised precinct timeline ADM", srih_madeby: "client", srih_description: "A commitment brought over from the old system with no due date.",
    srih_status: "open", _srih_responsibleperson_value: firstEngager.hubUserId,
  }, ownerOf(firstEngager, -20), "sensitive");
  items[items.indexOf(migrated)] = { ...migrated, migratedLegacy: true };

  // ---- Two weeks of usage ----
  const packWeek = weekStartOf(new Date(hubDaysBeforeT(0)));
  const usageWeeks: UsageWeekFacts[] = [];
  let usageNumber = 0;
  const hubWideGeneral = (dateOffset: number): Placement => ({ scope: "hub-wide", sensitivity: "general", responsiblePersonId: administrator.hubUserId, dateOffset });
  for (const plan of WEEK_PLAN) {
    const weekStart = addWeeks(packWeek, plan.offset);
    const pilotIds = [...plan.pilotIndexes.map((index) => pilots[index].hubUserId), ...(plan.leaver ? [leaver] : [])];
    const activeIds = [...plan.activeIndexes.map((index) => pilots[index].hubUserId), ...(plan.leaver ? [leaver] : [])];
    const weekOffsetDays = plan.offset * 7;
    for (const user of pilotIds) {
      const marks: Array<"held-business-role" | "opened"> = ["held-business-role", ...(activeIds.includes(user) ? ["opened" as const] : [])];
      for (const mark of marks) {
        usageNumber += 1;
        add("weekly-activity", FIRST_ROW + usageNumber, {
          srih_weeklyactivityid: usageMarkIdOf({ weekStart, user, mark }), srih_weekstart: weekStart, srih_user: user, srih_mark: mark,
        }, hubWideGeneral(weekOffsetDays), "general-personal");
      }
    }
    const captures = plan.captures.map((status, index) => {
      const createdon = usageInstant(weekStart, 1 + (index % 5), index);
      const item = add("capture-item", FIRST_ROW + usageWeeks.length * 10 + index, {
        srih_sourcetype: "calendar-event", srih_sourcereference: `ADM-CAP-${plan.offset}-${index + 1}`, srih_status: status,
        // A waiting item holds every proposed value a saved meeting holds (F-018 ProposedFields, fit-to-column.ts), or the
        // inbox cannot list it; the title is made by rule from the case id, with no prose.
        ...(status === "new" ? { srih_proposedsummaryandfields: JSON.stringify(savedMeetingFields(`ADM-CAP-${plan.offset}-${index + 1}`, createdon)) } : {}),
        _srih_user_value: (index % 2 === 0 ? firstEngager : secondEngager).hubUserId,
        ...(status === "confirmed" ? { _srih_interaction_value: rowId("interaction", 1) } : {}),
        createdon, modifiedon: status === "new" ? createdon : usageInstant(weekStart, 1 + (index % 5), index + 1),
      }, ownerOf(index % 2 === 0 ? firstEngager : secondEngager, weekOffsetDays), "general-personal");
      return { itemId: item.itemId, status };
    });
    const suggestions = plan.suggestions.map((action, index) => {
      const item = add("ai-suggestion", FIRST_ROW + usageWeeks.length * 10 + index, {
        srih_targetrecord: `srih_interactions(${rowId("interaction", 1)})`, srih_field: "srih_summary",
        srih_suggestedvalue: `ADM-SUGGESTION-${plan.offset}-${index + 1}`, srih_sources: `srih_interactions(${rowId("interaction", 1)})`,
        srih_action: action, _srih_user_value: (index % 2 === 0 ? firstEngager : secondEngager).hubUserId,
        srih_time: usageInstant(weekStart, 1 + (index % 5), index + 2),
        createdon: usageInstant(weekStart, 1 + (index % 5), index + 2), modifiedon: usageInstant(weekStart, 1 + (index % 5), index + 3),
      }, ownerOf(index % 2 === 0 ? firstEngager : secondEngager, weekOffsetDays), "general");
      return { itemId: item.itemId, action };
    });
    usageWeeks.push({ weekOffset: plan.offset, weekStart, pilotUsers: pilotIds, activeUsers: activeIds, captures, suggestions });
  }

  // ---- Two manual measure results, checked by an invented seeded user ----
  [
    { srih_measure: "six-week-question", srih_met: true, srih_checkedon: "2026-11-27", srih_note: "Checked against three sources." },
    { srih_measure: "ai-trust-permission-tests", srih_met: true, srih_checkedon: "2026-11-27", srih_note: "Permission tests passed." },
  ].forEach((result, index) => {
    add("measure-result", FIRST_ROW + index, { ...result, srih_checkedby: checkerName }, hubWideGeneral(-4), "general-personal");
  });

  return {
    items,
    facts: {
      packWeek,
      usageWeeks,
      firstEngager: firstEngager.hubUserId,
      secondEngager: secondEngager.hubUserId,
      hiddenLink: { personId: personRowId, roleId: retiredRoleId, interactionId: interactionRowId, linkId: linkRowId, itemIds: [link.itemId, interaction.itemId] },
      checkedBy: { hubUserId: administrator.hubUserId, displayName: checkerName },
      openedByAtStart: pilots.slice(0, 3).map((person) => person.hubUserId),
      migratedCommitment: { itemId: migrated.itemId, rowId: migratedRow },
      itemIdsByKind,
    },
  };
}

// ---------------------------------------------------------------------------------------------
// The records seed as an existing environment holds it before the F-034 migration (T021)

/** The tables a store has only after F-034, and the setting rows it adds: none of them is in an existing environment. */
const ADDED_BY_THE_MIGRATION: readonly string[] = ["interaction-type", "rating-value", "setting", "weekly-activity", "ai-suggestion", "measure-result"];

/**
 * The records seed without the rows the migration and the new tables add (the interaction type rows, the rating rows,
 * the 14 new setting rows, the usage marks, the AI suggestions and the measure results). The migration script is tested
 * on it: it must produce the reference rows and settings that the full seed holds. Everything else is as the seed has it.
 */
export function preMigrationSeedOf<Seed extends { records: Array<{ itemId: string }> }>(seed: Seed, adminItems: readonly PackItem[]): Seed {
  const added = new Set(adminItems.filter((item) => ADDED_BY_THE_MIGRATION.includes(item.hubRecord?.table ?? "")).map((item) => item.itemId));
  return { ...seed, records: seed.records.filter((record) => !added.has(record.itemId)) };
}
