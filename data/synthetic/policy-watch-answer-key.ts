// The F-045 answer key (FR-018, SYN-KEY-01, SYN-KEY-02, SYN-KEY-04, SYN-KEY-06; contracts/policy-watch-answer-key.schema.json):
// for each of the 19 cases of FR-022 and each seeded user who tests it, whether the user sees the watch item, the suggestions
// they should see and those they must not, whether they may act, and the outcome of each action. Built from the plan before
// any item is built (SYN-KEY-01). It is read by tests only: no mock, connector, service or app imports it (SYN-KEY-04).
//
// The suggestions come from policy-watch-model.ts, the generator's own reading of the rule, not from the hub's code.
import { userMayAct, userSeesRecord } from "./access-answer-key";
import { notShownFor, suggestionsFor } from "./policy-watch-model";
import type { PolicyWatchCase, PolicyWatchCaseId, PolicyWatchPlan, PolicyWatchTemplates } from "./policy-watch-plan";
import type { SeededHubUserEntry } from "./seeded-users";

export interface UserExpectation {
  hubUserId: string; seesItem: boolean; suggestedPeople: string[]; suggestedIssues: string[]; notShown: string[];
  hiddenByRejection?: string[]; mayAct?: boolean; seesReceiptId?: boolean; issuePageShowsItem?: string[]; personPageShowsItem?: string[];
}
export interface ActionExpectation { action: string; actor: string; target?: string; input?: string; expected: string }
export interface PolicyWatchAnswerKeyEntry {
  caseId: PolicyWatchCaseId; itemIds: string[]; seededBackends: string[]; users: UserExpectation[]; actions?: ActionExpectation[];
  serviceIdentity: typeof SERVICE_IDENTITY; expectedResults: Array<{ test: string; expected: string }>;
}
export interface PolicyWatchAnswerKey { marker: "SIMULATED DATA"; packVersion: string; entries: PolicyWatchAnswerKeyEntry[] }

/** What the watch read's own identity may read and write, and never (FR-001, NFR-SEC-A11). It never calls CON-16 (FR-012). */
const SERVICE_IDENTITY = {
  mayRead: ["CON-15", "srih_watchitem", "srih_watchreadposition"],
  mayWrite: ["srih_watchitem", "srih_watchreadposition"],
  neverRead: ["srih_watchreceipt", "srih_watchdecision", "srih_watchitemissue", "srih_link", "srih_issue", "contacts", "accounts", "CON-16"],
  callsCon16: false as const,
};
const WATCH_READ = "watch-read";
/** Item scope and sensitivity are the settings' defaults (`policyWatch.itemScope` and `itemSensitivity`): Network and general. */
const ITEM = { scope: "network", sensitivity: "general" } as const;

/** F-006's `view` on a watch item is the same grant as on an issue (class business), so the key judges it by the issue kind. */
const seesItem = (user: SeededHubUserEntry): boolean => userSeesRecord(user, "srih_issues", ITEM.scope, ITEM.sensitivity);
/** Q4: the S&E Lead or Data Steward role, with `edit` on the item (data-model section 4). */
const mayAct = (user: SeededHubUserEntry): boolean =>
  (user.roles.includes("se_lead") || user.roles.includes("data_steward")) && seesItem(user) && userMayAct(user, "edit", "srih_issues", false);

const expectation = (test: string, expected: string) => ({ test, expected });

function userExpectation(plan: PolicyWatchPlan, user: SeededHubUserEntry, organisationName: string | undefined, extra: Partial<UserExpectation> = {}): UserExpectation {
  const sees = seesItem(user);
  const shown = sees && organisationName !== undefined ? suggestionsFor(plan.model, user, organisationName, ITEM.scope) : { people: [], issues: [] };
  return {
    hubUserId: user.hubUserId, seesItem: sees, suggestedPeople: shown.people, suggestedIssues: shown.issues,
    notShown: organisationName === undefined ? [] : notShownFor(plan.model, shown, organisationName), mayAct: mayAct(user), seesReceiptId: mayAct(user), ...extra,
  };
}

/** The users who see the item with their own clearances, and the one who is read-only. */
const everyone = (plan: PolicyWatchPlan): SeededHubUserEntry[] => {
  const { lead, steward, executive, clearedEngager, generalEngager } = plan.cohort;
  return [lead, steward, executive, clearedEngager, generalEngager];
};

interface Built { users?: UserExpectation[]; actions?: ActionExpectation[]; results: Array<{ test: string; expected: string }> }

function entryBody(plan: PolicyWatchPlan, planned: PolicyWatchCase, templates: PolicyWatchTemplates): Built {
  const { cohort, ids } = plan;
  const org = planned.organisationName;
  const users = (list: SeededHubUserEntry[], extra: Partial<UserExpectation> = {}) => list.map((user) => userExpectation(plan, user, org, extra));
  const leadId = cohort.lead.hubUserId;
  const stewardId = cohort.steward.hubUserId;
  // What the lead is shown, so an action can name a real target; a case with no organisation has none.
  const leadSees = org === undefined ? { people: [], issues: [] } : suggestionsFor(plan.model, cohort.lead, org, ITEM.scope);
  const firstIssue = leadSees.issues[0];
  const firstPerson = leadSees.people[0];

  switch (planned.caseId) {
    case "org-with-people-and-open-issue":
      return { users: users(everyone(plan)), results: [expectation("T-SUG-01", `Each user sees the people and Open issues of ${org} and its units that their own access allows, as listed`)] };
    case "b4-consultation-suggested-issue":
      return {
        users: [...users(everyone(plan)).map((entry) => (entry.hubUserId === leadId ? { ...entry, issuePageShowsItem: [ids.b4Consultation] } : entry))],
        actions: [{ action: "link", actor: leadId, target: ids.openIssue, expected: "done" }],
        results: [expectation("T-SUG-02", `${ids.openIssue} is suggested for ${ids.b4Consultation}`), expectation("T-SHOW-01", "Showcase step 14 links the B4 consultation to the suggested issue and the issue page shows it")],
      };
    case "policy-publish-consultation":
      return { users: users([cohort.lead, cohort.steward]), results: [expectation("T-SUG-03", `The ${org} people are suggested for the consultation the policy.publish step opens; no issue`)] };
    case "org-with-no-people":
      return {
        users: users([cohort.lead, cohort.steward]),
        actions: [{ action: "link", actor: leadId, target: ids.watchedPerson, expected: "done" }],
        results: [expectation("T-SUG-04", `${ids.noPeoplePolicy} is listed with no suggestion`), expectation("T-LNK-03", "A person can still be linked by hand")],
      };
    case "people-only-closed-issues":
      return { users: users([cohort.lead, cohort.steward]), results: [expectation("T-SUG-05", `People of ${org} are suggested and no issue: ${ids.closedIssue} is Closed`)] };
    case "issue-above-clearance":
      return {
        users: users([cohort.lead, cohort.clearedEngager, cohort.generalEngager]),
        results: [expectation("T-SUG-06", `${ids.sensitiveIssue} is shown to the cleared users and never to the general-cleared Network engager`), expectation("T-FENCE-01", "A hidden issue is absent from the suggestions and from every count")],
      };
    case "retail-facing-same-organisation":
      return {
        users: users([cohort.lead, cohort.steward, cohort.generalEngager]),
        actions: [{ action: "link", actor: stewardId, target: ids.retailPerson, expected: "refused-400-link_target_not_found" }],
        results: [expectation("T-SUG-07", `${ids.retailPerson} and ${ids.retailIssue} are never suggested for a Network watch item`), expectation("T-LNK-02", "A hand link to the Retail-facing person is refused as a missing target for a Network-only user")],
      };
    case "no-access-users":
      return {
        users: [...users([cohort.retailProbe, cohort.noRole]), userExpectation(plan, cohort.lead, org)],
        actions: [
          { action: "open-item", actor: cohort.retailProbe.hubUserId, target: ids.b4Policy, expected: "refused-404" },
          { action: "open-item", actor: cohort.noRole.hubUserId, target: ids.b4Policy, expected: "refused-404" },
          { action: "open-list", actor: cohort.noRole.hubUserId, expected: "done" },
        ],
        results: [expectation("T-FENCE-01", "The Retail-facing user and the user with no role see no watch item, and a hidden item answers as missing"), expectation("T-LIST-01", "Their list is empty")],
      };
    case "q4-actors-and-read-only":
      return {
        users: users([cohort.lead, cohort.steward, cohort.executive]),
        actions: [
          { action: "accept", actor: cohort.executive.hubUserId, target: firstPerson, expected: "refused-403" },
          { action: "accept", actor: leadId, target: firstPerson, expected: "done" },
          { action: "accept", actor: stewardId, target: firstIssue, expected: "done" },
        ],
        results: [expectation("T-SVC-02", "The S&E Lead and the Network Data Steward may act; the Executive sees the item and is refused every change")],
      };
    case "rejection-hides-for-everyone":
      return {
        users: users([cohort.lead, cohort.steward, cohort.executive], { hiddenByRejection: [firstIssue] }),
        actions: [{ action: "reject", actor: leadId, target: firstIssue, expected: "done" }],
        results: [expectation("T-SUG-08", `${firstIssue} is not suggested again to anyone, on another user's opening or after a later watch read`)],
      };
    case "added-after-storing":
      return {
        users: users([cohort.lead]),
        actions: [{ action: "open-item", actor: leadId, target: ids.b4Policy, expected: "done" }, { action: "link", actor: leadId, expected: "done" }],
        results: [expectation("T-SUG-09", "A person and an Open issue added after the item was stored are not suggested on it and are linked by hand")],
      };
    case "wrong-form-receipt-ids":
      return {
        actions: templates.wrongFormReceiptInputs.map((input) => ({ action: "record-receipt", actor: leadId, target: ids.b4Consultation, input, expected: "refused-400" })),
        results: [expectation("T-RCP-04", "Each wrong form is refused before any call to the portal mock, and the refusal does not repeat the text")],
      };
    case "admin-adds-other-source":
      return {
        actions: [{ action: "change-setting", actor: cohort.administrator.hubUserId, input: templates.otherSourcePlaceholder, expected: "refused-400" }],
        results: [expectation("T-SRC-02", "The source list is unchanged and the refusal is logged")],
      };
    case "consultation-closes-during-run":
      return {
        users: users([cohort.lead]),
        actions: [{ action: "open-list", actor: leadId, expected: "done" }, { action: "watch-read", actor: WATCH_READ, target: ids.closingConsultation, expected: "stored" }],
        results: [expectation("T-LIST-03", `${ids.closingConsultation} shows as Open at T and as Closed after T plus 7 days, with its links kept`)],
      };
    case "receipt-recorded-unknown-other":
      return {
        users: users([cohort.lead, cohort.executive]),
        actions: [
          { action: "record-receipt", actor: leadId, target: ids.b4Consultation, input: "RCPT-740001XX", expected: "stored" },
          { action: "record-receipt", actor: leadId, target: ids.b4Consultation, input: templates.unknownReceiptId, expected: "refused-409-receipt_not_found" },
          { action: "record-receipt", actor: leadId, target: ids.b4Consultation, input: "RCPT-740004XX", expected: "refused-409-receipt_other_consultation" },
        ],
        results: [expectation("T-RCP-06", "The seeded receipt is recorded with its status; an unknown one and one of another consultation are refused in words"), expectation("T-RCP-07", "Only the Q4 roles see the receipt id")],
      };
    case "receipt-status-changes-between-openings":
      return {
        users: users([cohort.lead]),
        actions: [
          { action: "open-item", actor: leadId, target: ids.b4Consultation, expected: "stored" },
          { action: "watch-read", actor: WATCH_READ, target: ids.b4Consultation, expected: "no-change" },
        ],
        results: [expectation("T-RCP-08", "The next opening shows the new status and its time; a watch read with no user leaves it unchanged and makes no CON-16 call"), expectation("T-READ-02", "The portal mock's request log holds no read for that watch read")],
      };
    case "concurrent-decision":
      return {
        users: users([cohort.lead, cohort.steward]),
        actions: [{ action: "accept", actor: leadId, target: firstIssue, expected: "done" }, { action: "accept", actor: stewardId, target: firstIssue, expected: "refused-409-already_decided" }],
        results: [expectation("T-IDEM-01", "One decision takes effect and the other user is told in words that it was already decided")],
      };
    case "portal-fault-modes-on-open":
      return {
        users: users([cohort.lead]),
        actions: [{ action: "open-item", actor: leadId, target: ids.b4Consultation, input: "each fault mode of the portal mock", expected: "check-failed-last-known-kept" }],
        results: [expectation("T-FLT-01", `The last known status of ${ids.seededSubmission} and its time are kept, with a failure message in words`)],
      };
    case "feeds-fault-fixtures-and-modes":
      return {
        actions: [{ action: "watch-read", actor: WATCH_READ, expected: "done" }],
        results: [expectation("T-READ-03", "One watch item, no duplicate suggestion, and the items missed during a fault are caught up on the next read"), expectation("T-FLT-02", "The malformed fixture is rejected and the other items are returned")],
      };
  }
}

/** Builds the whole key: one entry for each case, in FR-022 order. */
export function createPolicyWatchAnswerKey(packVersion: string, plan: PolicyWatchPlan, templates: PolicyWatchTemplates): PolicyWatchAnswerKey {
  const entries = plan.cases.map((planned): PolicyWatchAnswerKeyEntry => {
    const body = entryBody(plan, planned, templates);
    return {
      caseId: planned.caseId, itemIds: planned.itemIds, seededBackends: planned.seededBackends, users: body.users ?? [],
      ...(body.actions ? { actions: body.actions } : {}), serviceIdentity: SERVICE_IDENTITY, expectedResults: body.results,
    };
  });
  return { marker: "SIMULATED DATA", packVersion, entries };
}
