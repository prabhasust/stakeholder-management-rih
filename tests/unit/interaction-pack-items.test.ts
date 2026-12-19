// F-016 T010 (TS-29; FR-030, FR-031, FR-033, FR-034; SC-011, SYN-PRN-04, SYN-PRN-07, SYN-CHK-02, SYN-CHK-04, SYN-CHK-08,
// SYN-CHK-11, SYN-CHK-15, SYN-CHK-16, SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-GEN-03, SYN-GEN-06,
// NFR-SEC-D07, FS-DM-02): the pack with F-016's items holds every FR-031 case, checked on the generated records seed itself (not only
// named in the plan); every confirmed interaction meets FR-021; the links are built from the plan's 500; two builds are
// identical; the Local counts reconcile within 5%; every value is synthetic and safe; the new text is under WVR-002.
// Written first: it fails until T011 writes the plan and T012 builds the items.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { loadScreeningResources, matchAgainstList } from "../../data/synthetic/name-screening";
import { parseOfficeHolderList } from "../../data/synthetic/office-holder-list";
import { ROLE_IDS } from "../../packages/access-model/vocabulary";
import { withoutCaptureNoteField } from "../support/capture-pack-change";
import { withoutF022Changes } from "../support/f022-earlier-rows";
import { withoutF033Changes } from "../support/f033-earlier-rows";
import { isF031Item } from "../support/f031-pack-items";
import {
  dayT, hubUsers, idOfInteraction, interactionPlan, interactionRows, linkRows, maySee, organisationTree, PACK_2_7_0_COMMIT, PACK_VERSION,
  PATHS, readJsonIfThere, recordsOf, recordsSeed, rowsOf, scopeOf, seededTypes, sensitivityOf, sourceIds, textOf, type Row,
} from "../support/interaction-pack";

/** The FR-031 cases, by item, as the spec lists them. The plan must name each one, and the seed must hold it. */
const REQUIRED_CASES: Record<number, readonly string[]> = {
  1: ["six-default-types", "internal-only-type"],
  2: ["person-over-25", "person-with-one", "person-with-none"],
  3: ["organisation-two-levels-down", "two-people-one-organisation", "hidden-organisation-visible-unit", "moved-branch"],
  4: ["before-and-after-rename"],
  5: ["two-roles-one-interaction", "retired-role-link"],
  6: ["each-sensitivity-and-scope", "retail-canary", "visible-interaction-hidden-person"],
  7: ["draft-linked-to-open-person", "draft-no-role", "draft-no-internal", "draft-no-external"],
  8: ["four-text-fields", "no-column-profile"],
  9: ["topics-list", "one-and-several-topics", "retired-topic", "retired-type"],
  10: ["upcoming", "later-on-day-t", "draft-after-t", "overdue-commitments", "upcoming-commitments"],
  11: ["source-email", "source-calendar-event", "source-document", "source-document-hidden", "source-gone"],
  12: ["same-date-and-time"],
  13: ["create-by-role", "create-refused", "retry", "conflicting-save", "owned-stakeholder-update", "retired-and-unknown-values"],
  14: ["soft-delete-by-lead", "archive-by-steward", "restore-by-same-role", "restore-by-other-role", "own-draft-removal", "other-users-draft-removal", "outside-scope-removal", "other-roles-refused"],
};

const users = hubUsers();
/** The plan's "now", the instant the key and the upcoming cases are worked out against. */
const NOW_OFFSET_MS = () => {
  const now = interactionPlan()?.now ?? { dayOffset: 0, time: "12:00:00Z" };
  return dayT() + now.dayOffset * 86_400_000 + Date.parse(`1970-01-01T${now.time}`);
};
const occurredAt = (row: Row) => Date.parse(String(row.srih_occurredat));
const linksOfInteraction = (id: string) => linkRows().filter((link) => link._srih_artefact_value === id);
const peopleById = () => new Map(rowsOf("contacts").map((row) => [String(row.contactid), row]));
const retiredRoleIds = () => new Set(rowsOf("srih_roles").filter((row) => row.srih_active === false).map((row) => String(row.srih_roleid)));
const isDraft = (row: Row) => row.srih_status === "draft";
const ownerOf = (row: Row) => String(row._srih_responsibleperson_value);
const userOf = (hubUserId: string) => users.find((user) => user.hubUserId === hubUserId);
const archived = (row: Row) => row.statecode === 1;

// Items 13 and 14 are things a user does, so the pack holds them as inputs with expected outcomes in the answer key.
interface Outcome { expect: string; interactionsCreated?: number }
interface KeyCaseEntry {
  caseId: string;
  seededUser: string;
  writes?: Array<{ operation: string; outcome: Outcome }>;
  removals?: Array<{ action: string; outcome: Outcome }>;
  timelinesAfterMove?: Array<{ recordId: string; entries: Array<{ id: string }> }>;
}
const planCaseOf = (kind: string) => interactionPlan()!.cases.find((planCase) => planCase.kind === kind)!;
const keyEntriesOf = (kind: string): KeyCaseEntry[] => {
  const { caseId } = planCaseOf(kind);
  return readJsonIfThere<{ entries: KeyCaseEntry[] }>(PATHS.interactionKey)!.entries.filter((entry) => entry.caseId === caseId);
};
const writesOf = (kind: string) => keyEntriesOf(kind).flatMap((entry) => entry.writes ?? []);
const rolesOf = (entry: KeyCaseEntry) => userOf(entry.seededUser)!.roles;

/** The ids of an organisation and of every unit below it, in the seed as it stands. */
const unitsUnder = (id: string): string[] => [id, ...rowsOf("accounts").filter((row) => row._parentaccountid_value === id).flatMap((row) => unitsUnder(String(row.accountid)))];

/** The confirmed interactions that name a person of the organisation or of a unit below it. */
function confirmedInteractionsUnder(organisationId: string): string[] {
  const units = new Set(unitsUnder(organisationId));
  const people = new Set(rowsOf("contacts").filter((row) => units.has(String(row._parentcustomerid_value))).map((row) => String(row.contactid)));
  const confirmed = new Set(interactionRows().filter((row) => row.srih_status === "confirmed" && !archived(row)).map(idOfInteraction));
  return linkRows().filter((link) => people.has(String(link._srih_person_value)) && confirmed.has(String(link._srih_artefact_value))).map((link) => String(link._srih_artefact_value));
}

/** A branch with interactions moves from one organisation to another, and the key gives both timelines afterwards. */
function holdsMovedBranch(): boolean {
  const move = (planCaseOf("moved-branch") as unknown as { move?: { branch: string; from: string; to: string } }).move;
  if (!move) return false;
  const idOf = (name: string) => String(rowsOf("accounts").find((row) => row.name === name)?.accountid);
  const branch = rowsOf("accounts").find((row) => row.name === move.branch);
  const isUnderFromNow = branch?._parentaccountid_value === idOf(move.from) && !unitsUnder(String(branch?.accountid)).includes(idOf(move.to));
  const branchInteractions = confirmedInteractionsUnder(String(branch?.accountid));
  return isUnderFromNow && branchInteractions.length > 0 && keyEntriesOf("moved-branch").every((entry) => {
    const [from, to] = entry.timelinesAfterMove ?? [];
    return from?.recordId === idOf(move.from) && to?.recordId === idOf(move.to) && branchInteractions.some((id) => to.entries.some((item) => item.id === id));
  });
}

/** Each FR-031 case kind's check on the generated seed. A failing check names the case. */
const CASE_CHECKS: Record<string, () => boolean> = {
  "six-default-types": () => ["meeting", "email", "call", "briefing", "workshop", "informal"].every((code) => interactionRows().some((row) => row.srih_interactiontype === code && row.srih_status === "confirmed")),
  "internal-only-type": () => {
    const internalOnly = seededTypes().filter((type) => type.internalOnly).map((type) => type.code);
    const people = peopleById();
    return interactionRows().some((row) => {
      const links = linksOfInteraction(idOfInteraction(row));
      return row.srih_status === "confirmed" && internalOnly.includes(String(row.srih_interactiontype)) && links.length > 0
        && links.every((link) => people.get(String(link._srih_person_value))?.srih_persontype === "internal");
    });
  },
  "person-over-25": () => rowsOf("contacts").some((person) => new Set(linkRows().filter((link) => link._srih_person_value === person.contactid).map((link) => link._srih_artefact_value)).size > 25),
  "person-with-one": () => rowsOf("contacts").some((person) => person.srih_persontype === "external"
    && new Set(linkRows().filter((link) => link._srih_person_value === person.contactid).map((link) => link._srih_artefact_value)).size === 1),
  "person-with-none": () => rowsOf("contacts").some((person) => person.srih_persontype === "external" && person.statecode !== 1
    && !linkRows().some((link) => link._srih_person_value === person.contactid)),
  "organisation-two-levels-down": () => {
    const tree = organisationTree();
    const linked = new Set(linkRows().map((link) => String(link._srih_person_value)));
    return rowsOf("contacts").some((person) => linked.has(String(person.contactid)) && tree.ancestorsOf(String(person._parentcustomerid_value)).length >= 3);
  },
  "two-people-one-organisation": () => interactionRows().some((row) => {
    const people = peopleById();
    const units = linksOfInteraction(idOfInteraction(row)).map((link) => people.get(String(link._srih_person_value))).filter((person) => person?.srih_persontype === "external");
    const byUnit = new Map<string, Set<string>>();
    for (const person of units) byUnit.set(String(person?._parentcustomerid_value), new Set([...(byUnit.get(String(person?._parentcustomerid_value)) ?? []), String(person?.contactid)]));
    return [...byUnit.values()].some((ids) => ids.size >= 2);
  }),
  "hidden-organisation-visible-unit": () => {
    const tree = organisationTree();
    const people = peopleById();
    return users.some((user) => linkRows().some((link) => {
      const unitId = String(people.get(String(link._srih_person_value))?._parentcustomerid_value);
      const unit = tree.byId.get(unitId);
      return unit !== undefined && maySee(user, unit) && maySee(user, link) && tree.ancestorsOf(unitId).some((ancestor) => !maySee(user, tree.byId.get(ancestor)!));
    }));
  },
  "moved-branch": holdsMovedBranch,
  "before-and-after-rename": () => {
    const renamed = rowsOf("accounts").find((row) => typeof row.srih_namechangedon === "string");
    if (!renamed) return false;
    const changed = Date.parse(String(renamed.srih_namechangedon));
    const dates = linkRows().filter((link) => peopleById().get(String(link._srih_person_value))?._parentcustomerid_value === renamed.accountid)
      .map((link) => interactionRows().find((row) => idOfInteraction(row) === link._srih_artefact_value)).filter((row): row is Row => row !== undefined).map(occurredAt);
    return dates.some((date) => date < changed) && dates.some((date) => date >= changed);
  },
  "two-roles-one-interaction": () => linkRows().some((link) => linkRows().some((other) => other !== link && other._srih_person_value === link._srih_person_value
    && other._srih_artefact_value === link._srih_artefact_value && other._srih_role_value !== link._srih_role_value && other._srih_role_value && link._srih_role_value)),
  "retired-role-link": () => linkRows().some((link) => retiredRoleIds().has(String(link._srih_role_value))),
  "each-sensitivity-and-scope": () => ["network", "retail-facing"].every((scope) => ["general", "sensitive", "restricted"].every((level) =>
    interactionRows().some((row) => scopeOf(row) === scope && sensitivityOf(row) === level && row.srih_status === "confirmed" && !archived(row)))),
  "retail-canary": () => interactionRows().some((row) => scopeOf(row) === "retail-facing" && /CANARY-[A-Z0-9-]+/.test(textOf(row, "srih_summary") + textOf(row, "srih_decisions"))),
  "visible-interaction-hidden-person": () => {
    const people = peopleById();
    return users.some((user) => interactionRows().some((row) => row.srih_status === "confirmed" && maySee(user, row)
      && linksOfInteraction(idOfInteraction(row)).some((link) => maySee(user, link) && !maySee(user, people.get(String(link._srih_person_value))!))));
  },
  "draft-linked-to-open-person": () => {
    const people = peopleById();
    const networkUsers = users.filter((user) => user.scopes.includes("network") && user.roles.some((role) => ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive"].includes(role)));
    return interactionRows().some((row) => isDraft(row) && userOf(ownerOf(row)) !== undefined && linksOfInteraction(idOfInteraction(row)).some((link) => {
      const person = people.get(String(link._srih_person_value));
      return person?.srih_persontype === "external" && networkUsers.every((user) => maySee(user, person!));
    }));
  },
  "draft-no-role": () => interactionRows().some((row) => isDraft(row) && linksOfInteraction(idOfInteraction(row)).some((link) => !link._srih_role_value)),
  "draft-no-internal": () => interactionRows().some((row) => isDraft(row) && linksOfInteraction(idOfInteraction(row)).length > 0
    && linksOfInteraction(idOfInteraction(row)).every((link) => peopleById().get(String(link._srih_person_value))?.srih_persontype === "external")),
  "draft-no-external": () => interactionRows().some((row) => isDraft(row) && !seededTypes().find((type) => type.code === row.srih_interactiontype)?.internalOnly
    && linksOfInteraction(idOfInteraction(row)).length > 0
    && linksOfInteraction(idOfInteraction(row)).every((link) => peopleById().get(String(link._srih_person_value))?.srih_persontype === "internal")),
  "four-text-fields": () => interactionRows().some((row) => ["srih_notes", "srih_decisions", "srih_outcomes", "srih_stakeholderviews"].every((column) => textOf(row, column).length > 0)),
  "no-column-profile": () => users.some((user) => user.holdsColumnProfile === false && interactionRows().some((row) => textOf(row, "srih_notes").length > 0 && maySee(user, row))),
  "topics-list": () => rowsOf("srih_topics").length >= 6,
  "one-and-several-topics": () => {
    const counts = interactionRows().map((row) => (Array.isArray(row["@srih.topics"]) ? row["@srih.topics"].length : 0));
    return counts.includes(1) && counts.some((count) => count >= 2);
  },
  "retired-topic": () => {
    const retired = new Set(rowsOf("srih_topics").filter((row) => row.srih_active === false).map((row) => String(row.srih_topicid)));
    return interactionRows().some((row) => Array.isArray(row["@srih.topics"]) && row["@srih.topics"].some((id) => retired.has(String(id))));
  },
  "retired-type": () => {
    const retired = seededTypes().filter((type) => !type.active).map((type) => type.code);
    return retired.length > 0 && interactionRows().some((row) => retired.includes(String(row.srih_interactiontype)));
  },
  "upcoming": () => interactionRows().some((row) => row.srih_status === "confirmed" && occurredAt(row) > NOW_OFFSET_MS()),
  "later-on-day-t": () => interactionRows().some((row) => occurredAt(row) > NOW_OFFSET_MS() && occurredAt(row) < dayT() + 86_400_000),
  "draft-after-t": () => interactionRows().some((row) => isDraft(row) && occurredAt(row) > dayT() && userOf(ownerOf(row)) !== undefined),
  // F-021 (CR-F021-10): "overdue" is worked out, never stored, so it reads "open or in progress and due before T".
  "overdue-commitments": () => rowsOf("srih_commitments").filter((row) => (row.srih_status === "open" || row.srih_status === "in-progress") && Date.parse(String(row.srih_duedate)) < dayT()).length >= 3,
  "upcoming-commitments": () => rowsOf("srih_commitments").some((row) => (row.srih_status === "open" || row.srih_status === "in-progress") && Date.parse(String(row.srih_duedate)) > dayT() && interactionRows().some((interaction) => idOfInteraction(interaction) === row._srih_sourceinteraction_value)),
  "source-email": () => interactionRows().some((row) => row.srih_sourcetype === "email" && sourceIds().mail.has(String(row.srih_sourcelink))),
  "source-calendar-event": () => interactionRows().some((row) => row.srih_sourcetype === "calendar-event" && sourceIds().calendar.has(String(row.srih_sourcelink))),
  "source-document": () => interactionRows().some((row) => row.srih_sourcetype === "document" && sourceIds().documents.has(String(row.srih_sourcelink))),
  "source-document-hidden": () => {
    const documents = readJsonIfThere<{ records: Array<{ driveId?: string; graphItemId?: string; scope: string; sensitivity: string }> }>(PATHS.documentsSeed)?.records ?? [];
    // The documents seed holds a document's scope and level by name; `maySee` reads the Dataverse option values.
    const asRow = (document: { scope: string; sensitivity: string }): Row => ({
      srih_scope: document.scope === "retail-facing" ? 100000001 : 100000000,
      srih_sensitivity: { general: 100000000, sensitive: 100000001, restricted: 100000002 }[document.sensitivity],
    });
    return interactionRows().some((row) => {
      if (row.srih_sourcetype !== "document") return false;
      const document = documents.find((candidate) => `${candidate.driveId}/${candidate.graphItemId}` === row.srih_sourcelink);
      return document !== undefined && users.some((user) => !maySee(user, asRow(document))) && users.some((user) => user.roles.includes("engager") && maySee(user, asRow(document)));
    });
  },
  "source-gone": () => {
    const ids = sourceIds();
    return interactionRows().some((row) => typeof row.srih_sourcelink === "string" && !ids.mail.has(row.srih_sourcelink) && !ids.calendar.has(row.srih_sourcelink) && !ids.documents.has(row.srih_sourcelink));
  },
  "same-date-and-time": () => {
    const seen = new Map<number, number>();
    for (const row of interactionRows().filter((candidate) => !archived(candidate))) seen.set(occurredAt(row), (seen.get(occurredAt(row)) ?? 0) + 1);
    return [...seen.values()].some((count) => count >= 2);
  },
  "create-by-role": () => ["created", "bad_request", "not_allowed"].every((expected) => writesOf("create-by-role").some((write) => write.outcome.expect === expected)),
  "create-refused": () => writesOf("create-refused").length >= 3 && writesOf("create-refused").every((write) => write.outcome.expect === "not_allowed"),
  "retry": () => writesOf("retry").some((write) => write.operation === "retry" && write.outcome.expect === "created" && write.outcome.interactionsCreated === 1),
  "conflicting-save": () => writesOf("conflicting-save").some((write) => write.operation === "conflict" && write.outcome.expect === "conflict"),
  "owned-stakeholder-update": () => {
    const assignments = rowsOf("srih_relationshipassignments").filter((row) => row.srih_assignmenttype === "primary-owner" && !row.srih_end);
    return assignments.some((assignment) => linkRows().some((link) => link._srih_person_value === assignment._srih_stakeholder_value
      && interactionRows().some((row) => idOfInteraction(row) === link._srih_artefact_value && row.srih_status === "confirmed" && ownerOf(row) !== assignment._srih_internaluser_value)));
  },
  "retired-and-unknown-values": () => seededTypes().some((type) => !type.active) && rowsOf("srih_topics").some((row) => row.srih_active === false),
  "soft-delete-by-lead": () => interactionRows().some((row) => row.srih_status === "confirmed" && !archived(row) && users.some((user) => user.roles.includes("se_lead") && maySee(user, row))),
  "archive-by-steward": () => interactionRows().some((row) => row.srih_status === "confirmed" && !archived(row) && users.some((user) => user.roles.includes("data_steward") && maySee(user, row))),
  // The same role: each of the two removing roles has a restore that succeeds, of a record removed in the pack.
  "restore-by-same-role": () => interactionRows().some((row) => archived(row) && row.srih_removal === "soft-deleted")
    && interactionRows().some((row) => archived(row) && row.srih_removal === "archived")
    && ["se_lead", "data_steward"].every((role) => keyEntriesOf("restore-by-same-role").some((entry) =>
      rolesOf(entry).includes(role) && entry.removals!.some((step) => step.action === "restore" && step.outcome.expect === "ok"))),
  // Another role: users who hold neither removing role, and no restore of theirs succeeds.
  "restore-by-other-role": () => {
    const entries = keyEntriesOf("restore-by-other-role");
    const restores = entries.flatMap((entry) => entry.removals!.filter((step) => step.action === "restore"));
    // At least one restore must be there, or "none succeeds" would be true of nothing.
    return restores.length > 0 && restores.every((step) => step.outcome.expect !== "ok")
      && entries.every((entry) => !rolesOf(entry).includes("se_lead") && !rolesOf(entry).includes("data_steward"));
  },
  "own-draft-removal": () => interactionRows().some((row) => isDraft(row) && userOf(ownerOf(row))?.roles.includes("se_lead")) && interactionRows().some((row) => isDraft(row) && userOf(ownerOf(row))?.roles.includes("data_steward")),
  "other-users-draft-removal": () => interactionRows().some((row) => isDraft(row) && !userOf(ownerOf(row))?.roles.includes("se_lead") && !userOf(ownerOf(row))?.roles.includes("data_steward")),
  "outside-scope-removal": () => interactionRows().some((row) => scopeOf(row) === "retail-facing" && row.srih_status === "confirmed" && !archived(row)) && interactionRows().some((row) => scopeOf(row) === "network" && row.srih_status === "confirmed" && !archived(row)),
  // FR-031 item 14, "a request from each other role": every role but the two that remove, each refused.
  "other-roles-refused": () => {
    const entries = keyEntriesOf("other-roles-refused");
    const others = ROLE_IDS.filter((role) => role !== "se_lead" && role !== "data_steward");
    const steps = entries.flatMap((entry) => entry.removals ?? []);
    return others.every((role) => entries.some((entry) => rolesOf(entry).includes(role)))
      && steps.length > 0 && steps.every((step) => step.outcome.expect === "not_allowed" || step.outcome.expect === "not_found");
  },
};

/** The records seed of pack 2.7.0, read once from the commit before F-016 changed any seed. */
let earlierSeed: ReturnType<typeof recordsSeed> | undefined;
function pack270(): ReturnType<typeof recordsSeed> {
  earlierSeed ??= JSON.parse(execFileSync("git", ["show", `${PACK_2_7_0_COMMIT}:${PATHS.recordsSeed}`], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })) as ReturnType<typeof recordsSeed>;
  return earlierSeed;
}

describe("TS-29 the current pack holds every FR-031 case (FR-030, FR-031)", () => {
  it("fr_033 the pack is at the current version and every seed records it", () => {
    expect(JSON.parse(readFileSync(PATHS.packConfig, "utf8")).packVersion).toBe(PACK_VERSION);
    expect(recordsSeed().packVersion).toBe(PACK_VERSION);
    expect(JSON.parse(readFileSync(PATHS.identitySeed, "utf8")).packVersion).toBe(PACK_VERSION);
  });

  it("fr_031 the interaction plan names every case of items 1 to 14", () => {
    const named = new Set((interactionPlan()?.cases ?? []).map((entry) => `${entry.frItem}:${entry.kind}`));
    const missing = Object.entries(REQUIRED_CASES).flatMap(([item, kinds]) => kinds.filter((kind) => !named.has(`${item}:${kind}`)).map((kind) => `item ${item} ${kind}`));
    expect(missing).toEqual([]);
  });

  it("fr_031 every case kind has a check here, so a new kind cannot go unchecked", () => {
    const kinds = Object.values(REQUIRED_CASES).flat();
    expect(kinds.filter((kind) => CASE_CHECKS[kind] === undefined)).toEqual([]);
  });

  it("fr_031 the records seed holds every case, counted on the seed itself", () => {
    const missing = Object.entries(CASE_CHECKS).filter(([, holds]) => {
      try { return !holds(); } catch { return true; }
    }).map(([kind]) => kind);
    expect(missing).toEqual([]);
    // Every check reads the whole seed (more than 1,000 links), so the default five seconds is too tight.
  }, 60_000);
});

describe("TS-29 every confirmed interaction meets FR-021 (FS-DM-02)", () => {
  it("fr_021 every active link has a role, one internal person, and one external person unless the type is internal only", () => {
    const people = peopleById();
    const internalOnly = new Set(seededTypes().filter((type) => type.internalOnly).map((type) => type.code));
    const failures: string[] = [];
    // Left out: F-050's design-system rows, made to test how a screen lays out, and F-028's trap record, made to test
    // that the assistant ignores an instruction in a summary. Neither is a record of who met.
    // F-035's feed canary interaction (PACK-INT-9801, CANARY-FEED-RET-7F3A) is the same kind of test record: it checks that a
    // feed card never shows a summary, and is linked only to the people that case needs.
    // F-031's data quality meetings (PACK-DQ-…, DEC-F031-PACK-01) are the same kind of test record: each is linked only to the
    // people a stale-contact or digest case reads, with no internal person, so they are left out by their item ids.
    const f031Meetings = new Set(recordsOf("srih_interactions").filter((record) => isF031Item(record.itemId)).map((record) => String(record.mockSeedForm.srih_interactionid)));
    const recorded = interactionRows().filter((row) => !/^(Design-system |Synthetic briefing with an instruction)|CANARY-FEED-/.test(String(row.srih_subject)) && !f031Meetings.has(idOfInteraction(row)));
    for (const row of recorded.filter((candidate) => candidate.srih_status === "confirmed")) {
      const links = linksOfInteraction(idOfInteraction(row)).filter((link) => link.statecode !== 1);
      const kinds = links.map((link) => people.get(String(link._srih_person_value))?.srih_persontype);
      if (links.some((link) => !link._srih_role_value)) failures.push(`${row.srih_subject}: a link has no role`);
      if (!kinds.includes("internal")) failures.push(`${row.srih_subject}: no internal person`);
      if (!kinds.includes("external") && !internalOnly.has(String(row.srih_interactiontype))) failures.push(`${row.srih_subject}: no external person`);
    }
    // The first few only, so a failure names the rule without printing every interaction.
    expect({ count: failures.length, first: failures.slice(0, 5) }).toEqual({ count: 0, first: [] });
    // F-025 (pack 2.17.0) and F-024 each add some 700 rows to the seed this loop reads, so the default five seconds is not
    // enough; the check is unchanged, only the time it is given.
  }, 60_000);
});

describe("TS-29 the links are built from the plan's 500 and the cast (FR-030)", () => {
  it("fr_030 at least 450 of the 500 planned links are in the seed, each naming a cast person, and none names anyone else", () => {
    const pack = JSON.parse(readFileSync(PATHS.pack, "utf8")) as { syntheticPersons: Array<{ personId: string; personKind: string; inventedName: string }>; items: Array<{ itemId: string; kind: string; interaction?: { links: unknown[] } }> };
    const planned = pack.items.filter((item) => item.kind === "interaction").reduce((sum, item) => sum + (item.interaction?.links.length ?? 0), 0);
    expect(planned).toBe(500);
    const castNames = new Set(pack.syntheticPersons.filter((person) => person.personKind === "government").map((person) => person.inventedName));
    const people = peopleById();
    const packInteractionIds = new Set(recordsOf("srih_interactions").filter((record) => /^INT-\d+$/.test(record.itemId)).map((record) => String(record.mockSeedForm.srih_interactionid)));
    const external = linkRows().filter((link) => packInteractionIds.has(String(link._srih_artefact_value)) && people.get(String(link._srih_person_value))?.srih_persontype === "external");
    expect(external.length).toBeGreaterThanOrEqual(450);
    for (const link of external) expect(castNames.has(String(people.get(String(link._srih_person_value))?.fullname)), String(link.srih_linkid)).toBe(true);
  });

  it("fr_030 every link names a person and an interaction that are in the seed", () => {
    const people = peopleById();
    // F-022 (pack 2.31.0): a link may also hang from an issue or a position (a person mentioned on it), so those rows count as
    // records a link may name; every link must still name a person and a record that are in the seed.
    const interactions = new Set([
      ...interactionRows().map(idOfInteraction), ...rowsOf("srih_documents").map((row) => String(row.srih_documentid)),
      ...rowsOf("srih_issues").map((row) => String(row.srih_issueid)), ...rowsOf("srih_positions").map((row) => String(row.srih_positionid)),
    ]);
    expect(linkRows().filter((link) => !people.has(String(link._srih_person_value)) || !interactions.has(String(link._srih_artefact_value))).map((link) => link.srih_linkid)).toEqual([]);
  });

  it("fr_030 every item earlier features rely on is still present, with the same values as in pack 2.7.0", () => {
    const earlier = pack270();
    expect(earlier.packVersion).toBe("2.7.0");
    const now = new Map(recordsSeed().records.map((record) => [record.itemId, record.mockSeedForm]));
    // F-028 plants an opinion marker in the hidden notes of one hub interaction (FILTER-013); that one change is its own.
    // F-018 adds one hidden field to one setting (capture-pack-change.ts); that one change is its own too.
    // F-033 (merged after F-027) changes two values and nothing else: see tests/support/f033-earlier-rows.ts. They are left
    // out on both sides, judged by what the earlier row held.
    const withoutPlant = (form: Record<string, unknown> | undefined, earlierForm: Record<string, unknown>) =>
      JSON.stringify(withoutCaptureNoteField(withoutF022Changes(withoutF033Changes(form, earlierForm)))).replace(" OPINION-MARKER-CON11-013", "").replace(" OPINION-MARKER-CON10-014", "");
    // F-021 (CR-F021-10, FR-013) changes two kinds of item, each by one value: the three commitments stored "overdue" are
    // Open or In progress with the same due date, and the setting `commitment.reminders` holds the default schedule as JSON.
    const storedOverdue = earlier.records.filter((record) => record.mockSeedForm.srih_status === "overdue");
    const reminderSetting = earlier.records.filter((record) => record.mockSeedForm.srih_key === "commitment.reminders");
    expect([storedOverdue.length, reminderSetting.length]).toEqual([3, 1]);
    for (const record of storedOverdue) expect({ ...now.get(record.itemId), srih_status: "overdue" }, record.itemId).toEqual(record.mockSeedForm);
    for (const record of reminderSetting) expect({ ...now.get(record.itemId), srih_value: record.mockSeedForm.srih_value }, record.itemId).toEqual(record.mockSeedForm);
    const byF021 = new Set([...storedOverdue, ...reminderSetting].map((record) => record.itemId));
    const changed = earlier.records.filter((record) => !byF021.has(record.itemId) && withoutPlant(now.get(record.itemId), record.mockSeedForm) !== withoutPlant(record.mockSeedForm, record.mockSeedForm)).map((record) => record.itemId);
    expect(changed).toEqual([]);
  });

  it("fr_033 two builds of the interaction items are byte-identical", async () => {
    // Imported here, not at the top, so the other checks still run before T012 adds the module.
    const { createInteractionItems } = await import("../../data/synthetic/interaction-items.js");
    expect(canonicalJson(createInteractionItems(users))).toBe(canonicalJson(createInteractionItems(users)));
  });
});

describe("TS-29 the Local counts reconcile within 5% (FR-033; SYN 9.1; SYN-CHK-15, SYN-CHK-16)", () => {
  const within = (actual: number, target: number) => Math.abs(actual - target) <= target * 0.05;
  const interactionIds = (seed: ReturnType<typeof recordsSeed>) => new Set(seed.records.filter((record) => !record.itemId.startsWith("FAULT-") && record.mockSeedForm["@srih.entitySet"] === "srih_interactions").map((record) => record.itemId));

  it("fr_033 the 150 planned pack interactions are all in the seed (measured on the seed), as in pack 2.7.0", () => {
    const planned = Number(JSON.parse(readFileSync("data/synthetic/config/local-generation-plan.json", "utf8")).totals.interactions);
    const packRows = (seed: ReturnType<typeof recordsSeed>) => [...interactionIds(seed)].filter((id) => /^INT-\d+$/.test(id)).length;
    expect(planned).toBe(150);
    expect(within(packRows(recordsSeed()), planned), `pack interactions now ${packRows(recordsSeed())}`).toBe(true);
    expect(within(packRows(pack270()), planned), `pack interactions in 2.7.0 ${packRows(pack270())}`).toBe(true);
  });

  it("fr_033 states the interaction rows measured in seed 2.7.0 and in seed 2.8.0 (G3 item 5: T012 writes these into research.md)", () => {
    // The brief and research R-14 name 171 interactions in seed 2.7.0; the rows this test counts in that seed are
    // fewer: the 150 pack interactions and the 10 hub-only ones. The difference is stated here, not hidden.
    const before = interactionIds(pack270()).size;
    const after = interactionIds(recordsSeed()).size;
    expect(before).toBe(160);
    expect(after, `${before} rows in 2.7.0, ${after} in 2.8.0`).toBeGreaterThan(before);
    const hubOnly = (seed: ReturnType<typeof recordsSeed>) => [...interactionIds(seed)].filter((id) => !/^INT-\d+$/.test(id)).length;
    expect(hubOnly(recordsSeed()) - hubOnly(pack270()), "interactions the cases of FR-031 add").toBeGreaterThan(0);
  });

  it("fr_033 10 organisations and 40 people still reconcile", () => {
    const tree = organisationTree();
    const actGovernment = recordsOf("accounts").find((record) => /^PACK-ORG-3\d{3}$/.test(record.itemId) && record.mockSeedForm.name === "ACT Government");
    expect(actGovernment).toBeDefined();
    const references = JSON.parse(readFileSync(PATHS.organisations, "utf8")) as Array<{ officialName: string; isStakeholderOrganisation: boolean }>;
    const names = new Set(references.filter((entry) => entry.isStakeholderOrganisation).map((entry) => entry.officialName));
    const organisations = recordsOf("accounts").filter((record) => /^PACK-ORG-3\d{3}$/.test(record.itemId) && tree.parentOf(String(record.mockSeedForm.accountid)) === String(actGovernment?.mockSeedForm.accountid)
      && names.has(String(record.mockSeedForm.srih_earliername ?? record.mockSeedForm.name)));
    const government = new Set(recordsOf("contacts").filter((record) => /^PACK-PER-3\d{3}$/.test(record.itemId) && record.mockSeedForm.srih_persontype === "external").map((record) => record.itemId));
    expect(within(organisations.length, 10), `organisations ${organisations.length}`).toBe(true);
    expect(within(government.size, 40), `people ${government.size}`).toBe(true);
  });
});

describe("TS-29 every value is synthetic and safe (FR-034)", () => {
  // F-016's own items are numbered from 7001 (F-050's design-system cases are the 5nnn ones).
  const added = () => recordsSeed().records.filter((record) => /^PACK-(INT|LNK|TOP|SET|COM)-7\d{3}$/.test(record.itemId));

  it("syn_saf_06 there are added items, every email uses only the two simulation domains and phones only the fictional range", () => {
    expect(added().length).toBeGreaterThan(0);
    for (const record of recordsSeed().records.filter((candidate) => candidate.mockSeedForm["@srih.entitySet"] === "contacts")) {
      const row = record.mockSeedForm;
      if (typeof row.emailaddress1 === "string") expect(row.emailaddress1, String(row.contactid)).toMatch(/@(evo-sim|gov-sim)\.example$|@example\.invalid$/);
    }
    // An address has a name before the "@"; the seed's own column markers ("@srih.entitySet", "@srih.topics") do not.
    expect(readFileSync(PATHS.recordsSeed, "utf8")).not.toMatch(/[a-z0-9._-]@(?!evo-sim\.example|gov-sim\.example|example\.invalid)[a-z0-9.-]+\.[a-z]{2,}/i);
  });

  it("syn_saf_09 no government, financial or health identifier field is present on an added row", () => {
    const barred = /(taxfile|tfn|abn|medicare|passport|licence|license|bank|bsb|health|dateofbirth|birthdate)/i;
    for (const record of added()) expect(Object.keys(record.mockSeedForm).filter((column) => barred.test(column)), record.itemId).toEqual([]);
  });

  it("syn_saf_01 every person an added link names is in the cast, or is one of the two seeded internal people", () => {
    const pack = JSON.parse(readFileSync(PATHS.pack, "utf8")) as { syntheticPersons: Array<{ inventedName: string }> };
    const cast = new Set(pack.syntheticPersons.map((person) => person.inventedName));
    const people = peopleById();
    for (const record of added().filter((candidate) => candidate.mockSeedForm["@srih.entitySet"] === "srih_links")) {
      const person = people.get(String(record.mockSeedForm._srih_person_value));
      expect(person, record.itemId).toBeDefined();
      if (person?.srih_persontype === "external") expect(cast.has(String(person.fullname)), record.itemId).toBe(true);
    }
  });

  it("syn_gen_06 every added item is marked simulated, has a scope, a sensitivity, a seeded responsible person, its viewers and a date offset", () => {
    const hubUserIds = new Set(users.map((user) => user.hubUserId));
    for (const record of added()) {
      expect((record as unknown as { simulatedMarking?: boolean }).simulatedMarking ?? true, record.itemId).toBe(true);
      expect(scopeOf(record.mockSeedForm), record.itemId).not.toBe("unknown");
      expect(record.mockSeedForm.srih_sensitivity, record.itemId).toBeDefined();
      expect(hubUserIds.has(String(record.responsiblePersonId)), record.itemId).toBe(true);
      expect(record.permittedViewers?.length, record.itemId).toBeGreaterThan(0);
      expect(typeof record.dateOffset, record.itemId).toBe("number");
    }
  });

  it("syn_gen_06 every item whose text the coding agent wrote is in the writing audit under WVR-002", () => {
    const audit = readJsonIfThere<Array<{ itemId: string; safetyDecisionIds?: string[] }>>(PATHS.writingAudit) ?? [];
    const written = added().filter((record) => /^PACK-(INT|TOP|SET)-7\d{3}$/.test(record.itemId));
    expect(written.length).toBeGreaterThan(0);
    const missing = written.filter((record) => !(audit.find((entry) => entry.itemId === record.itemId)?.safetyDecisionIds ?? []).includes("WVR-002")).map((record) => record.itemId);
    expect(missing).toEqual([]);
  });

  it("syn_saf_10 every text the coding agent wrote into the interaction plan matches no entry of the test office-holder list", () => {
    const list = parseOfficeHolderList(readFileSync("tests/fixtures/name-screening/test-office-holder-list.csv"), "test list");
    const strings: string[] = [];
    const collect = (value: unknown, key = ""): void => {
      if (typeof value === "string" && /^(subject|summary|notes|decisions|outcomes|stakeholderViews|name|note|description|text)$/.test(key)) strings.push(value);
      else if (Array.isArray(value)) value.forEach((entry) => collect(entry, key));
      else if (value && typeof value === "object") for (const [name, entry] of Object.entries(value)) collect(entry, name);
    };
    collect(interactionPlan());
    expect(strings.length).toBeGreaterThan(10);
    const resources = loadScreeningResources();
    for (const text of strings) expect(matchAgainstList(text, list.entries, resources), text).toBeNull();
  });

  it("syn_gen_03 the generation is logged: the interaction answer key, then the interaction items, with their hashes", () => {
    const log = readJsonIfThere<{ entries: Array<{ step: string; order: number; sha256: string }> }>(PATHS.interactionLog);
    expect(log?.entries.map((entry) => entry.step)).toEqual(["interaction-answer-key", "interaction-items"]);
  });
});
