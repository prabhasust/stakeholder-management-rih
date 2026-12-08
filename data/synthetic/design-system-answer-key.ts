// F-050 T012 (FR-051; SYN-KEY-01, SYN-KEY-04, SYN-KEY-06): the design-system answer key. For each case of the plan and
// each seeded user who tests it, the expected results the design-system tests compare with, worked out under F-006's
// rule (access-answer-key.ts `userSeesRecord`) as that user sees the record. It is written to
// data/synthetic/answer-key/design-system-answer-key.json before the items (the generation log records the order).
// Test-only: never loaded by the hub, a mock or the web build (tests/security/answer-key-not-loaded.test.ts).
import { readFileSync } from "node:fs";
import { userSeesRecord } from "./access-answer-key";
import { fullNameOf, type DesignSystemLayout, type TestUserProfile } from "./design-system-items";
import type { SeededHubUserEntry } from "./seeded-users";
import type { Sensitivity } from "./types";

type Entry = Record<string, unknown> & { caseId: string; group: string; tests: string[] };

export interface DesignSystemAnswerKey { packVersion: string; simulated: true; entries: Entry[] }

/** A hub user account of the identity seed, as the directory sync reads it: the internal person is made from it. */
export interface DirectoryAccount { id: string; givenName: string; surname: string }

export interface DesignSystemKeyInputs {
  packVersion: string;
  layout: DesignSystemLayout;
  users: readonly SeededHubUserEntry[];
  hubAccounts: readonly DirectoryAccount[];
}

/** The simulated fixture profile's who-can-see phrases (data-model 3.1), the same ones the backend reads in simulated mode. */
const SIMULATED_PROFILE_PATH = "tests/fixtures/environment-profiles/simulated.json";
const FALLBACK_PHRASE = "Only people with access to these records can see this.";

function whoCanSeePhrases(): Map<string, string> {
  const profile = JSON.parse(readFileSync(SIMULATED_PROFILE_PATH, "utf8")) as { trustStrip: { whoCanSee: Array<{ ringFence: string; sensitivity: string; phrase: { value: string } }> } };
  return new Map(profile.trustStrip.whoCanSee.map((row) => [`${row.ringFence}|${row.sensitivity}`, row.phrase.value]));
}

/** The lowest seeded hub user id that fits a profile, as the register's resolver does. */
export function resolveProfile(profileKey: string, profile: TestUserProfile, users: readonly SeededHubUserEntry[]): SeededHubUserEntry {
  const fits = users.filter((user) => {
    if (profile.role && !user.roles.includes(profile.role)) return false;
    if (profile.scope && !user.scopes.includes(profile.scope as never)) return false;
    return !(profile.scope && profile.clearance && user.clearance[profile.scope as "network"] !== profile.clearance);
  }).sort((first, second) => first.hubUserId.localeCompare(second.hubUserId));
  const chosen = fits[profile.pick];
  if (!chosen) throw new Error(`design-system-no-seeded-user ${profileKey}`);
  return chosen;
}

export function createDesignSystemAnswerKey(inputs: DesignSystemKeyInputs): DesignSystemAnswerKey {
  const { layout, users } = inputs;
  const { plan } = layout;
  const phrases = whoCanSeePhrases();
  const phraseOf = (scope: string, sensitivity: string) => phrases.get(`${scope}|${sensitivity}`) ?? FALLBACK_PHRASE;
  const profileKeys = Object.keys(plan.testUserProfiles).sort();
  const profileUsers = profileKeys.map((key) => ({ key, user: resolveProfile(key, plan.testUserProfiles[key], users) }));
  const testsOf = (group: string) => plan.testsByGroup[group] ?? [];
  const entries: Entry[] = [];
  const add = (caseId: string, group: string, fields: Record<string, unknown>) => entries.push({ caseId, group, ...fields, tests: testsOf(group) });

  const sees = (user: SeededHubUserEntry, entitySet: string, held: { scope: string; sensitivity: Sensitivity }) => userSeesRecord(user, entitySet, held.scope, held.sensitivity);
  /** One entry for each profile user who may open the record: an entry for a user who may not would be a "not found" case. */
  const forUsersWhoSee = (entitySet: string, held: { scope: string; sensitivity: Sensitivity }, make: (user: SeededHubUserEntry) => void) => {
    for (const { user } of profileUsers) if (sees(user, entitySet, held)) make(user);
  };
  const trust = (held: { scope: string; sensitivity: Sensitivity }, extra: Record<string, unknown> = {}) => ({
    sensitivity: held.sensitivity, whoCanSee: phraseOf(held.scope, held.sensitivity), source: "hub", checked: "entered", unverified: false, aiSuggestedFields: [], ...extra,
  });
  const unitHeld = { scope: layout.unit.placement.scope, sensitivity: layout.unit.placement.sensitivity };

  // Names (FR-014): the initials, the header facts and which are hidden. The organisation is hidden for a user who may
  // not see the unit the person sits in.
  for (const person of layout.people) {
    const planned = plan.names.find((entry) => entry.caseId === person.caseId)!;
    forUsersWhoSee("contacts", unitHeld, (user) => {
      add(person.caseId, "names", { seededUser: user.hubUserId, record: person.rowId, initials: planned.initials });
      const organisationHidden = !sees(user, "accounts", unitHeld);
      add(person.caseId, "header", {
        seededUser: user.hubUserId, record: person.rowId,
        headerFacts: ["Position title", "Organisation", "Owner", "Last contact"].map((label) => ({ label, hidden: label === "Organisation" && organisationHidden })),
      });
    });
  }

  // Trust strip (FR-017, FR-018): twelve records; the unverified person; an internal person from the directory; captures.
  for (const record of layout.trustRecords) {
    forUsersWhoSee("srih_issues", record, (user) => add(record.caseId, "trust", { seededUser: user.hubUserId, record: record.rowId, trustStrip: trust(record) }));
  }
  forUsersWhoSee("contacts", unitHeld, (user) => add(layout.unverified.caseId, "trust", {
    seededUser: user.hubUserId, record: layout.unverified.rowId, trustStrip: trust(unitHeld, { checked: "not-checked", unverified: true }),
  }));
  const account = inputs.hubAccounts[0];
  if (!account) throw new Error("design-system-no-hub-account");
  const directoryHeld = { scope: "hub-wide", sensitivity: "general" as Sensitivity };
  forUsersWhoSee("contacts", directoryHeld, (user) => add(plan.internalPerson.caseId, "trust", {
    seededUser: user.hubUserId, record: account.id, trustStrip: trust(directoryHeld, { source: "directory", checked: "not-checked" }),
    expectedWords: [fullNameOf(account.givenName, account.surname)],
  }));
  for (const capture of layout.captured) {
    const addCapture = (user: SeededHubUserEntry) => add(capture.caseId, "trust", {
      seededUser: user.hubUserId, record: capture.rowId,
      trustStrip: trust(capture, capture.checked === "ai-suggested"
        ? { source: capture.source, checked: "ai-suggested", aiSuggestedFields: ["Summary"] }
        : { source: capture.source, checked: "confirmed" }),
    });
    // An AI-suggested capture is a draft, and a draft opens for its owner only (F-016 FR-020).
    if (capture.checked !== "ai-suggested") forUsersWhoSee("srih_interactions", capture, addCapture);
    else {
      const owner = users.find((user) => user.hubUserId === capture.ownerId);
      if (!owner) throw new Error(`design-system-no-draft-owner ${capture.caseId}`);
      addCapture(owner);
    }
  }

  // The interaction with three people in three roles; the system entries of the feed.
  forUsersWhoSee("srih_interactions", layout.multi, (user) => add(layout.multi.caseId, "feed", {
    seededUser: user.hubUserId, record: layout.multi.rowId, trustStrip: trust(layout.multi),
    expectedWords: layout.multi.linkRoles.map((entry) => `${fullNameOf(layout.people.find((person) => person.caseId === entry.person)!.given, layout.people.find((person) => person.caseId === entry.person)!.family)}: ${entry.roleName}`),
  }));
  for (const system of plan.multiPersonInteraction.systemEntries) add(system.caseId, "feed", { expectedWords: ["System", system.summary] });

  // Work records: the board column of each commitment and the pinned order of the list (overdue, due soon, the rest).
  for (const commitment of layout.commitments) {
    forUsersWhoSee("srih_commitments", commitment, (user) => add(commitment.caseId, "board", { seededUser: user.hubUserId, record: commitment.rowId, boardColumn: commitment.boardColumn }));
  }
  const groupOrder = ["overdue", "due-soon", "rest"];
  const pinned = [...layout.commitments].sort((first, second) => groupOrder.indexOf(first.pinnedGroup) - groupOrder.indexOf(second.pinnedGroup) || first.dueDate.localeCompare(second.dueDate) || first.caseId.localeCompare(second.caseId));
  forUsersWhoSee("srih_commitments", layout.commitments[0], (user) => add("DS-PIN-1", "pinned", {
    seededUser: user.hubUserId, pinnedOrder: pinned.map((commitment) => ({ record: commitment.rowId, group: commitment.pinnedGroup })),
  }));
  for (const risk of layout.risks) {
    forUsersWhoSee("srih_risks", risk, (user) => add(risk.caseId, "matrix", {
      seededUser: user.hubUserId, record: risk.rowId, matrixCell: { likelihood: risk.likelihood, consequence: risk.consequence },
    }));
  }

  // Count tiles (FR-057): counts and day counts only. "Open" is not done and not overdue; "Overdue" carries its status word.
  const overdue = layout.commitments.filter((commitment) => commitment.boardColumn === "Overdue").length;
  const open = layout.commitments.filter((commitment) => commitment.boardColumn === "Open" || commitment.boardColumn === "In progress").length;
  const thisQuarter = plan.trend.months.filter((month) => month.period >= plan.tiles.quarterStart).reduce((total, month) => total + month.count, 0);
  const tilePerson = layout.people.find((person) => person.caseId === plan.tiles.person)!;
  forUsersWhoSee("contacts", unitHeld, (user) => add(plan.tiles.caseId, "tiles", {
    seededUser: user.hubUserId, record: tilePerson.rowId,
    tiles: [
      { label: "Open commitments", number: open },
      { label: "Overdue", number: overdue, statusWord: "Overdue" },
      { label: "Interactions this quarter", number: thisQuarter },
      { label: "Issues", number: 0 },
    ],
  }));

  // The trend series and its table equivalent; a person with no series shows no chart.
  const trendPerson = layout.people.find((person) => person.caseId === plan.trend.person)!;
  const noSeriesPerson = layout.people.find((person) => person.caseId === plan.trend.noSeriesPerson)!;
  forUsersWhoSee("contacts", unitHeld, (user) => {
    add(plan.trend.caseId, "trend", { seededUser: user.hubUserId, record: trendPerson.rowId, trend: { label: plan.trend.label, points: plan.trend.months } });
    add(plan.trend.noSeriesCaseId, "trend", { seededUser: user.hubUserId, record: noSeriesPerson.rowId });
  });

  // Chips: topics, and the roles seen with their counts (never the person's own property); whether "Add" is shown.
  const chipPerson = layout.people.find((person) => person.caseId === plan.chips.person)!;
  // Roles seen count the confirmed links the user sees. The series person holds every link in the plan's monthly totals
  // (the meeting above included) in the role "Policy setter", so that count is the total of the months.
  const rolesSeen = new Map<string, number>([["Policy setter", plan.trend.months.reduce((total, month) => total + month.count, 0)]]);
  forUsersWhoSee("contacts", unitHeld, (user) => add(plan.chips.caseId, "chips", {
    seededUser: user.hubUserId, record: chipPerson.rowId,
    chips: [
      ...plan.chips.topics.map((words) => ({ kind: "topic", words })),
      ...[...rolesSeen.entries()].sort(([first], [second]) => first.localeCompare(second)).map(([role, count]) => ({ kind: "role", words: `${role} (${count})` })),
    ],
    addChipShown: user.roles.some((role) => plan.chips.rolesThatMayAddAChip.includes(role)),
  }));

  // Conversation rows: initials, relative time with the exact date, the unread mark; a preview never shows a hidden field.
  const conversationRows = plan.conversations.rows.map((row) => {
    const person = layout.people.find((candidate) => candidate.caseId === row.with)!;
    const date = new Date(Date.parse(`${plan.referenceDate}T00:00:00Z`) - row.daysBeforeT * 86_400_000);
    const initials = plan.names.find((name) => name.caseId === row.with)!.initials;
    return {
      initials, relativeTime: relativeTimeOf(row.daysBeforeT),
      exactDate: `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`, unread: row.unread, previewHasHiddenField: false as const, name: person.name,
    };
  }).map(({ name: _name, ...row }) => row);
  for (const { user } of profileUsers) add(plan.conversations.caseId, "conversations", { seededUser: user.hubUserId, conversationRows });

  // The hidden-level case: the chart, the list and the breadcrumb as each user sees them (the hidden level is left out).
  const { parent, child } = layout.hidden;
  for (const { user } of profileUsers) {
    const seesParent = sees(user, "accounts", parent);
    const seesChild = sees(user, "accounts", child);
    if (!seesChild && !seesParent) continue;
    const childNode = { id: child.rowId, name: child.name, children: [] };
    const chart = seesParent ? { id: parent.rowId, name: parent.name, children: seesChild ? [childNode] : [] } : childNode;
    add(plan.hiddenLevel.caseId, "hidden-level", {
      seededUser: user.hubUserId, record: child.rowId,
      hiddenLevel: { chart, list: chart, breadcrumb: seesParent ? [parent.name, child.name] : [child.name] },
    });
  }

  // A record with a field masked for a user without the column profile (F-006 AM-05).
  forUsersWhoSee("srih_interactions", layout.masked, (user) => add(plan.masked.caseId, "masked", {
    seededUser: user.hubUserId, record: layout.masked.rowId, expectedWords: user.holdsColumnProfile ? [] : [plan.masked.maskedField],
  }));

  // Build states (FR-055, FR-056, FR-059): eight, each feature merged alone, then not merged while the rest are.
  const features = plan.buildStates.features;
  const states = features.flatMap((feature) => [
    Object.fromEntries(features.map((other) => [other, other === feature ? "merged" : "not-merged"])),
    Object.fromEntries(features.map((other) => [other, other === feature ? "not-merged" : "merged"])),
  ]) as Array<Record<string, "merged" | "not-merged">>;
  const mergedIn = (state: Record<string, string>, feature: string | null) => feature === null || state[feature] === "merged";
  states.forEach((state, index) => {
    const caseId = `DS-BUILD-${index + 1}`;
    for (const { user } of profileUsers) {
      const base = { seededUser: user.hubUserId, buildState: state };
      add(caseId, "quick-links", { ...base, quickLinks: Object.entries(plan.buildStates.quickLinks).filter(([, feature]) => mergedIn(state, feature)).map(([name]) => name) });
      add(caseId, "tabs", { ...base, tabs: Object.entries(plan.buildStates.tabs).filter(([, feature]) => mergedIn(state, feature)).map(([name]) => name) });
      const mayCreate = user.roles.some((role) => plan.buildStates.quickActionRoles.includes(role));
      add(caseId, "quick-actions", {
        ...base,
        quickActions: Object.entries(plan.buildStates.quickActions)
          .filter(([name, feature]) => mergedIn(state, feature) && (name === "Follow" || mayCreate)).map(([name]) => name),
      });
    }
  });

  return { packVersion: inputs.packVersion, simulated: true, entries };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The relative time a row shows (FR-061): days up to 13, then whole weeks. */
export function relativeTimeOf(daysBefore: number): string {
  if (daysBefore < 1) return "Today";
  if (daysBefore === 1) return "1 day ago";
  if (daysBefore < 14) return `${daysBefore} days ago`;
  return `${Math.floor(daysBefore / 7)} weeks ago`;
}
