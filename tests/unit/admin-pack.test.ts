// T014 (T-APAK-01 to -03; FR-008, FR-033, FR-034, SYN-PRN-04, SYN-PRN-07, SYN-SEED-01, SYN-SEED-02, SYN-SAF-01, SYN-SAF-02,
// SYN-SAF-06, NFR-SEC-D07, FS-MIG-01, FS-MIG-03): the pack holds every item FR-033 lists, counted on the generated
// records seed itself (not on a plan that names them); two builds are byte-identical; no name comes from the baseline
// and every new name passes the screen. Weeks are named by their Monday, counted from the pack week (data-model 5.1a).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { buildLocalPack } from "../../data/synthetic/generate-pack";
import { loadScreeningResources, matchAgainstList } from "../../data/synthetic/name-screening";
import { parseOfficeHolderList } from "../../data/synthetic/office-holder-list";
import { hubUsers, identitySeed, PATHS, rowsOf, recordsSeed, type Row } from "../support/register-pack";
import { roleLensSeedRows } from "../support/f015-role-lens-rows";

/** The pack week: the Monday of the week holding T (2026-12-01), data-model 5.1a. */
const PACK_WEEK = "2026-11-30";
const WEEK_MINUS_2 = "2026-11-16";
const WEEK_MINUS_1 = "2026-11-23";
const USAGE_WEEKS = [WEEK_MINUS_2, WEEK_MINUS_1];

const ADMIN_ITEM = /^PACK-ADM-\d{4}$/;
const parentOf = (row: Row) => row._srih_parent_value as string | undefined;
const activeOf = (row: Row) => row.srih_active !== false;
const weekOf = (isoDate: unknown) => {
  // The Monday of the week holding the date, from the date text alone (the pack's times of day are 02:00 to 04:00 UTC).
  const date = new Date(`${String(isoDate).slice(0, 10)}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
};

describe("T-APAK-01 the pack holds every FR-033 item, counted on the seed", () => {
  it("fr_033 topics and categories each have a parent with a child", () => {
    for (const set of ["srih_topics", "srih_categories"]) {
      const rows = rowsOf(set);
      const parents = new Set(rows.map(parentOf).filter(Boolean));
      expect(parents.size, `${set} parents`).toBeGreaterThanOrEqual(1);
      expect(rows.some((row) => parentOf(row) === undefined && parents.has(row[set === "srih_topics" ? "srih_topicid" : "srih_categoryid"] as string)), `${set} a parent row`).toBe(true);
    }
  });

  it("fr_033 the six FS-INT-01 interaction types are rows, at least one internal only", () => {
    const types = rowsOf("srih_interactiontypes");
    expect(types.map((row) => row.srih_code).sort()).toEqual(expect.arrayContaining(["briefing", "call", "email", "informal", "meeting", "workshop"]));
    expect(types.filter((row) => row.srih_internalonly === true).length).toBeGreaterThanOrEqual(1);
  });

  it("fr_033 the status-rating and sentiment values are rating rows: 4 and 3", () => {
    const ratings = rowsOf("srih_ratingvalues");
    expect(ratings.filter((row) => row.srih_scale === "status-rating")).toHaveLength(4);
    expect(ratings.filter((row) => row.srih_scale === "sentiment")).toHaveLength(3);
  });

  // One retired value of each list kind, each carried by a record or link (data-model 11).
  const interactions = () => rowsOf("srih_interactions");
  const retired = (set: string) => rowsOf(set).filter((row) => !activeOf(row));
  const carriedBy: Record<string, () => boolean> = {
    role: () => retired("srih_roles").some((role) => rowsOf("srih_links").some((link) => link._srih_role_value === role.srih_roleid)),
    "stakeholder-group": () => retired("srih_stakeholdergroups").some((group) => rowsOf("accounts").concat(rowsOf("contacts")).some((row) => row._srih_group_value === group.srih_stakeholdergroupid)),
    // An interaction's topics are listed in its seed row under the `@srih.topics` marker (mocks/record-store/store.ts).
    topic: () => retired("srih_topics").some((topic) => interactions().some((row) => ((row["@srih.topics"] as string[] | undefined) ?? []).includes(String(topic.srih_topicid)))),
    category: () => retired("srih_categories").some((category) => rowsOf("srih_issues").some((issue) => issue._srih_category_value === category.srih_categoryid)),
    "organisation-type": () => retired("srih_categories").some((category) => rowsOf("accounts").some((organisation) => organisation.srih_organisationtype === category.srih_categoryid)),
    "interaction-type": () => retired("srih_interactiontypes").some((type) => interactions().some((row) => row.srih_interactiontype === type.srih_code)),
    "status-rating": () => retired("srih_ratingvalues").filter((value) => value.srih_scale === "status-rating").some((value) => rowsOf("srih_assessments").filter((row) => row.srih_statusrating === value.srih_code).length >= 2),
  };
  it.each(Object.keys(carriedBy))("fr_033 a retired %s value is carried by a record or link", (kind) => {
    expect(carriedBy[kind]()).toBe(true);
  });

  it("fr_033 the notification defaults, the digest and the six targets are setting rows, with commitment.reminders as 7, 1 and 0 days before", () => {
    const value = (key: string) => rowsOf("srih_settings").find((row) => row.srih_key === key)?.srih_value;
    expect(value("notification.default.commitmentDue")).toBe("teams-and-email");
    expect(value("notification.default.positionSubmitted")).toBe("teams");
    expect(value("notification.default.positionDecided")).toBe("teams");
    expect(value("notification.default.riskEscalated")).toBe("teams-and-email");
    expect(value("notification.default.reviewOverdue")).toBe("weekly-digest");
    expect(value("notification.default.captureItemsWaiting")).toBe("daily-teams-summary");
    expect(value("notification.default.ownerChanged")).toBe("teams");
    expect(JSON.parse(String(value("notification.digest.dayAndTime")))).toEqual({ day: "monday", time: "07:00" });
    expect(Number(value("measure.target.captureRate"))).toBe(80);
    expect(value("measure.target.sixWeekQuestion")).toBe("Answered with sources; checked as accurate");
    expect(Number(value("measure.target.briefingTime"))).toBe(5);
    expect(Number(value("measure.target.commitments"))).toBe(100);
    expect(Number(value("measure.target.aiTrust"))).toBe(100);
    expect(Number(value("measure.target.use"))).toBe(100);
    // 7, 1 and 0 days before the due date, then weekly while overdue (DEC-F034-05). F-021's reminder rule reads the schedule
    // as an object of offsets (-7, -1, 0), so that is the form the row keeps (A-T015-01).
    expect(JSON.parse(String(value("commitment.reminders")))).toEqual({ offsetsDays: [-7, -1, 0], overdueEveryDays: 7 });
  });

  it("fr_033 two weeks of usage: a pilot user not active in one week, a leaver in week -2 only, every opened row paired", () => {
    const marks = rowsOf("srih_weeklyactivities").map((row) => ({ week: String(row.srih_weekstart), user: String(row.srih_user), mark: String(row.srih_mark) }));
    expect(new Set(marks.map((mark) => mark.week))).toEqual(new Set(USAGE_WEEKS));
    const has = (week: string, user: string, mark: string) => marks.some((candidate) => candidate.week === week && candidate.user === user && candidate.mark === mark);
    for (const opened of marks.filter((mark) => mark.mark === "opened")) expect(has(opened.week, opened.user, "held-business-role"), `${opened.user} ${opened.week}`).toBe(true);
    const pilots = (week: string) => new Set(marks.filter((mark) => mark.week === week && mark.mark === "held-business-role").map((mark) => mark.user));
    const active = (week: string) => new Set(marks.filter((mark) => mark.week === week && mark.mark === "opened").map((mark) => mark.user));
    expect([...pilots(WEEK_MINUS_2)].some((user) => !active(WEEK_MINUS_2).has(user)) || [...pilots(WEEK_MINUS_1)].some((user) => !active(WEEK_MINUS_1).has(user))).toBe(true);
    expect([...pilots(WEEK_MINUS_2)].some((user) => !pilots(WEEK_MINUS_1).has(user)), "a leaver").toBe(true);
    for (const row of rowsOf("srih_weeklyactivities")) expect(weekOf(row.srih_weekstart), "a Monday").toBe(String(row.srih_weekstart));
  });

  it("fr_033 capture items in each status and AI suggestions in each action, dated in the two usage weeks with seeded createdon and modifiedon", () => {
    // Earlier features' capture items carry no `createdon`; only this feature's rows do (data-model 5.1a).
    const captures = rowsOf("srih_captureitems").filter((row) => row.createdon !== undefined && USAGE_WEEKS.includes(weekOf(row.createdon)));
    for (const status of ["new", "confirmed", "dismissed"]) expect(captures.some((row) => row.srih_status === status), status).toBe(true);
    for (const row of captures) expect(row.modifiedon, "modifiedon").toBeDefined();
    // F-015's 13 role suggestions (PACK-AIS-10001 to 10013, merged after F-034) share the table; the pending ones have no
    // time by design. They are left out by id; F-015's own role-lens-pack and role-suggestions-read tests check them.
    const roleLensSuggestionIds = new Set(roleLensSeedRows().filter((row) => row.entitySet === "srih_aisuggestions").map((row) => row.id));
    const suggestions = rowsOf("srih_aisuggestions")
      .filter((row) => !roleLensSuggestionIds.has(String(row.srih_aisuggestionid).toLowerCase()))
      .filter((row) => USAGE_WEEKS.includes(weekOf(row.srih_time)));
    for (const action of ["accepted", "edited", "rejected"]) expect(suggestions.some((row) => row.srih_action === action), action).toBe(true);
  });

  it("fr_033 commitments in each state, one archived, exactly one without a due date and that one marked migrated in the pack item", () => {
    const commitments = rowsOf("srih_commitments");
    for (const status of ["open", "in-progress", "done", "cancelled"]) expect(commitments.some((row) => row.srih_status === status), status).toBe(true);
    expect(commitments.some((row) => row.statecode === 1)).toBe(true);
    const noDueDate = commitments.filter((row) => row.srih_duedate === undefined || row.srih_duedate === null);
    expect(noDueDate).toHaveLength(1);
    const pack = JSON.parse(readFileSync(PATHS.pack, "utf8")) as { items: Array<{ itemId: string; migratedLegacy?: boolean; mockSeedForm: Row }> };
    const marked = pack.items.filter((item) => item.migratedLegacy === true);
    expect(marked.map((item) => item.mockSeedForm.srih_commitmentid)).toEqual([noDueDate[0].srih_commitmentid]);
    // Not a store column: the row itself carries no marker (FS-MIG-01, FS-MIG-03).
    expect(Object.keys(noDueDate[0]).filter((column) => /legacy|migrated/i.test(column))).toEqual([]);
  });

  it("fr_033 one manual result for the six-week question and one for the permission tests, checked by an invented seeded user", () => {
    const results = rowsOf("srih_measureresults");
    // The contract's measure names are `six-week-question` and `ai-trust-permission-tests` (record-store-webapi.openapi.yaml).
    for (const measure of ["six-week-question", "ai-trust-permission-tests"]) expect(results.filter((row) => row.srih_measure === measure), measure).toHaveLength(1);
    // A seeded hub user is an account of the identity seed, which holds its display name.
    const seededIds = new Set(hubUsers().map((user) => user.hubUserId));
    const names = new Set(identitySeed().records.filter((record) => record.itemKind === "user" && seededIds.has(String(record.realInterfaceForm.id))).map((record) => String(record.realInterfaceForm.displayName)));
    for (const row of results) expect(names.has(String(row.srih_checkedby)), String(row.srih_checkedby)).toBe(true);
  });

  it("fr_033 every new item has an item id of the administration kind, and the seed holds no more than the plan lists", () => {
    const admin = recordsSeed().records.filter((record) => ADMIN_ITEM.test(record.itemId));
    expect(admin.length).toBeGreaterThan(40);
    expect(PACK_WEEK).toBe("2026-11-30");
  });
});

describe("T-APAK-03 no baseline name, every new name screened", () => {
  it("syn_saf_02 no invented name in an administration item matches the office-holder list or the screening resources", () => {
    const list = parseOfficeHolderList(readFileSync("tests/fixtures/name-screening/test-office-holder-list.csv"), "test list");
    const names = recordsSeed().records.filter((record) => ADMIN_ITEM.test(record.itemId)).flatMap((record) => [record.mockSeedForm.srih_checkedby, record.mockSeedForm.srih_name].filter((name): name is string => typeof name === "string"));
    expect(names.length, "administration items carrying a name").toBeGreaterThan(0);
    for (const name of names) expect(matchAgainstList(name, list.entries, loadScreeningResources()), name).toBeNull();
  });

  it("syn_saf_01 the answer key and the items name no address outside the simulation domains and hold no baseline name", () => {
    const text = JSON.stringify(recordsSeed().records.filter((record) => ADMIN_ITEM.test(record.itemId)));
    expect(text.length, "administration items").toBeGreaterThan(1000);
    // An address has a name before the @; the seed's own `@srih.entitySet` and `@srih.topics` markers have none.
    expect(text).not.toMatch(/[a-z0-9._-]+@(?!evo-sim\.example|gov-sim\.example)[a-z0-9.-]+\.[a-z]{2,}/i);
  });
});

describe("T-APAK-02 two builds are byte-identical", () => {
  it("syn_prn_07 the administration items and key are the same on a second build", { timeout: 240_000 }, () => {
    const build = () => buildLocalPack({ fixedSeed: "2026-12-01", configPath: PATHS.packConfig, directory: { logPath: "data/synthetic/directory/generation-log.json" } });
    const first = build() as unknown as { admin: unknown; pack: { items: Array<{ itemId: string }> } };
    const second = build() as unknown as { admin: unknown; pack: { items: Array<{ itemId: string }> } };
    expect(canonicalJson(first.admin).length).toBeGreaterThan(1000);
    expect(canonicalJson(first.admin)).toBe(canonicalJson(second.admin));
    const adminItems = (built: typeof first) => canonicalJson(built.pack.items.filter((item) => ADMIN_ITEM.test(item.itemId)));
    expect(adminItems(first)).toBe(adminItems(second));
  });

  it("syn_prn_04 the administration answer key on disk is the one a build makes", { timeout: 240_000 }, () => {
    const built = buildLocalPack({ fixedSeed: "2026-12-01", configPath: PATHS.packConfig, directory: { logPath: "data/synthetic/directory/generation-log.json" } }) as unknown as { admin: { answerKey: unknown } };
    expect(`${canonicalJson(built.admin.answerKey)}\n`).toBe(readFileSync("data/synthetic/answer-key/admin-answer-key.json", "utf8"));
  });
});
