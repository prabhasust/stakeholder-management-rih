// F-045 (FR-018, FR-019, FR-022; data-model section 9): the cases of FR-022 and the new pack items they need, worked out before
// any item is built. The answer key (policy-watch-answer-key.ts) and the items (policy-watch-items.ts) are both made from this
// one plan, so they cannot disagree. Everything new is built from existing pack items, organisations and the fixed templates
// (FR-020): no AI writes any text.
import { hubDaysBeforeT, hubRowId, makeHubRecordItem, POLICY_SETTER_ROLE_ID, recordOwnerFor, type Placement } from "./hub-records";
import { namesWithNoPeople, peopleUnder, recordsModelOf, suggestionsFor, unitsUnder, type RecordsModel } from "./policy-watch-model";
import type { PlannedConsultation, PlannedItem, PlannedPolicyItem, PlannedSubmission } from "./public-sources-plan";
import type { OrganisationReference } from "./register-items";
import type { SeededHubUserEntry } from "./seeded-users";
import type { PackItem, Sensitivity } from "./types";

/** The 19 cases of FR-022, in FR-022 order. They are the answer-key schema's own list (contracts/policy-watch-answer-key.schema.json). */
export const POLICY_WATCH_CASE_IDS = [
  "org-with-people-and-open-issue", "b4-consultation-suggested-issue", "policy-publish-consultation", "org-with-no-people", "people-only-closed-issues",
  "issue-above-clearance", "retail-facing-same-organisation", "no-access-users", "q4-actors-and-read-only", "rejection-hides-for-everyone",
  "added-after-storing", "wrong-form-receipt-ids", "admin-adds-other-source", "consultation-closes-during-run", "receipt-recorded-unknown-other",
  "receipt-status-changes-between-openings", "concurrent-decision", "portal-fault-modes-on-open", "feeds-fault-fixtures-and-modes",
] as const;
export type PolicyWatchCaseId = (typeof POLICY_WATCH_CASE_IDS)[number];

/** The cases of the list that `produced` does not name. A test uses this to fail when a case is missing (US5-1). */
export const missingCaseIds = (produced: readonly string[]): PolicyWatchCaseId[] => POLICY_WATCH_CASE_IDS.filter((id) => !produced.includes(id));

export interface PolicyWatchTemplates {
  policyItemTitles: string[];
  consultationTitles: string[];
  questions: string[];
  paperTitles: string[];
  issueTitles: string[];
  submissionTexts: string[];
  wrongFormReceiptInputs: string[];
  unknownReceiptId: string;
  otherSourcePlaceholder: string;
}

export interface PolicyWatchInputs {
  /** Every pack item built before F-045's, in pack order: the records the suggestion rule reads and the F-037 items it reuses. */
  items: readonly PackItem[];
  organisations: readonly OrganisationReference[];
  users: readonly SeededHubUserEntry[];
  templates: PolicyWatchTemplates;
}

/** The seeded users who test the cases, found by role, scope and clearance in identity-seed order (never named by hand). */
export interface PolicyWatchCohort {
  lead: SeededHubUserEntry;
  steward: SeededHubUserEntry;
  executive: SeededHubUserEntry;
  clearedEngager: SeededHubUserEntry;
  generalEngager: SeededHubUserEntry;
  retailProbe: SeededHubUserEntry;
  noRole: SeededHubUserEntry;
  administrator: SeededHubUserEntry;
}

export interface PolicyWatchCase {
  caseId: PolicyWatchCaseId;
  /** The watch item's organisation, where the case is about suggestions. */
  organisationName?: string;
  /** Pack item ids the case uses: F-037's and F-045's feed and portal items, and F-045's SYS-006 rows. */
  itemIds: string[];
  seededBackends: Array<"SYS-013" | "SYS-023" | "SYS-006">;
}

export interface PolicyWatchPlan {
  /** New feed and portal items, in the shape F-037's builders take. */
  feed: PlannedItem[];
  /** New SYS-006 rows (people, issues, links), complete. */
  rows: PackItem[];
  /** The five `policyWatch.*` settings rows, at each definition's default (DEC-F045-06). Kept apart from `rows` so the case rows keep their count. */
  settingRows: PackItem[];
  dataStewardId: string;
  cohort: PolicyWatchCohort;
  cases: PolicyWatchCase[];
  /** The records the cases read: every earlier item and the new rows. */
  model: RecordsModel;
  /** Ids the answer key names. */
  ids: {
    b4Policy: string; b4Consultation: string; publishConsultation: string; noPeoplePolicy: string; closedOnlyPolicy: string; closingConsultation: string;
    otherConsultationSubmission: string; seededSubmission: string; statusChangeSubmission: string;
    openIssue: string; sensitiveIssue: string; retailIssue: string; closedIssue: string; retailPerson: string; watchedPerson: string;
  };
  noPeopleOrganisation: string;
}

// Offsets in whole days from T (FR-019).
const FIRST_NEW_ROW = 80001;
const NOT_REAL_ORGANISATION_MESSAGE = "policy-watch-plan";

const fill = (template: string, organisationName: string): string => template.replace("{organisation}", organisationName);

const feedOrganisationOf = (items: readonly PackItem[], itemId: string): string => {
  const found = items.find((item) => item.itemId === itemId)?.realInterfaceForm.organisationName;
  if (typeof found !== "string") throw new Error(`${NOT_REAL_ORGANISATION_MESSAGE} no organisation for ${itemId}`);
  return found;
};

const byHubUserId = (first: SeededHubUserEntry, second: SeededHubUserEntry): number => first.hubUserId.localeCompare(second.hubUserId);

/** The first user of the identity seed that fits, or a stop: a case with nobody to test it must not be left out silently. */
function pick(users: readonly SeededHubUserEntry[], need: string, fits: (user: SeededHubUserEntry) => boolean): SeededHubUserEntry {
  const [first] = users.filter(fits).sort(byHubUserId);
  if (!first) throw new Error(`${NOT_REAL_ORGANISATION_MESSAGE} no seeded user for ${need}`);
  return first;
}

export function cohortOf(users: readonly SeededHubUserEntry[]): PolicyWatchCohort {
  const network = (user: SeededHubUserEntry) => user.scopes.includes("network");
  return {
    lead: pick(users, "S&E Lead with Network restricted", (user) => user.roles.includes("se_lead") && user.clearance.network === "restricted"),
    steward: pick(users, "Network Data Steward", (user) => user.roles.includes("data_steward") && network(user)),
    executive: pick(users, "Executive with Network restricted", (user) => user.roles.includes("executive") && user.clearance.network === "restricted"),
    clearedEngager: pick(users, "Network engager cleared to restricted", (user) => user.roles.includes("engager") && user.scopes.length === 1 && user.clearance.network === "restricted"),
    generalEngager: pick(users, "Network engager cleared to general", (user) => user.roles.includes("engager") && user.scopes.length === 1 && user.clearance.network === "general"),
    retailProbe: pick(users, "retail-side probe user", (user) => user.personaKey === "retail-side-probe-user"),
    noRole: pick(users, "user with no hub role", (user) => user.roles.length === 0 && user.scopes.length === 0),
    administrator: pick(users, "Hub Administrator", (user) => user.roles.includes("hub_administrator")),
  };
}

const placementOf = (scope: string, sensitivity: Sensitivity, users: readonly SeededHubUserEntry[], dateOffset: number): Placement =>
  ({ scope, sensitivity, responsiblePersonId: recordOwnerFor(scope, users).hubUserId, dateOffset });

/** A link is held where both its ends are: one scope or both, at the higher level (as the message library does). */
function linkPlacement(person: { scope: string; sensitivity: Sensitivity }, issue: { scope: string; sensitivity: Sensitivity }, users: readonly SeededHubUserEntry[]): Placement {
  const rank: Record<Sensitivity, number> = { general: 0, sensitive: 1, restricted: 2 };
  const scope = person.scope === issue.scope ? issue.scope : "network-and-retail-facing";
  const sensitivity = rank[person.sensitivity] >= rank[issue.sensitivity] ? person.sensitivity : issue.sensitivity;
  return placementOf(scope, sensitivity, users, -1);
}

/**
 * The five settings of the watch at their definitions' defaults (`packages/settings-catalogue/definitions/policy-watch.ts`; a test keeps the two
 * together). The job reads them from the records seed and stores nothing while one is missing, so a started system needs them; an administrator
 * changes them afterwards. ASSUMPTION (implementation-notes.md, decisions taken by default): seeded here, as every other feature seeds its own.
 */
function planSettingRows(users: readonly SeededHubUserEntry[], responsiblePersonId: string) {
  const defaults: Array<[string, string, string]> = [
    ["policyWatch.readIntervalDays", "1", "Days between reads of the approved sources."],
    ["policyWatch.approvedSources", JSON.stringify(["SYS-013-feeds-mock", "SYS-023-portal-mock"]), "The sources the watch may read."],
    ["policyWatch.itemScope", "network", "The scope a newly stored watch item takes."],
    ["policyWatch.itemSensitivity", "general", "The sensitivity a newly stored watch item takes."],
    ["policyWatch.itemResponsiblePerson", responsiblePersonId, "The hub user a newly stored watch item is responsible to."],
  ];
  return defaults.map(([key, value, description], index) =>
    makeHubRecordItem("setting", FIRST_NEW_ROW + index, { srih_key: key, srih_value: value, srih_description: `${description} Synthetic test data (F-045).` },
      // Hub-wide, as every other setting row is: F-034's settings door reads and changes only rows of that scope, and would add a second row beside one placed elsewhere.
      placementOf("hub-wide", "general", users, -(20 + index)), "general"));
}

/** The new SYS-006 rows: four issues, one Retail-facing person and four links (the number of each is its row number, from 80001). */
function planRows(inputs: PolicyWatchInputs, model: RecordsModel, b4Organisation: string, closedOnlyOrganisation: string) {
  const { templates, users } = inputs;
  const number = (offset: number) => FIRST_NEW_ROW + offset;
  const unit = unitsUnder(model, b4Organisation)[0];
  const watched = peopleUnder(model, b4Organisation).find((person) => person.scope === "network" && person.sensitivity === "general");
  const closedOnlyPerson = peopleUnder(model, closedOnlyOrganisation).find((person) => person.scope === "network" && person.sensitivity === "general");
  if (!unit || !watched || !closedOnlyPerson) throw new Error(`${NOT_REAL_ORGANISATION_MESSAGE} no unit or person under ${b4Organisation} or ${closedOnlyOrganisation}`);

  const issueRow = (offset: number, title: string, status: "open" | "closed", scope: string, sensitivity: Sensitivity) => {
    const placement = placementOf(scope, sensitivity, users, -(offset + 2));
    return makeHubRecordItem("issue", number(offset), {
      srih_title: title, srih_issuetype: "issue", srih_status: status, srih_stateofplay: "SIMULATED DATA – state of play for a policy watch case.",
      srih_description: "SIMULATED DATA – an issue for a policy watch case.", _srih_responsibleperson_value: placement.responsiblePersonId,
    }, placement, "sensitive");
  };
  // The boards sort by title and show 25 rows a column: the retail title starts with "Synthetic retail", so its row pushes no earlier row
  // off a column (DEC-F031-PACK-01).
  const [openTitle, sensitiveTitle, retailTitle] = templates.issueTitles;
  const openIssue = issueRow(0, openTitle, "open", "network", "general");
  const sensitiveIssue = issueRow(1, sensitiveTitle, "open", "network", "sensitive");
  const retailIssue = issueRow(2, retailTitle, "open", "retail-facing", "general");
  const closedIssue = issueRow(3, openTitle, "closed", "network", "general");

  const retailPlacement = placementOf("retail-facing", "general", users, -3);
  const retailPerson = makeHubRecordItem("person", number(0), {
    firstname: "SIMULATED", lastname: "Retail Contact", fullname: "SIMULATED Retail Contact", _parentcustomerid_value: unit.id, jobtitle: "Policy officer",
    srih_persontype: "external", srih_personstatus: "active", srih_source: "synthetic pack", srih_verified: true,
    _srih_responsibleperson_value: retailPlacement.responsiblePersonId,
  }, retailPlacement, "general-personal");

  const linkRow = (offset: number, person: { id: string; scope: string; sensitivity: Sensitivity }, issue: PackItem) => {
    const placement = linkPlacement(person, issue, users);
    return makeHubRecordItem("link", number(offset), {
      _srih_person_value: person.id, _srih_artefact_value: String(issue.mockSeedForm.srih_issueid), srih_linktype: "mentioned",
      _srih_role_value: POLICY_SETTER_ROLE_ID, srih_rolesource: "user", srih_linkdate: hubDaysBeforeT(1).slice(0, 10),
    }, placement, "general");
  };
  const retailAsModel = { id: String(retailPerson.mockSeedForm.contactid), scope: "retail-facing", sensitivity: "general" as Sensitivity };
  const rows = [
    openIssue, sensitiveIssue, retailIssue, closedIssue, retailPerson,
    linkRow(0, watched, openIssue), linkRow(1, watched, sensitiveIssue), linkRow(2, retailAsModel, retailIssue), linkRow(3, closedOnlyPerson, closedIssue),
  ];
  return { rows, openIssue, sensitiveIssue, retailIssue, closedIssue, retailPerson, watched };
}

/** The new feed and portal items: two policy items, one consultation that closes during the run, and one submission on it. */
function planFeed(inputs: PolicyWatchInputs, noPeopleOrganisation: string, closedOnlyOrganisation: string, lodgerId: string) {
  const { templates } = inputs;
  const policyItem = (itemId: string, offsetDays: number, title: string, organisationName: string): PlannedPolicyItem =>
    ({ kind: "policy-item", itemId, offsetDays, servedFrom: "seed", title: fill(title, organisationName), organisationName });
  const closing: PlannedConsultation = {
    kind: "consultation", itemId: "PACK-ITEM-730004", offsetDays: -30, servedFrom: "seed", closesOffsetDays: 7, organisationName: closedOnlyOrganisation,
    title: fill(templates.consultationTitles[1], closedOnlyOrganisation), questions: [templates.questions[0], templates.questions[1]], paperTitle: templates.paperTitles[1],
  };
  const submission: PlannedSubmission = {
    kind: "submission", itemId: "PACK-ITEM-740004", offsetDays: -1, servedFrom: "seed", consultationItemId: closing.itemId, consultationTitle: closing.title,
    text: templates.submissionTexts[0], lodgerId, receipt: { receiptId: "RCPT-740004XX", status: "received" },
  };
  const feed: PlannedItem[] = [
    policyItem("PACK-ITEM-720003", -10, templates.policyItemTitles[1], noPeopleOrganisation),
    policyItem("PACK-ITEM-720004", -6, templates.policyItemTitles[0], closedOnlyOrganisation),
    closing, submission,
  ];
  return feed;
}

/** Works out every new item and the 19 cases, in the order they take in the pack. */
export function planPolicyWatch(inputs: PolicyWatchInputs): PolicyWatchPlan {
  const { items, organisations, users } = inputs;
  const cohort = cohortOf(users);
  const steward = users.find((user) => user.personaKey === "data-steward" && user.scopes.includes("network"));
  if (!steward) throw new Error(`${NOT_REAL_ORGANISATION_MESSAGE} no data steward in the Network scope`);
  const earlier = recordsModelOf(items);
  const nameOf = (organisationId: string): string => {
    const found = organisations.find((organisation) => organisation.organisationId === organisationId);
    if (!found) throw new Error(`${NOT_REAL_ORGANISATION_MESSAGE} unknown organisation ${organisationId}`);
    return found.officialName;
  };

  const b4Organisation = feedOrganisationOf(items, "PACK-ITEM-730001");
  const publishOrganisation = feedOrganisationOf(items, "PACK-ITEM-730003");
  const [noPeopleOrganisation] = namesWithNoPeople(earlier, organisations.map((organisation) => organisation.officialName).sort());
  if (noPeopleOrganisation === undefined) throw new Error(`${NOT_REAL_ORGANISATION_MESSAGE} every organisation has people`);
  // An organisation of the register, with people and no issue linked, whose only issue the new rows then close.
  const closedOnlyOrganisation = nameOf("ORG-ICANB");

  const built = planRows(inputs, earlier, b4Organisation, closedOnlyOrganisation);
  const rowItems = built.rows;
  const model = recordsModelOf([...items, ...rowItems]);
  const lodger = users.find((user) => user.scopes.length === 1 && user.scopes[0] === "network" && user.clearance.network === "general");
  if (!lodger) throw new Error(`${NOT_REAL_ORGANISATION_MESSAGE} no Network general user to lodge`);
  const feed = planFeed(inputs, noPeopleOrganisation, closedOnlyOrganisation, lodger.hubUserId);

  const ids = {
    b4Policy: "PACK-ITEM-720001", b4Consultation: "PACK-ITEM-730001", publishConsultation: "PACK-ITEM-730003", noPeoplePolicy: "PACK-ITEM-720003",
    closedOnlyPolicy: "PACK-ITEM-720004", closingConsultation: "PACK-ITEM-730004", otherConsultationSubmission: "PACK-ITEM-740004",
    seededSubmission: "PACK-ITEM-740001", statusChangeSubmission: "PACK-ITEM-740002",
    openIssue: built.openIssue.itemId, sensitiveIssue: built.sensitiveIssue.itemId, retailIssue: built.retailIssue.itemId, closedIssue: built.closedIssue.itemId,
    retailPerson: built.retailPerson.itemId, watchedPerson: built.watched.itemId,
  };
  const cases: PolicyWatchCase[] = [
    { caseId: "org-with-people-and-open-issue", organisationName: b4Organisation, itemIds: [ids.b4Policy, ids.watchedPerson, ids.openIssue], seededBackends: ["SYS-013", "SYS-006"] },
    { caseId: "b4-consultation-suggested-issue", organisationName: b4Organisation, itemIds: [ids.b4Consultation, ids.openIssue], seededBackends: ["SYS-013", "SYS-006"] },
    { caseId: "policy-publish-consultation", organisationName: publishOrganisation, itemIds: [ids.publishConsultation], seededBackends: ["SYS-013", "SYS-006"] },
    { caseId: "org-with-no-people", organisationName: noPeopleOrganisation, itemIds: [ids.noPeoplePolicy], seededBackends: ["SYS-013"] },
    { caseId: "people-only-closed-issues", organisationName: closedOnlyOrganisation, itemIds: [ids.closedOnlyPolicy, ids.closedIssue], seededBackends: ["SYS-013", "SYS-006"] },
    { caseId: "issue-above-clearance", organisationName: b4Organisation, itemIds: [ids.b4Policy, ids.sensitiveIssue], seededBackends: ["SYS-013", "SYS-006"] },
    { caseId: "retail-facing-same-organisation", organisationName: b4Organisation, itemIds: [ids.b4Policy, ids.retailPerson, ids.retailIssue], seededBackends: ["SYS-013", "SYS-006"] },
    { caseId: "no-access-users", organisationName: b4Organisation, itemIds: [ids.b4Policy], seededBackends: ["SYS-013"] },
    { caseId: "q4-actors-and-read-only", organisationName: b4Organisation, itemIds: [ids.b4Policy], seededBackends: ["SYS-013", "SYS-006"] },
    { caseId: "rejection-hides-for-everyone", organisationName: b4Organisation, itemIds: [ids.b4Policy, ids.openIssue], seededBackends: ["SYS-013", "SYS-006"] },
    { caseId: "added-after-storing", organisationName: b4Organisation, itemIds: [ids.b4Policy], seededBackends: ["SYS-013", "SYS-006"] },
    { caseId: "wrong-form-receipt-ids", itemIds: [ids.b4Consultation], seededBackends: ["SYS-013", "SYS-023"] },
    { caseId: "admin-adds-other-source", itemIds: [], seededBackends: ["SYS-013"] },
    { caseId: "consultation-closes-during-run", organisationName: closedOnlyOrganisation, itemIds: [ids.closingConsultation], seededBackends: ["SYS-013"] },
    { caseId: "receipt-recorded-unknown-other", itemIds: [ids.b4Consultation, ids.seededSubmission, ids.otherConsultationSubmission], seededBackends: ["SYS-013", "SYS-023"] },
    { caseId: "receipt-status-changes-between-openings", itemIds: [ids.b4Consultation, ids.statusChangeSubmission], seededBackends: ["SYS-013", "SYS-023"] },
    { caseId: "concurrent-decision", organisationName: b4Organisation, itemIds: [ids.b4Policy, ids.openIssue], seededBackends: ["SYS-013", "SYS-006"] },
    { caseId: "portal-fault-modes-on-open", itemIds: [ids.b4Consultation, ids.seededSubmission], seededBackends: ["SYS-013", "SYS-023"] },
    { caseId: "feeds-fault-fixtures-and-modes", itemIds: ["FAULT-SYS-013-DUPLICATE", "FAULT-SYS-013-MALFORMED"], seededBackends: ["SYS-013"] },
  ];
  const plan: PolicyWatchPlan = { feed, rows: rowItems, settingRows: planSettingRows(users, steward.hubUserId), dataStewardId: steward.hubUserId, cohort, cases, model, ids, noPeopleOrganisation };
  const problems = caseProblems(plan, b4Organisation, closedOnlyOrganisation, publishOrganisation);
  if (problems.length > 0) throw new Error(`${NOT_REAL_ORGANISATION_MESSAGE} a case does not hold in the pack: ${problems.join("; ")}`);
  return plan;
}

/** Whether the pack really gives each suggestion case what its name says; the build stops rather than keep a case that is not what it claims. */
function caseProblems(plan: PolicyWatchPlan, b4Organisation: string, closedOnlyOrganisation: string, publishOrganisation: string): string[] {
  const { cohort, ids, model } = plan;
  const problems: string[] = [];
  const check = (holds: boolean, what: string) => { if (!holds) problems.push(what); };
  const lead = suggestionsFor(model, cohort.lead, b4Organisation, "network");
  const general = suggestionsFor(model, cohort.generalEngager, b4Organisation, "network");
  check(lead.issues.includes(ids.openIssue) && lead.people.includes(ids.watchedPerson), "the B4 organisation shows its person and Open issue to the lead");
  check(lead.issues.includes(ids.sensitiveIssue) && !general.issues.includes(ids.sensitiveIssue), "the sensitive issue is shown to the lead and hidden from the general engager");
  check(!lead.people.includes(ids.retailPerson) && !lead.issues.includes(ids.retailIssue), "the Retail-facing person and issue are never suggested to a Network item");
  const closedOnly = suggestionsFor(model, cohort.lead, closedOnlyOrganisation, "network");
  check(closedOnly.people.length > 0 && closedOnly.issues.length === 0, "the closed-issues organisation shows people and no issue");
  check(!closedOnly.issues.includes(ids.closedIssue), "a closed issue is not suggested");
  const none = suggestionsFor(model, cohort.lead, plan.noPeopleOrganisation, "network");
  check(none.people.length === 0 && none.issues.length === 0, "the organisation with no people shows nothing");
  check(suggestionsFor(model, cohort.lead, publishOrganisation, "network").people.length > 0, "the policy.publish organisation shows people");
  return problems;
}
