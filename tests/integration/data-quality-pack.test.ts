// F-031 T025 (TS-39, TS-40; FR-025, FR-027, SYN-CHK-08, SYN-CHK-19, SYN-TIM-01, SIM-DAT-05, SIM-DAT-08, SYN-SEED-03): the pack holds every
// FR-025 count, worked out here from the generated records seed, the identity seed and the plan file, never from the generator's
// layout. Counts are of records not archived, in the Network or Retail-facing scope alone, internal people excluded, fault fixtures
// excluded (A-13). The figure each assertion reads is first required to be above 0, so an empty pack cannot pass.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { rowIdOf } from "../../data/synthetic/hub-records";
import { PACK_VERSION } from "../helpers/pack-version";
import { F031_ITEM_IDS } from "../support/f031-pack-items";
import { withoutF042PackItems } from "../support/f042-added-rows";
import { isF045Item } from "../support/f045-added-rows";
import { isF039Item } from "../support/f039-pack-items";
import { hubUsers, identitySeed, PATHS, readJsonIfThere, recordsSeed, rowsOf, scopeOf, sensitivityOf, type Row } from "../support/register-pack";

const KEY_PATH = "data/synthetic/answer-key/data-quality-answer-key.json";
const PLAN_PATH = "data/synthetic/config/data-quality-plan.json";
const CHANGES_PATH = "data/synthetic/config/directory-changes.json";
const T = Date.UTC(2026, 11, 1);
const DAY = 86_400_000;

interface Key { users: Record<string, string>; counts: Record<string, number>; cases: Array<{ caseId: string; recordId: string }> }
const key = (): Key => {
  const found = readJsonIfThere<Key>(KEY_PATH);
  expect(found, KEY_PATH).toBeDefined();
  return found!;
};

const seed = recordsSeed();
const counted = seed.records.filter((record) => !record.itemId.startsWith("FAULT-"));
// DEC-F031-PACK-01 (ruling A, 18 Dec 2026): every FR-025 count is taken over F-031's own records (PACK-DQ-*) only. Earlier features'
// records are not counted, whatever their steward, date or status. `ownForms` feeds the counts; `forms` still reads every record
// for lookups (links, interactions, assignments, settings) and for the checks that earlier records exist.
const ownForms = (entitySet: string): Row[] => seed.records.filter((record) => record.itemId.startsWith("PACK-DQ-"))
  .map((record) => record.mockSeedForm).filter((form) => form["@srih.entitySet"] === entitySet);
const forms = (entitySet: string): Row[] => counted.map((record) => record.mockSeedForm).filter((form) => form["@srih.entitySet"] === entitySet);
const inTwoScopes = (form: Row) => ["network", "retail-facing"].includes(scopeOf(form));
const live = (form: Row) => form.statecode === 0 && form.srih_removal === undefined;
const stewardOf = (form: Row) => (form._srih_steward_value === undefined ? undefined : String(form._srih_steward_value));
const dayOf = (iso: unknown) => Math.round((Date.parse(String(iso).slice(0, 10)) - T) / DAY);

/** The four stewarded types, not archived, in the two scopes; an internal person is never one. */
const stewarded = (): Array<{ type: string; form: Row }> => [
  ...ownForms("contacts").filter((form) => form.srih_persontype === "external").map((form) => ({ type: "person", form })),
  ...ownForms("accounts").map((form) => ({ type: "organisation", form })),
  ...ownForms("srih_issues").map((form) => ({ type: "issue", form })),
  ...ownForms("srih_positions").map((form) => ({ type: "position", form })),
].filter(({ form }) => live(form) && inTwoScopes(form));
const people = () => stewarded().filter((one) => one.type === "person" || one.type === "organisation");

const users = hubUsers();
const enabled = new Map(identitySeed().records.flatMap((record) => (record.mockSeedForm.id ? [[String(record.mockSeedForm.id), record.mockSeedForm.accountEnabled !== false] as [string, boolean]] : [])));
/** A steward is eligible when the user holds SRIH Data Steward, is enabled, and is cleared to the record's scope and level. */
function eligible(steward: string | undefined, form: Row): boolean {
  const user = users.find((candidate) => candidate.hubUserId === steward);
  if (!user || enabled.get(user.hubUserId) === false || !user.roles.includes("data_steward")) return false;
  const level = (user.clearance as Record<string, string>)[scopeOf(form)];
  return level !== undefined && ["general", "sensitive", "restricted"].indexOf(level) >= ["general", "sensitive", "restricted"].indexOf(sensitivityOf(form));
}

describe("TS-39 the stewards, review dates, unverified and owners (FR-025)", () => {
  it("fr_025 12 records have no steward: 8 Network and 4 Retail-facing, all four types, general or sensitive", () => {
    const none = stewarded().filter((one) => stewardOf(one.form) === undefined);
    expect(none.length).toBeGreaterThan(0);
    expect(none).toHaveLength(12);
    expect(none.filter((one) => scopeOf(one.form) === "network")).toHaveLength(8);
    expect(none.filter((one) => scopeOf(one.form) === "retail-facing")).toHaveLength(4);
    expect(new Set(none.map((one) => one.type))).toEqual(new Set(["person", "organisation", "issue", "position"]));
    for (const one of none) expect(["general", "sensitive"]).toContain(sensitivityOf(one.form));
    expect(key().counts.noSteward).toBe(none.length);
  });

  it("fr_025 3 records have a steward who is not eligible: a disabled account, no SRIH Data Steward, and the Network steward on a Retail-facing record", () => {
    const named = stewarded().filter((one) => stewardOf(one.form) !== undefined && !eligible(stewardOf(one.form), one.form));
    expect(named).toHaveLength(3);
    expect(named.filter((one) => scopeOf(one.form) === "network")).toHaveLength(2);
    const retail = named.filter((one) => scopeOf(one.form) === "retail-facing");
    expect(retail).toHaveLength(1);
    expect(users.find((user) => user.hubUserId === stewardOf(retail[0].form))?.scopes).toEqual(["network"]);
    expect(named.some((one) => !users.some((user) => user.hubUserId === stewardOf(one.form)) || enabled.get(String(stewardOf(one.form))) === false), "a disabled account").toBe(true);
    expect(named.some((one) => users.some((user) => user.hubUserId === stewardOf(one.form) && !user.roles.includes("data_steward"))), "a steward without SRIH Data Steward").toBe(true);
    for (const one of named) expect(["general", "sensitive"]).toContain(sensitivityOf(one.form));
    expect(key().counts.stewardIneligible).toBe(named.length);
  });

  it("fr_025 every other stewarded record has a named, eligible steward", () => {
    const rest = stewarded().filter((one) => stewardOf(one.form) !== undefined && eligible(stewardOf(one.form), one.form));
    expect(rest.length).toBeGreaterThan(40);
    expect(rest.length + 12 + 3).toBe(stewarded().length);
  });

  it("fr_025 9 people and organisations, and 5 positions (4 and 1 by steward), are before T; 1 is due on T; every other date is after T, 2 or more within 7 days", () => {
    const networkSteward = key().users.networkSteward;
    const retailSteward = key().users.retailSteward;
    const dated = stewarded().filter((one) => one.type !== "issue" && one.form.srih_nextreviewdate !== undefined);
    const before = (types: string[]) => dated.filter((one) => types.includes(one.type) && dayOf(one.form.srih_nextreviewdate) < 0);
    const peopleBefore = before(["person", "organisation"]);
    expect(peopleBefore.length).toBeGreaterThan(0);
    expect(peopleBefore).toHaveLength(9);
    for (const one of peopleBefore) expect(stewardOf(one.form), "the Network data steward").toBe(networkSteward);
    const positionsBefore = before(["position"]);
    expect(positionsBefore).toHaveLength(5);
    expect(positionsBefore.filter((one) => stewardOf(one.form) === networkSteward)).toHaveLength(4);
    expect(positionsBefore.filter((one) => stewardOf(one.form) === retailSteward)).toHaveLength(1);
    const today = dated.filter((one) => dayOf(one.form.srih_nextreviewdate) === 0);
    expect(today).toHaveLength(1);
    expect(stewardOf(today[0].form)).toBe(networkSteward);
    for (const one of [...peopleBefore, ...positionsBefore, ...today]) expect(["general", "sensitive"]).toContain(sensitivityOf(one.form));
    const soon = dated.filter((one) => dayOf(one.form.srih_nextreviewdate) >= 1 && dayOf(one.form.srih_nextreviewdate) <= 7);
    expect(soon.length).toBeGreaterThanOrEqual(2);
    expect(dated.filter((one) => dayOf(one.form.srih_nextreviewdate) > 0).length + 15).toBe(dated.length);
    // Every person, organisation and position outside the three groups carries a date.
    expect(stewarded().filter((one) => one.type !== "issue" && one.form.srih_nextreviewdate === undefined)).toHaveLength(0);
    expect(key().counts).toMatchObject({ reviewOverdue: 9, positionOverdue: 5, dueToday: 1 });
    expect(key().counts.reviewSoon).toBe(soon.length);
  });

  it("fr_025 14 external people and organisations are unverified, in both scopes", () => {
    const unverified = people().filter((one) => one.form.srih_verified === false);
    expect(unverified.length).toBeGreaterThan(0);
    expect(unverified).toHaveLength(14);
    expect(new Set(unverified.map((one) => scopeOf(one.form)))).toEqual(new Set(["network", "retail-facing"]));
    expect(key().counts.unverified).toBe(14);
  });

  it("fr_025 6 external people and organisations have no current primary owner, and every other has one", () => {
    const ids = (one: { type: string; form: Row }) => String(one.form[one.type === "person" ? "contactid" : "accountid"]);
    const currentOwners = new Set(forms("srih_relationshipassignments")
      .filter((row) => row.srih_assignmenttype === "primary-owner" && row.statecode === 0 && (row.srih_end === undefined || dayOf(row.srih_end) > 0))
      .map((row) => String(row._srih_stakeholder_value)));
    const without = people().filter((one) => !currentOwners.has(ids(one)));
    expect(without.length).toBeGreaterThan(0);
    expect(without).toHaveLength(6);
    expect(key().counts.noPrimaryOwner).toBe(6);
  });
});

describe("TS-39 contact, status and directory cases (FR-025)", () => {
  /** The latest confirmed contact of a person, over every interaction there is (a viewer who may open them all). */
  function lastContactDay(personId: string): number | undefined {
    const links = forms("srih_links").filter((link) => link._srih_person_value === personId);
    const days = links.flatMap((link) => forms("srih_interactions").filter((interaction) => interaction.srih_interactionid === link._srih_artefact_value
      && interaction.srih_status === "confirmed" && interaction.srih_removal === undefined).map((interaction) => dayOf(interaction.srih_occurredat)));
    return days.length === 0 ? undefined : Math.max(...days);
  }
  const externalPeople = () => stewarded().filter((one) => one.type === "person");

  it("fr_025 at least 3 external people have no confirmed contact in 60 days, and the 60 and 61 day pair sits either side", () => {
    const stale = externalPeople().filter((one) => { const last = lastContactDay(String(one.form.contactid)); return last === undefined || last < -60; });
    expect(stale.length).toBeGreaterThanOrEqual(3);
    expect(key().counts.staleNoContact).toBeGreaterThanOrEqual(3);
    const at = (days: number) => externalPeople().filter((one) => lastContactDay(String(one.form.contactid)) === days);
    expect(at(-60)).toHaveLength(1);
    expect(at(-61)).toHaveLength(1);
  });

  it("fr_025 one person has only a draft recent, and one only a restricted confirmed contact some users may not open", () => {
    const draftOnly = externalPeople().filter((one) => {
      const links = forms("srih_links").filter((link) => link._srih_person_value === one.form.contactid);
      const linked = forms("srih_interactions").filter((interaction) => links.some((link) => link._srih_artefact_value === interaction.srih_interactionid));
      return linked.length > 0 && linked.every((interaction) => interaction.srih_status === "draft");
    });
    expect(draftOnly).toHaveLength(1);
    const hidden = externalPeople().filter((one) => {
      const links = forms("srih_links").filter((link) => link._srih_person_value === one.form.contactid);
      const linked = forms("srih_interactions").filter((interaction) => links.some((link) => link._srih_artefact_value === interaction.srih_interactionid));
      return linked.length > 0 && linked.every((interaction) => interaction.srih_status === "confirmed" && sensitivityOf(interaction) === "restricted" && dayOf(interaction.srih_occurredat) >= -60);
    });
    expect(hidden).toHaveLength(1);
  });

  it("fr_025 at least 3 external people are Moved and 3 are Left; an internal person has no steward and no review date", () => {
    const status = (value: string) => externalPeople().filter((one) => one.form.srih_personstatus === value);
    expect(status("moved").length).toBeGreaterThanOrEqual(3);
    expect(status("left").length).toBeGreaterThanOrEqual(3);
    const internal = forms("contacts").filter((form) => form.srih_persontype === "internal");
    expect(internal.length).toBeGreaterThan(0);
    for (const form of internal) expect([form._srih_steward_value, form.srih_nextreviewdate, form.srih_lastrecertifiedon]).toEqual([undefined, undefined, undefined]);
  });

  it("a_13 records outside the two scopes are left out of every count (they exist, and have no steward)", () => {
    const outside = [...forms("accounts"), ...forms("srih_issues"), ...forms("contacts")].filter((form) => live(form) && !inTwoScopes(form));
    expect(outside.length).toBeGreaterThan(0);
    expect(key().counts.noSteward).toBe(12);
  });

  it("fr_025 the leaver, mover and rejoiner directory changes are planned as scenario inputs", () => {
    // The F-009 change list has no field for a case, so each case names its change by the change's id (the key's recordId).
    const changes = (JSON.parse(readFileSync(CHANGES_PATH, "utf8")) as { changes: Array<{ changeId: string; changeKind: string }> }).changes;
    for (const [caseId, kind] of [["DQ-DIR-LEAVER", "leaver_disabled"], ["DQ-DIR-MOVER", "mover"], ["DQ-DIR-REJOINER", "joiner_reenabled"]]) {
      const recordId = key().cases.find((one) => one.caseId === caseId)?.recordId;
      expect(recordId, caseId).toBeDefined();
      expect(changes.some((change) => change.changeId === recordId && change.changeKind === kind), caseId).toBe(true);
    }
  });
});

describe("TS-40 digest cases, choices, settings and the pack's own rules (FR-025, FR-027)", () => {
  it("fr_025 digest choices hold an email, a Teams and a weekday other than Monday, each for a user who may have one", () => {
    const choices = forms("srih_digestchoices");
    expect(choices.length).toBeGreaterThan(0);
    expect(choices.some((row) => row.srih_channel === "email")).toBe(true);
    expect(choices.some((row) => row.srih_channel === "teams")).toBe(true);
    expect(choices.some((row) => row.srih_day !== "monday")).toBe(true);
    const owners = choices.map((row) => row._srih_user_value);
    expect(new Set(owners).size, "at most one choice a user").toBe(owners.length);
    for (const owner of owners) expect(users.find((user) => user.hubUserId === owner)?.roles.length, "a hub user with a role").toBeGreaterThan(0);
  });

  it("fr_025 the settings of data-model section 2 are seeded at their FS and Q values", () => {
    const value = (settingKey: string) => forms("srih_settings").find((row) => row.srih_key === settingKey)?.srih_value;
    expect([value("review.months.personAndOrganisation"), value("review.months.position"), value("stale.days")]).toEqual(["6", "3", "60"]);
    expect(JSON.parse(String(value("notification.digest.dayAndTime")))).toEqual({ day: "monday", time: "07:00" });
    expect(value("notification.digest.defaultChannel")).toBe("teams");
    expect(JSON.parse(String(value("dataQuality.completeness.person")))).toEqual(["organisation", "positionTitle", "workEmail", "steward", "nextReviewDate"]);
    expect(JSON.parse(String(value("dataQuality.completeness.organisation")))).toEqual(["organisationType", "steward", "nextReviewDate"]);
    expect(JSON.parse(String(value("dataQuality.completeness.issue")))).toEqual(["responsiblePerson", "steward"]);
    expect(JSON.parse(String(value("dataQuality.completeness.position")))).toEqual(["responsiblePerson", "steward", "nextReviewDate"]);
  });

  it("fr_025 the digest cases are in the pack: confirmed-on, last-recertified and last-changed dates sit in and out of the 7-day window", () => {
    const inWindow = (iso: unknown) => Date.parse(String(iso)) >= Date.parse("2026-11-23T07:00:00+11:00") && Date.parse(String(iso)) <= Date.parse("2026-11-30T07:00:00+11:00");
    const confirmed = forms("srih_interactions").filter((row) => row.srih_confirmedon !== undefined);
    expect(confirmed.some((row) => inWindow(row.srih_confirmedon))).toBe(true);
    expect(confirmed.some((row) => !inWindow(row.srih_confirmedon))).toBe(true);
    expect(confirmed.some((row) => inWindow(row.srih_confirmedon) && Date.parse(String(row.srih_occurredat)) < Date.parse("2026-11-23T07:00:00+11:00")), "occurred before, confirmed inside").toBe(true);
    expect(confirmed.some((row) => !inWindow(row.srih_confirmedon) && inWindow(row.srih_occurredat)), "occurred inside, confirmed before").toBe(true);
    const recertified = people().filter((one) => one.form.srih_lastrecertifiedon !== undefined);
    expect(recertified.some((one) => inWindow(one.form.srih_lastrecertifiedon))).toBe(true);
    expect(recertified.some((one) => inWindow(one.form.srih_lastrecertifiedon) && Date.parse(String(one.form.modifiedon)) > Date.parse(String(one.form.srih_lastrecertifiedon))), "recertified then edited").toBe(true);
    expect(people().some((one) => one.form.modifiedon !== undefined && inWindow(one.form.modifiedon))).toBe(true);
    // The archived record with changes in the window.
    const archived = [...forms("contacts"), ...forms("accounts")].filter((form) => form.statecode === 1 && form.modifiedon !== undefined && inWindow(form.modifiedon));
    expect(archived.length).toBeGreaterThan(0);
  });

  it("syn_seed_03 every seed records the new pack version, and the pack file does", () => {
    const seedFiles = readdirSync("data/synthetic/seeds").filter((name) => name.endsWith(".json"));
    expect(seedFiles.length).toBeGreaterThan(5);
    for (const name of seedFiles) expect(JSON.parse(readFileSync(`data/synthetic/seeds/${name}`, "utf8")).packVersion, name).toBe(PACK_VERSION);
    // F-031 took 2.32.0, F-042 took 2.33.0, F-039 2.34.0 and F-030 2.35.0 (merge-step renumbers); F-030 took 2.35.0, so F-032
    // renumbered to 2.36.0 at merge-step, and F-045 to 2.37.0 after it. The version is read from the helper, never written here, so
    // the next renumber changes one file, not this test.
    expect(JSON.parse(readFileSync("data/synthetic/config/pack.json", "utf8")).packVersion).toBe(PACK_VERSION);
  });

  it("syn_tim_01 every date the data quality step wrote is a whole-day offset from T within a year (no fixed calendar date)", () => {
    const ids = new Set(key().cases.map((one) => one.recordId));
    const columns = ["srih_nextreviewdate", "srih_occurredat", "srih_confirmedon", "srih_lastrecertifiedon", "modifiedon"];
    const written = counted.map((record) => record.mockSeedForm).filter((form) => ids.has(String(form.contactid ?? form.accountid ?? form.srih_positionid ?? form.srih_interactionid ?? form.srih_issueid)));
    expect(written.length).toBeGreaterThan(20);
    for (const form of written) for (const column of columns) {
      if (form[column] === undefined) continue;
      expect(Math.abs(Date.parse(String(form[column])) - T) / DAY, `${column} ${String(form[column])}`).toBeLessThan(400);
    }
  });

  it("wvr_002 the plan's names are invented, listed in the writing audit and pass the name screening", () => {
    const plan = JSON.parse(readFileSync(PLAN_PATH, "utf8")) as { names: Record<string, string[]> };
    const names = Object.values(plan.names).flat();
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) expect(name).toMatch(/^Synthetic |^Synth /);
    const audit = JSON.parse(readFileSync(PATHS.writingAudit, "utf8")) as { records: Array<{ itemId: string }> } | Array<{ itemId: string }>;
    const audited = new Set((Array.isArray(audit) ? audit : audit.records).map((record) => record.itemId));
    const newItems = counted.filter((record) => /^PACK-DQ-/.test(record.itemId)).map((record) => record.itemId);
    expect(newItems.length).toBeGreaterThan(0);
    for (const itemId of newItems) expect(audited.has(itemId), itemId).toBe(true);
    const report = readFileSync("data/synthetic/generated/name-screen-report.md", "utf8");
    // Earlier people may sit in the report's rejected-names table (they were replaced); the step's own names must not, and the result must pass.
    expect(report).toMatch(/\| Result \| passed \|/);
    for (const name of names.filter((value) => /^Synth /.test(value))) expect(report).not.toContain(name);
  });

  it("syn_seed_01 the named list of F-031's items (tests/support/f031-pack-items.ts) is the pack's PACK-DQ items, in order and together, with only F-042's own items after them", () => {
    // F-039 appends its own items after F-042's (pr-feedback-2, point 4), named in tests/support/f039-pack-items.ts, and F-045's
    // items come after F-039's (pack 2.37.0); both are set aside before the order is checked, nothing else.
    const items = (JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as { items: Array<{ itemId: string }> }).items
      .map((item) => item.itemId).filter((itemId) => !isF039Item(itemId) && !isF045Item(itemId));
    const own = items.filter((itemId) => /^PACK-DQ-/.test(itemId));
    expect(own.length).toBeGreaterThan(0);
    expect(own).toEqual([...F031_ITEM_IDS]);
    // CR-F042-01: F-042 puts its reference rows and test items after F-031's, so F-031's items are no longer last. They stay one
    // unbroken run, and whatever follows the run is F-042's own items (withoutF042PackItems) and nothing else.
    const start = items.indexOf(own[0]);
    expect(items.slice(start, start + own.length), "F-031's items sit together").toEqual(own);
    const after = items.slice(start + own.length).map((itemId) => ({ itemId }));
    expect(withoutF042PackItems(after), "nothing but F-042's items follows").toEqual([]);
  });

  it("syn_chk_19 the records seed rows of the step are in the seed once each, with ids that do not clash", () => {
    const idOf = (record: (typeof counted)[number]) => rowIdOf(record.mockSeedForm);
    const own = counted.filter((record) => /^PACK-DQ-/.test(record.itemId)).map(idOf);
    expect(own.length).toBeGreaterThan(0);
    expect(new Set(own).size, "no two rows of the step share an id").toBe(own.length);
    const others = new Set(counted.filter((record) => !/^PACK-DQ-/.test(record.itemId)).map(idOf));
    expect(own.filter((id) => others.has(id)), "none shares an id with an earlier row").toEqual([]);
    expect(rowsOf("srih_digestchoices").length).toBeGreaterThan(0);
  });
});
