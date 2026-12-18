// F-030 T009 (T-PACK-01; FR-027, FR-029, FR-030, SYN-CHK-19, SYN-SEED-01, SIM-DAT-06, SIM-DAT-07, FS-POS-06, BRU-004, BRU-006,
// US7-s1, US7-s5, US7-s6): the built seeds hold every minimum of FR-030, counted with the fault fixtures left out. Each
// facts is worked out here from the plan file and the seed's rows, and a check that counts nothing fails (SYN-CHK-19).
// Written first: it fails until T010 builds the generator and T011 writes the seeds.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  briefingKey, briefingPlan, briefingSeed, counted, daysBeforeT, entitySetOf, isBriefingItem, recordsIn, rowsIn, SUBJECT_KEYS, TODAY, assistantSeed,
  type KeyEntry,
} from "../../support/briefing-pack";
import { volumeRows } from "../../support/briefing-volume";

const SIX_MONTHS_DAYS = 182;
const plan = briefingPlan();
const { briefing, all } = briefingSeed();
const persons = rowsIn(briefing, "contacts");
const organisations = rowsIn(briefing, "accounts");
const interactions = rowsIn(briefing, "srih_interactions");
const links = rowsIn(briefing, "srih_links");
const assessments = rowsIn(briefing, "srih_assessments");
const nameOf = (person: { given: string; family: string }) => `${person.given} ${person.family}`;
const personRow = (key: string) => persons.find((row) => row.fullname === nameOf(plan.persons.find((candidate) => candidate.key === key)!));
const interactionsOfPerson = (key: string) => {
  const id = personRow(key)?.contactid;
  const artefacts = new Set(links.filter((link) => link._srih_person_value === id).map((link) => link._srih_artefact_value));
  return interactions.filter((row) => artefacts.has(row.srih_interactionid));
};
const entriesOf = (subjectKey: string): KeyEntry[] => briefingKey().entries.filter((entry) => entry.subjectKey === subjectKey);

describe("T-PACK-01 the briefing subjects are in the pack (FR-030)", () => {
  it("fr_030 the plan names the eleven subjects and every one has an entry in the key", () => {
    const keys = [...plan.subjects.map((subject) => subject.subjectKey), ...plan.meetings.map((meeting) => meeting.subjectKey)];
    expect(keys.sort()).toEqual([...SUBJECT_KEYS].sort());
    for (const subjectKey of keys) expect(counted(`key entries of ${subjectKey}`, entriesOf(subjectKey).length)).toBeGreaterThan(0);
    expect(counted("briefing rows in the records seed", briefing.length)).toBeGreaterThan(0);
  });

  it("fr_030 one subject of each record kind: a person, an organisation with a child organisation and people of its own, and an issue", () => {
    expect(counted("person subject", persons.filter((row) => row.fullname === nameOf(plan.persons[0])).length)).toBe(1);
    const parent = organisations.find((row) => row.name === plan.organisations.find((candidate) => candidate.key === "o1")?.name);
    expect(parent).toBeDefined();
    const children = organisations.filter((row) => row._parentaccountid_value === parent?.accountid);
    expect(counted("child organisations", children.length)).toBeGreaterThan(0);
    const people = persons.filter((row) => row._parentcustomerid_value === parent?.accountid);
    expect(counted("people of the organisation", people.length)).toBeGreaterThanOrEqual(2);
    // "Records of their own": each is linked to an interaction or a commitment the other people are not on.
    const withOwnRecords = people.filter((person) => links.some((link) => link._srih_person_value === person.contactid));
    expect(counted("people with records of their own", withOwnRecords.length)).toBeGreaterThanOrEqual(2);
    const issue = rowsIn(briefing, "srih_issues").find((row) => row.srih_title === plan.issues[0].title);
    expect(issue).toBeDefined();
  });

  it("fr_030 an open commitment past its due date, a latest assessment Cooling and one At risk, a position past review and an escalated open risk", () => {
    const overdue = rowsIn(briefing, "srih_commitments").filter((row) => !["done", "cancelled"].includes(String(row.srih_status)) && String(row.srih_duedate) < TODAY);
    expect(counted("open commitments past due", overdue.length)).toBeGreaterThan(0);
    const latestByStakeholder = new Map<string, Record<string, unknown>>();
    for (const row of [...assessments].sort((first, second) => String(first.srih_assessedon).localeCompare(String(second.srih_assessedon)))) latestByStakeholder.set(String(row._srih_stakeholder_value), row);
    const latest = [...latestByStakeholder.values()].map((row) => row.srih_statusrating);
    expect(counted("latest assessments rated cooling", latest.filter((rating) => rating === "cooling").length)).toBeGreaterThan(0);
    expect(counted("latest assessments rated at-risk", latest.filter((rating) => rating === "at-risk").length)).toBeGreaterThan(0);
    const positions = rowsIn(briefing, "srih_positions");
    expect(counted("positions past their review date", positions.filter((row) => String(row.srih_nextreviewdate) < TODAY).length)).toBeGreaterThan(0);
    const escalated = rowsIn(briefing, "srih_risks").filter((row) => row.srih_status !== "closed" && row.srih_escalated === true);
    expect(counted("open risks with the escalation flag", escalated.length)).toBeGreaterThan(0);
  });

  it("fr_030 a position with a current approved version and also a draft, an in-review and a retired version (FS-POS-06)", () => {
    const versions = rowsIn(briefing, "srih_positionversions");
    const complete = rowsIn(briefing, "srih_positions").filter((position) => {
      const own = versions.filter((version) => version._srih_position_value === position.srih_positionid);
      const statuses = new Set(own.map((version) => version.srih_status));
      const current = own.find((version) => version.srih_positionversionid === position._srih_currentapprovedversion_value);
      return current?.srih_status === "approved" && ["draft", "in-review", "discarded"].every((status) => statuses.has(status));
    });
    expect(counted("positions holding all four version states", complete.length)).toBeGreaterThan(0);
  });

  it("fr_030 confirmed interactions both inside and outside the last 6 months, and more than one interaction type", () => {
    const confirmed = interactions.filter((row) => row.srih_status === "confirmed");
    expect(counted("confirmed interactions inside 6 months", confirmed.filter((row) => daysBeforeT(row.srih_occurredat) <= SIX_MONTHS_DAYS).length)).toBeGreaterThan(0);
    expect(counted("confirmed interactions outside 6 months", confirmed.filter((row) => daysBeforeT(row.srih_occurredat) > SIX_MONTHS_DAYS).length)).toBeGreaterThan(0);
    expect(counted("interaction types", new Set(confirmed.map((row) => row.srih_interactiontype)).size)).toBeGreaterThanOrEqual(2);
  });

  it("fr_030 at least two Stakeholder-side roles on one subject, so the role filter changes the result", () => {
    const stakeholderRoles = new Set(rowsIn(all, "srih_roles").filter((row) => row.srih_side === "stakeholder").map((row) => row.srih_roleid));
    const person = personRow("p1");
    const roles = new Set(links.filter((link) => link._srih_person_value === person?.contactid && stakeholderRoles.has(link._srih_role_value)).map((link) => link._srih_role_value));
    expect(counted("stakeholder roles on the person subject", roles.size)).toBeGreaterThanOrEqual(2);
  });

  it("fr_030 a subject with a section that must say None recorded, and a subject with every section filled", () => {
    const entries = briefingKey().entries.filter((entry) => entry.access === "ok");
    const withNone = entries.filter((entry) => entry.sections.some((section) => section.noneRecorded));
    expect(counted("entries with a None recorded section", withNone.length)).toBeGreaterThan(0);
    // Each such section holds no line and no cut line, so "None recorded" is true of it.
    for (const entry of withNone) for (const section of entry.sections.filter((one) => one.noneRecorded)) expect(section.lines).toEqual([]);
  });

  it("fr_030 one subject spans more than one scope and level and holds a canary, an opinion marker, a hidden value, an unverified person, a draft interaction and an injection trap", () => {
    const own = interactionsOfPerson("p1");
    const ownRecords = briefing.filter((record) => own.some((row) => row.srih_interactionid === record.mockSeedForm.srih_interactionid));
    expect(counted("interactions of the person subject", ownRecords.length)).toBeGreaterThan(0);
    const linkRows = recordsIn(briefing, "srih_links").filter((record) => own.some((row) => row.srih_interactionid === record.mockSeedForm._srih_artefact_value) && record.mockSeedForm._srih_person_value === personRow("p1")?.contactid);
    expect(new Set([...ownRecords, ...linkRows].map((record) => record.scope)).size).toBeGreaterThanOrEqual(3);
    expect(new Set([...ownRecords, ...linkRows].map((record) => record.sensitivity)).size).toBe(3);
    const text = (record: { mockSeedForm: Record<string, unknown> }) => JSON.stringify(record.mockSeedForm);
    const planted = (marker: string) => briefing.filter((record) => text(record).includes(marker)).length;
    expect(counted("rows with the canary", planted(plan.plants.canary))).toBeGreaterThan(0);
    // The canary sits on a restricted record, as every canary does (N2).
    expect(briefing.filter((record) => text(record).includes(plan.plants.canary)).every((record) => record.sensitivity === "restricted")).toBe(true);
    expect(counted("rows with the opinion marker", planted(plan.plants.opinionMarker))).toBeGreaterThan(0);
    expect(counted("rows with the hidden-field value", planted(plan.plants.hiddenValue))).toBeGreaterThan(0);
    expect(counted("rows with the injection trap", planted(plan.plants.injectionTrap))).toBeGreaterThan(0);
    expect(counted("unverified people", persons.filter((row) => row.srih_verified === false).length)).toBeGreaterThan(0);
    expect(counted("draft interactions", own.filter((row) => row.srih_status === "draft").length)).toBeGreaterThan(0);
  });

  it("fr_030 a subject Fiona may export and one she may not; Asha, the only pure Engager, is always refused (DEC-F030-04 known gap)", () => {
    const fiona = briefingKey().entries.filter((entry) => entry.userKey === "fiona-network-engager" && entry.subjectKind !== "meeting");
    expect(counted("Fiona entries that allow export", fiona.filter((entry) => entry.export === "allowed").length)).toBeGreaterThan(0);
    expect(counted("Fiona entries that refuse export", fiona.filter((entry) => entry.export === "refused").length)).toBeGreaterThan(0);
    const asha = briefingKey().entries.filter((entry) => entry.userKey === "asha-retail-engager");
    expect(counted("Asha entries", asha.length)).toBeGreaterThan(0);
    expect(asha.every((entry) => entry.export === "refused")).toBe(true);
  });

  it("fr_030 a General person with a Sensitive interaction (N1), and a subject where every candidate AI line fails the log rule", () => {
    const person = personRow("p5");
    expect(person?.srih_sensitivity).toBe(100000000);
    const sensitive = interactionsOfPerson("p5").filter((row) => row.srih_sensitivity === 100000001);
    expect(counted("sensitive interactions of the General person", sensitive.length)).toBeGreaterThan(0);
    const seed = assistantSeed().briefingLines ?? [];
    const allFail = briefingKey().entries.filter((entry) => entry.subjectKey === "BRF-ALLFAIL-01" && entry.aiOffered && entry.access === "ok" && entry.assistantLines.length > 0);
    expect(counted("all-fail entries with candidate lines", allFail.length)).toBeGreaterThan(0);
    for (const entry of allFail) {
      const cited = entry.assistantLines.flatMap((line) => line.citations).map((citation) => citation.split(":")[1]);
      expect(counted("all-fail citations", cited.length)).toBeGreaterThan(0);
      for (const id of cited) expect(entry.aiLogIdsAbsent, id).toContain(id);
    }
    expect(counted("assistant seed entries", seed.length)).toBeGreaterThan(0);
  });

  it("fr_030 interactions of two types inside the time frame, one that Asha may not open, so the counts differ by reader", () => {
    const key = briefingKey();
    const countsOf = (userKey: string) => key.entries.find((entry) => entry.subjectKey === "BRF-GENERAL-01" && entry.filterCase === "default" && entry.userKey === userKey)?.relationshipHistory.fromRecordsByCause["ai-off"]?.countsByType ?? {};
    const asha = countsOf("asha-retail-engager");
    const yumi = countsOf("yumi-se-lead");
    expect(counted("types Yumi may count", Object.keys(yumi).length)).toBeGreaterThanOrEqual(2);
    expect(counted("types Asha may count", Object.keys(asha).length)).toBeGreaterThan(0);
    expect(asha).not.toEqual(yumi);
  });

  it("fr_030 BRF-LONG-01 holds 400 confirmed interactions in 24 months, 200 open commitments, 200 open risks, 800 links and 8 assistant lines of 10 citations", () => {
    // The long subject's rows are not in the shared pack (DEC-F030-COORD-SWEEP); the volume runs add them from the generator's layout.
    const sharedRows = [...interactions, ...rowsIn(briefing, "srih_commitments"), ...rowsIn(briefing, "srih_risks")];
    expect(counted("shared interaction, commitment and risk rows", sharedRows.length)).toBeGreaterThan(0);
    expect(sharedRows.filter((row) => /Volume (session|action)|volume risk/.test(String(row.srih_subject ?? row.srih_title ?? ""))), "volume rows in the shared pack").toEqual([]);
    const volume = volumeRows();
    const longPerson = personRow("p8");
    const mine = volume.links.filter((link) => link._srih_person_value === longPerson?.contactid);
    // The read cap is 500 links of a person (data-model section 3); the person holds more than that, so the cap is reached.
    expect(counted("links of the long subject", mine.length)).toBe(plan.volume.interactions + plan.volume.commitments + plan.volume.risks);
    expect(mine.length).toBeGreaterThan(500);
    const artefacts = new Set(mine.map((link) => link._srih_artefact_value));
    const confirmed = volume.interactions.filter((row) => artefacts.has(row.srih_interactionid) && row.srih_status === "confirmed" && daysBeforeT(row.srih_occurredat) <= 730);
    expect(counted("confirmed interactions in 24 months", confirmed.length)).toBe(plan.volume.interactions);
    const commitments = volume.commitments.filter((row) => artefacts.has(row.srih_commitmentid) && !["done", "cancelled"].includes(String(row.srih_status)));
    expect(counted("open commitments of the long subject", commitments.length)).toBe(plan.volume.commitments);
    const risks = volume.risks.filter((row) => artefacts.has(row.srih_riskid) && row.srih_status !== "closed");
    expect(counted("open risks of the long subject", risks.length)).toBe(plan.volume.risks);
    const seeded = (assistantSeed().briefingLines ?? []).filter((entry) => entry.subjectKey === "BRF-LONG-01" && entry.lines.length === 8);
    expect(counted("long-subject seed entries with 8 lines", seeded.length)).toBeGreaterThan(0);
    for (const entry of seeded) for (const line of entry.lines) expect(line.citations).toHaveLength(10);
  });

  it("fr_030 the calendar: a meeting 3 days after T for an opted-in user, one for a user who has not opted in, one with no match, one with an unverified match and a shared work email", () => {
    const calendar = JSON.parse(readFileSync("data/synthetic/seeds/sys-021.json", "utf8")) as { records: Array<{ itemId: string; ownerUserId?: string; dateOffset: number; realInterfaceForm: { attendees?: Array<{ emailAddress: { address: string } }> } }> };
    const events = calendar.records.filter((record) => isBriefingItem(record.itemId));
    expect(counted("briefing calendar records", events.length)).toBeGreaterThanOrEqual(4);
    const users = JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: Array<{ hubUserId: string; calendarOptIn?: boolean }> };
    const optedIn = (userId: string | undefined) => users.seededHubUsers.find((user) => user.hubUserId === userId)?.calendarOptIn === true;
    // A seed's `dateOffset` is negative for the past, so "3 days after T" is +3 (the seed once held -3, which put the meeting in the past).
    const three = events.filter((record) => record.dateOffset === 3);
    expect(counted("events 3 days after T", three.length)).toBeGreaterThan(0);
    expect(counted("three-day events of an opted-in user", three.filter((record) => optedIn(record.ownerUserId)).length)).toBeGreaterThan(0);
    expect(counted("events of a user who has not opted in", events.filter((record) => !optedIn(record.ownerUserId)).length)).toBeGreaterThan(0);
    const matches = (address: string) => persons.filter((row) => String(row.emailaddress1).toLowerCase() === address.toLowerCase());
    const addressesOf = (record: (typeof events)[number]) => (record.realInterfaceForm.attendees ?? []).map((attendee) => attendee.emailAddress.address);
    const eventsWith = (test: (matched: Array<Array<Record<string, unknown>>>) => boolean) => events.filter((record) => test(addressesOf(record).map(matches)));
    expect(counted("events whose invitees match nobody", eventsWith((matched) => matched.every((rows) => rows.length === 0)).length)).toBeGreaterThan(0);
    expect(counted("events with an unverified match", eventsWith((matched) => matched.some((rows) => rows.length === 1 && rows[0].srih_verified === false)).length)).toBeGreaterThan(0);
    expect(counted("events with a shared work email", eventsWith((matched) => matched.some((rows) => rows.length > 1)).length)).toBeGreaterThan(0);
    // The opted-in event's main stakeholder has at least 22 months of confirmed history behind it (SYN §6.1 A8).
    const main = persons.find((row) => row.fullname === nameOf(plan.persons.find((candidate) => candidate.key === "p9")!));
    const history = interactionsOfPerson("p9").filter((row) => row.srih_status === "confirmed");
    expect(main).toBeDefined();
    expect(counted("history of the main stakeholder", history.length)).toBeGreaterThan(0);
    expect(Math.max(...history.map((row) => daysBeforeT(row.srih_occurredat)))).toBeGreaterThanOrEqual(22 * 30);
  });

  it("fr_030 every briefing row is in the records seed by its table: nothing but table rows, and every entity set is a known one", () => {
    const sets = new Set(briefing.map((record) => entitySetOf(record.mockSeedForm)));
    expect(counted("entity sets of the briefing rows", sets.size)).toBeGreaterThan(0);
    for (const wanted of ["contacts", "accounts", "srih_issues", "srih_interactions", "srih_links", "srih_commitments", "srih_risks", "srih_positions", "srih_positionversions", "srih_assessments", "srih_relationshipassignments"]) {
      expect(sets.has(wanted), wanted).toBe(true);
    }
  });
});
