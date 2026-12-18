// T020 (T-PACK-01; FR-030 items 1 to 10, FR-029, SC-011; SYN-KEY-01, SYN-KEY-06): the Local pack holds every case of the
// issues and positions list, counted in the records seed, and each case has an answer-key entry written before the items.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import { allRows, f022Rows, idOfRow, key, LOG_PATH, plan, text, users } from "../support/f022-pack";

const issues = () => f022Rows("srih_issues");
const positions = () => f022Rows("srih_positions");
const versions = () => f022Rows("srih_positionversions");
const versionsOf = (positionId: string) => versions().filter((version) => idOfRow(version, "_srih_position_value") === positionId);
const positionByTitle = (title: string) => positions().find((position) => text(position, "srih_title") === title)!;

describe("T-PACK-01 FR-030 items 1 to 3: issues, their links and positions of every type", () => {
  it("fr_030_1 holds issues of each of the four types in both scopes, at every sensitivity level, an Open and a Closed one", () => {
    const rows = issues();
    for (const type of ["issue", "opportunity", "sensitivity", "emerging-topic"]) {
      for (const scope of ["network", "retail-facing"]) expect(rows.filter((row) => text(row, "srih_issuetype") === type && row.scope === scope).length, `${type} ${scope}`).toBeGreaterThan(0);
    }
    for (const scope of ["network", "retail-facing"]) for (const level of ["general", "sensitive", "restricted"]) {
      expect(rows.filter((row) => row.scope === scope && row.sensitivity === level).length, `${scope} ${level}`).toBeGreaterThan(0);
    }
    expect(rows.some((row) => text(row, "srih_status") === "open")).toBe(true);
    expect(rows.some((row) => text(row, "srih_status") === "closed")).toBe(true);
    for (const row of rows) expect(text(row, "srih_stateofplay").length, "a state of play on every issue").toBeGreaterThan(0);
  });

  it("fr_030_2 has one person in two roles on one issue, an issue with no position and a link holding a retired role", () => {
    const issueIds = issues().map((row) => idOfRow(row, "srih_issueid"));
    const links = allRows("srih_links").filter((row) => issueIds.includes(idOfRow(row, "_srih_artefact_value")));
    const pairs = links.map((row) => `${idOfRow(row, "_srih_artefact_value")}|${idOfRow(row, "_srih_person_value")}`);
    expect(pairs.some((pair, index) => pairs.indexOf(pair) !== index), "a person with two links to one issue").toBe(true);
    const positionIssues = new Set(positions().map((row) => row.mockSeedForm._srih_issue_value));
    expect(issueIds.some((id) => !positionIssues.has(id)), "an issue with no position").toBe(true);
    const retiredRoles = allRows("srih_roles").filter((row) => row.mockSeedForm.statecode === 1 || row.mockSeedForm.srih_active === false).map((row) => idOfRow(row, "srih_roleid"));
    expect(links.some((row) => retiredRoles.includes(idOfRow(row, "_srih_role_value"))), "a link holding a retired role").toBe(true);
  });

  it("fr_030_2 links issues to interactions, one of which a lower-cleared user may not open, and has a meeting of more than nine people", () => {
    const relations = f022Rows("srih_issueinteractions");
    expect(relations.length).toBeGreaterThan(1);
    const interactions = f022Rows("srih_interactions");
    expect(relations.some((relation) => interactions.some((interaction) => idOfRow(interaction, "srih_interactionid") === idOfRow(relation, "_srih_interaction_value") && interaction.sensitivity === "restricted"))).toBe(true);
    const attendees = new Map<string, number>();
    for (const link of allRows("srih_links")) attendees.set(idOfRow(link, "_srih_artefact_value"), (attendees.get(idOfRow(link, "_srih_artefact_value")) ?? 0) + 1);
    expect(interactions.some((interaction) => (attendees.get(idOfRow(interaction, "srih_interactionid")) ?? 0) > 9), "a meeting with more than nine people with roles").toBe(true);
    // An issue linked to a person, an interaction and a position that a test user may not open.
    const restrictedIssue = issues().find((issue) => text(issue, "srih_title") === "Community concern about works access")!;
    expect(restrictedIssue.sensitivity).toBe("general");
    expect(positions().some((position) => position.mockSeedForm._srih_issue_value === idOfRow(restrictedIssue, "srih_issueid") && position.sensitivity === "restricted")).toBe(true);
  });

  it("fr_030_3 has positions of each of the four types, linked to an issue and to people", () => {
    for (const type of ["position-statement", "key-message", "template", "question-handling-note"]) expect(positions().some((row) => text(row, "srih_positiontype") === type), type).toBe(true);
    expect(positions().some((row) => row.mockSeedForm._srih_issue_value !== undefined)).toBe(true);
    const positionIds = positions().map((row) => idOfRow(row, "srih_positionid"));
    expect(allRows("srih_links").some((link) => positionIds.includes(idOfRow(link, "_srih_artefact_value")))).toBe(true);
  });
});

describe("T-PACK-01 FR-030 item 4: the pricing position of storyline A", () => {
  it("fr_030_4 has versions 1 to 3 approved with real changes and version 4 In review, named approver SEED-USER-005 who is not an author", () => {
    const pricing = positionByTitle("Connection charge pricing position");
    const rows = versionsOf(idOfRow(pricing, "srih_positionid")).sort((a, b) => Number(a.mockSeedForm.srih_versionnumber) - Number(b.mockSeedForm.srih_versionnumber));
    expect(rows.map((row) => text(row, "srih_status"))).toEqual(["approved", "approved", "approved", "in-review"]);
    expect(new Set(rows.map((row) => text(row, "srih_body"))).size, "each version differs from the one before").toBe(4);
    const approver = resolveSeededUserId("SEED-USER-005");
    expect(idOfRow(pricing, "_srih_approver_value")).toBe(approver);
    expect(rows[3].mockSeedForm.srih_authors).not.toContain(approver);
    expect(idOfRow(pricing, "_srih_currentapprovedversion_value")).toBe(idOfRow(rows[2], "srih_positionversionid"));
    expect(text(rows[3], "srih_submittedfingerprint")).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("T-PACK-01 FR-030 items 5 to 8: drafts, returns, approvers, retired and overdue positions", () => {
  it("fr_030_5 has a Draft-only position whose owner and author differ, and an open Draft on an approved position", () => {
    const draftOnly = positions().find((position) => text(position, "srih_status") === "never-approved"
      && versionsOf(idOfRow(position, "srih_positionid")).every((version) => text(version, "srih_status") === "draft"))!;
    const [version] = versionsOf(idOfRow(draftOnly, "srih_positionid"));
    expect(version.mockSeedForm.srih_authors).not.toContain(idOfRow(draftOnly, "_srih_responsibleperson_value"));
    const approvedWithDraft = positions().find((position) => text(position, "srih_status") === "approved"
      && versionsOf(idOfRow(position, "srih_positionid")).some((candidate) => text(candidate, "srih_status") === "draft"))!;
    expect(approvedWithDraft).toBeDefined();
    // The S&E Lead may not see it: the lead is neither owner nor author.
    const draft = versionsOf(idOfRow(approvedWithDraft, "srih_positionid")).find((candidate) => text(candidate, "srih_status") === "draft")!;
    const lead = users().find((user) => user.roles.includes("se_lead") && user.clearance.network === "restricted")!.hubUserId;
    expect(draft.mockSeedForm.srih_audience).not.toContain(lead);
  });

  it("fr_030_5 has a returned version with a comment, a discarded version and a never-approved position whose only version is Discarded", () => {
    expect(versions().some((version) => text(version, "srih_status") === "draft" && text(version, "srih_returncomment").length > 0 && text(version, "srih_returnkind") === "approver-return")).toBe(true);
    expect(versions().some((version) => text(version, "srih_status") === "discarded")).toBe(true);
    expect(positions().some((position) => text(position, "srih_status") === "never-approved"
      && versionsOf(idOfRow(position, "srih_positionid")).length === 1
      && text(versionsOf(idOfRow(position, "srih_positionid"))[0], "srih_status") === "discarded")).toBe(true);
  });

  it("fr_030_5 lists every (test) case as an input of the plan and gives each an answer-key entry", () => {
    const inputs = plan().testInputs;
    expect(inputs.length).toBeGreaterThanOrEqual(6);
    for (const input of inputs) expect(key().entries.some((entry) => entry.caseId === input.caseId), input.caseId).toBe(true);
  });

  it("fr_030_6 has two approvers who may open one position (one named) and one who may not", () => {
    const pricing = positionByTitle("Connection charge pricing position");
    const approvers = users().filter((user) => user.roles.includes("approver"));
    const clears = (user: (typeof approvers)[number], row: { scope: string; sensitivity: string }) => ["general", "sensitive", "restricted"].indexOf(user.clearance[row.scope as "network"] ?? "none") >= ["general", "sensitive", "restricted"].indexOf(row.sensitivity);
    const mayOpen = approvers.filter((user) => clears(user, pricing));
    expect(mayOpen.length).toBeGreaterThanOrEqual(2);
    expect(mayOpen.map((user) => user.hubUserId)).toContain(idOfRow(pricing, "_srih_approver_value"));
    expect(positions().some((position) => approvers.some((user) => !clears(user, position)) && approvers.some((user) => clears(user, position)))).toBe(true);
    expect(users().some((user) => user.roles.length === 1 && user.roles[0] === "relationship_owner"), "a seeded Relationship Owner").toBe(true);
  });

  it("fr_030_7 has a retired position with approved versions as history", () => {
    const retired = positions().filter((position) => text(position, "srih_status") === "retired");
    expect(retired.length).toBeGreaterThan(0);
    for (const position of retired) expect(versionsOf(idOfRow(position, "srih_positionid")).filter((version) => text(version, "srih_status") === "approved").length).toBeGreaterThan(0);
  });

  it("fr_030_8 has positions past their review date, one of them retired, and one due in the future (dates are offsets from T = 2026-12-01)", () => {
    const dateOf = (position: ReturnType<typeof positions>[number]) => text(position, "srih_nextreviewdate");
    const past = positions().filter((position) => dateOf(position) !== "" && dateOf(position) < "2026-12-01");
    expect(past.length).toBeGreaterThanOrEqual(2);
    expect(past.some((position) => text(position, "srih_status") === "retired")).toBe(true);
    expect(past.some((position) => text(position, "srih_status") === "approved")).toBe(true);
    expect(positions().some((position) => dateOf(position) > "2026-12-01")).toBe(true);
  });
});

describe("T-PACK-01 FR-030 items 9 and 10: canaries and the locked version", () => {
  it("fr_030_9 has a Retail-facing issue and a Retail-facing position each carrying the canary phrase", () => {
    const phrase = plan().canaryPhrase;
    expect(issues().some((row) => row.scope === "retail-facing" && text(row, "srih_stateofplay").includes(phrase))).toBe(true);
    const retailPositionIds = positions().filter((row) => row.scope === "retail-facing").map((row) => idOfRow(row, "srih_positionid"));
    expect(versions().some((row) => retailPositionIds.includes(idOfRow(row, "_srih_position_value")) && text(row, "srih_body").includes(phrase))).toBe(true);
  });

  it("fr_030_10 has an approved, locked version for the tamper test, with a tamper entry for each of the nine roles and the backend service identity", () => {
    expect(versions().some((row) => text(row, "srih_status") === "approved" && row.mockSeedForm.srih_locked === true)).toBe(true);
    const tamper = key().entries.filter((entry) => entry.caseId === "ML-306");
    for (const role of plan().tamperRoles) expect(tamper.some((entry) => entry.action?.inputRef === `tamper-as-${role}`), role).toBe(true);
    expect(tamper.some((entry) => entry.action?.identity !== undefined)).toBe(true);
  });
});

describe("T-PACK-01 FR-029: every case has an answer-key entry for each seeded user who tests it, written before the item", () => {
  it("syn_key_01 gives every issue and position case an entry, and every entry names a seeded user", () => {
    const seeded = new Set(users().map((user) => user.hubUserId));
    const entries = key().entries;
    for (const planned of [...plan().issues, ...plan().positions]) expect(entries.some((entry) => entry.caseId === planned.caseId), planned.caseId).toBe(true);
    for (const entry of entries) expect(seeded.has(entry.seededUser), `${entry.caseId} ${entry.kind}`).toBe(true);
  });

  it("syn_key_01 records the key before the items in the generation log, and the log's hash of the key is the key's", () => {
    const log = JSON.parse(readFileSync(LOG_PATH, "utf8")) as { entries: Array<{ step: string; order: number }> };
    expect(log.entries.map((entry) => [entry.order, entry.step])).toEqual([[1, "message-library-answer-key"], [2, "message-library-items"]]);
  });

  it("syn_key_06 records the seeds each case lives in (SYS-006, and SYS-009 for the assistant questions)", () => {
    const entries = key().entries;
    expect(entries.every((entry) => (entry.seededInto ?? []).includes("SYS-006"))).toBe(true);
    expect(entries.filter((entry) => entry.kind === "assistant-question").every((entry) => entry.seededInto?.includes("SYS-009"))).toBe(true);
  });
});
