// F-025 T021 (TS-34; FR-025, FR-027, FR-028, NFR-003, NFR-SEC-D07, SIM-DAT-01, SIM-DAT-03, SIM-DAT-05, SIM-DAT-06,
// SIM-DAT-08, SYN-CHK-02, SYN-CHK-08, SYN-CHK-11, SYN-CHK-15, SYN-CHK-16, SYN-SAF-01, SYN-SAF-06, SYN-SAF-08, SYN-SAF-09,
// SYN-SAF-10, SYN-SEED-01, SYN-SEED-04, SYN-TIM-01, SYN-PRN-07): the pack holds every F-025 case, checked on the
// generated records seed itself, with the facts worked out here from its rows and not from the hub's code.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { createRelationshipItems, generatedEarlierRows, isRelationshipRow } from "../../data/synthetic/relationship-items";
import { validatePackSafety } from "../../data/synthetic/validate-safety";
import { PACK_VERSION } from "../helpers/pack-version";
import { F022_ROW_ID, withoutF022Changes, withoutF022InteractionEffects } from "../support/f022-earlier-rows";
import { F045_ROW_ID, isF045AddedRow } from "../support/f045-added-rows";
import { withoutF031Rows } from "../support/f031-earlier-keys";
import { withoutF033Changes } from "../support/f033-earlier-rows";
import { riskKeyWithF030Risks } from "../support/f030-risk-key";
import { hubUsers, maySee, PATHS, readJsonIfThere, recordsOf, recordsSeed, rowsOf, scopeOf, sensitivityOf, type Row } from "../support/register-pack";

/**
 * The base F-025 was last merged with (chore/sdd-factory-setup at 667727dca5, the second parent of the merge before the
 * code gate), whose records seed holds the 6 placeholder assessments and every earlier row, F-021's included. (It was
 * 5b840f5e, the commit F-025 was first built on; F-021 merged after that and changed earlier rows, as its own test allows.)
 */
const BASE_COMMIT = "667727dca5";
/** F-026's last commit before it took in the base with F-025 (the first parent of that merge): its risk key holds F-026's risks. */
const F026_BEFORE_BASE_MERGE = "b4aca7fdc";
const T = Date.UTC(2026, 11, 1);
const DAY = 24 * 60 * 60 * 1000;
const PLAN_PATH = "data/synthetic/config/relationship-plan.json";
const ARCHIVED = 1;
const STATUSES = ["strong", "steady", "cooling", "at-risk"];

interface Plan {
  cases: Array<{ caseId: string; stakeholder: string; pageSize?: number }>;
  weightConfigurations: Array<{ configurationId: string; weights: Record<string, number>; reversedPair?: string[] }>;
}
const plan = (): Plan => JSON.parse(readFileSync(PLAN_PATH, "utf8")) as Plan;
const stakeholderOf = (caseId: string): string => plan().cases.find((planned) => planned.caseId === caseId)?.stakeholder ?? `no case ${caseId}`;

const assessments = () => rowsOf("srih_assessments");
const assessmentsOf = (stakeholderId: string) => assessments().filter((row) => row._srih_stakeholder_value === stakeholderId)
  .sort((first, second) => Date.parse(String(second.srih_assessedon)) - Date.parse(String(first.srih_assessedon)));
const daysBeforeT = (row: Row) => Math.round((T - Date.parse(String(row.srih_assessedon))) / DAY);
const latestOf = (stakeholderId: string) => assessmentsOf(stakeholderId)[0];

/** Whole days from T to the last confirmed contact of a person (links and interactions both active), or undefined. */
function lastContactDays(personId: string): number | undefined {
  const confirmed = new Map(rowsOf("srih_interactions").filter((row) => row.srih_status === "confirmed" && row.statecode === 0)
    .map((row) => [row.srih_interactionid, Date.parse(String(row.srih_occurredat))]));
  const days = rowsOf("srih_links").filter((row) => row.statecode === 0 && row._srih_person_value === personId && confirmed.has(row._srih_artefact_value))
    .map((row) => Math.floor((T - (confirmed.get(row._srih_artefact_value) as number)) / DAY));
  return days.length === 0 ? undefined : Math.min(...days);
}

const sumOf = (row: Row, weights: Record<string, number>) =>
  weights.power * Number(row.srih_power) + weights.proximity * Number(row.srih_proximity) + weights.interest * Number(row.srih_interest) + weights.urgency * Number(row.srih_urgency);

describe("TS-34 the assessments of the pack (FR-025 item 1)", () => {
  it("fr_025 holds exactly 602 assessments: the 6 placeholders unchanged, 594 new and the 2 of F-034", () => {
    // F-034 adds two assessments under the retired status `cooling` (admin-items.ts); they are not relationship rows.
    expect(assessments()).toHaveLength(602);
    const before = JSON.parse(execFileSync("git", ["show", `${BASE_COMMIT}:${PATHS.recordsSeed}`], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })) as ReturnType<typeof recordsSeed>;
    const placeholders = rowsOf("srih_assessments", before);
    expect(placeholders).toHaveLength(6);
    const now = new Map(assessments().map((row) => [row.srih_assessmentid, row]));
    for (const row of placeholders) expect(now.get(row.srih_assessmentid)).toEqual(row);
    expect(recordsOf("srih_assessments").filter((record) => isRelationshipRow(record))).toHaveLength(594);
  });

  it("fr_025 every assessment is dated within the 24 months (731 days) before T", () => {
    for (const row of assessments()) {
      const days = daysBeforeT(row);
      expect(days, String(row.srih_assessmentid)).toBeGreaterThanOrEqual(0);
      expect(days, String(row.srih_assessmentid)).toBeLessThanOrEqual(731);
    }
  });

  it("fr_025 covers both scopes, all three levels, people and organisations, four statuses, three sentiments and none, every score 1 to 5", () => {
    const rows = assessments();
    const scopes = new Set(rows.map(scopeOf));
    expect(scopes.has("network") && scopes.has("retail-facing")).toBe(true);
    expect(new Set(rows.map(sensitivityOf))).toEqual(new Set(["general", "sensitive", "restricted"]));
    const people = new Set(rowsOf("contacts").map((row) => row.contactid));
    const organisations = new Set(rowsOf("accounts").map((row) => row.accountid));
    expect(rows.some((row) => people.has(row._srih_stakeholder_value))).toBe(true);
    expect(rows.some((row) => organisations.has(row._srih_stakeholder_value))).toBe(true);
    expect(new Set(rows.map((row) => row.srih_statusrating))).toEqual(new Set(STATUSES));
    expect(new Set(rows.map((row) => row.srih_sentiment ?? "none"))).toEqual(new Set(["positive", "neutral", "negative", "none"]));
    for (const field of ["srih_power", "srih_proximity", "srih_interest", "srih_urgency"]) {
      expect(new Set(rows.map((row) => row[field])), field).toEqual(new Set([1, 2, 3, 4, 5]));
    }
  });

  it("fr_025 takes each assessment's scope and level from its stakeholder", () => {
    const stakeholders = new Map([...rowsOf("contacts"), ...rowsOf("accounts")].map((row) => [String(row.contactid ?? row.accountid), row]));
    for (const row of assessments()) {
      const stakeholder = stakeholders.get(String(row._srih_stakeholder_value));
      expect(stakeholder, String(row.srih_assessmentid)).toBeDefined();
      expect([scopeOf(row), sensitivityOf(row)], String(row.srih_assessmentid)).toEqual([scopeOf(stakeholder!), sensitivityOf(stakeholder!)]);
    }
  });
});

describe("TS-34 the named cases (FR-025 items 2 to 9)", () => {
  it("fr_025 ASM-COOLING has at least five assessments, Strong then Steady then Cooling, the change to Cooling about 7 months before T", () => {
    const history = assessmentsOf(stakeholderOf("ASM-COOLING")).reverse();
    expect(history.length).toBeGreaterThanOrEqual(5);
    const order = history.map((row) => row.srih_statusrating);
    expect(order[0]).toBe("strong");
    expect(order.at(-1)).toBe("cooling");
    expect(order.indexOf("steady")).toBeGreaterThan(order.indexOf("strong"));
    expect(order.indexOf("cooling")).toBeGreaterThan(order.lastIndexOf("steady"));
    const change = daysBeforeT(history[order.indexOf("cooling")]);
    expect(change).toBeGreaterThanOrEqual(195);
    expect(change).toBeLessThanOrEqual(230);
  });

  it("fr_025 the needs-attention cases sit where the plan says: At risk; 60 and 61 days; 74 days; a draft only; never contacted", () => {
    expect(latestOf(stakeholderOf("ASM-ATRISK")).srih_statusrating).toBe("at-risk");
    expect(lastContactDays(stakeholderOf("ASM-STALE-60"))).toBe(60);
    expect(lastContactDays(stakeholderOf("ASM-STALE-61"))).toBe(61);
    expect(lastContactDays(stakeholderOf("ASM-STALE-74"))).toBe(74);
    const draftOnly = stakeholderOf("ASM-DRAFT-ONLY");
    const draftIds = new Set(rowsOf("srih_interactions").filter((row) => row.srih_status === "draft").map((row) => row.srih_interactionid));
    const linked = rowsOf("srih_links").filter((row) => row._srih_person_value === draftOnly);
    expect(linked.some((row) => draftIds.has(row._srih_artefact_value))).toBe(true);
    expect(lastContactDays(draftOnly)).toBeGreaterThan(60);
    const never = stakeholderOf("ASM-NEVER");
    expect(lastContactDays(never)).toBeUndefined();
    expect(assessmentsOf(never).length).toBeGreaterThan(0);
    // At least three have a last confirmed contact more than 60 days ago and had one before (here: 61, 74 and the draft-only case).
    const stale = ["ASM-STALE-61", "ASM-STALE-74", "ASM-DRAFT-ONLY"].map((caseId) => lastContactDays(stakeholderOf(caseId)) ?? 0);
    expect(stale.filter((days) => days > 60).length).toBeGreaterThanOrEqual(3);
  });

  it("fr_025 two stakeholders tie on the weighted sum under the default weights, and the two weight sets that reverse a named pair do", () => {
    const configurations = plan().weightConfigurations;
    const weights = (id: string) => configurations.find((configuration) => configuration.configurationId === id)!.weights;
    const [tieA, tieB] = ["ASM-TIE-A", "ASM-TIE-B"].map((caseId) => latestOf(stakeholderOf(caseId)));
    expect(sumOf(tieA, weights("default"))).toBe(sumOf(tieB, weights("default")));
    const [sharedA, sharedB] = ["ASM-SHARED-A", "ASM-SHARED-B"].map((caseId) => latestOf(stakeholderOf(caseId)));
    expect([sharedA.srih_power, sharedA.srih_interest]).toEqual([sharedB.srih_power, sharedB.srih_interest]);
    expect(sumOf(sharedA, weights("default"))).toBeGreaterThan(sumOf(sharedB, weights("default")));
    expect(sumOf(sharedA, weights("reversing"))).toBeLessThan(sumOf(sharedB, weights("reversing")));
    expect(configurations.find((configuration) => configuration.configurationId === "reversing")?.reversedPair).toEqual(["ASM-SHARED-A", "ASM-SHARED-B"]);
    expect(configurations.filter((configuration) => ["all-zero", "eleven", "minus-one"].includes(configuration.configurationId))).toHaveLength(3);
  });

  it("fr_025 the ownership cases: primary, secondary, steward only, not an owner, an owner without the column profile, a lost owner with history", () => {
    const users = new Map(hubUsers().map((user) => [user.hubUserId, user]));
    const assignmentsOf = (caseId: string) => rowsOf("srih_relationshipassignments").filter((row) => row._srih_stakeholder_value === stakeholderOf(caseId));
    const typesOf = (caseId: string) => assignmentsOf(caseId).map((row) => row.srih_assignmenttype);
    expect(typesOf("ASM-OWN-PRIMARY")).toContain("primary-owner");
    expect(typesOf("ASM-OWN-SECONDARY")).toEqual(expect.arrayContaining(["primary-owner", "secondary"]));
    expect(typesOf("ASM-OWN-STEWARD")).toContain("steward");
    expect(rowsOf("srih_relationshipassignments").filter((row) => row.srih_assignmenttype === "steward").length).toBeGreaterThan(0);
    const noneOwners = assignmentsOf("ASM-OWN-NONE").map((row) => row._srih_internaluser_value);
    expect(noneOwners.length).toBeGreaterThan(0);
    // The owner of ASM-OWN-NOPROFILE holds no column profile.
    const noProfileOwner = users.get(String(assignmentsOf("ASM-OWN-NOPROFILE").find((row) => row.srih_assignmenttype === "primary-owner")?._srih_internaluser_value));
    expect(noProfileOwner?.holdsColumnProfile).toBe(false);
    // The lost owner has an ended primary assignment and an assessment of theirs in the history.
    const lost = assignmentsOf("ASM-OWN-LOST");
    const ended = lost.find((row) => row.srih_assignmenttype === "primary-owner" && row.srih_end !== undefined);
    expect(ended).toBeDefined();
    expect(Date.parse(`${ended!.srih_end}T00:00:00Z`)).toBeLessThan(T);
    expect(lost.some((row) => row.srih_assignmenttype === "primary-owner" && row.srih_end === undefined && row._srih_internaluser_value !== ended!._srih_internaluser_value)).toBe(true);
    expect(assessmentsOf(stakeholderOf("ASM-OWN-LOST")).some((row) => row._srih_assessedby_value === ended!._srih_internaluser_value)).toBe(true);
  });

  it("fr_025 the access cases: a restricted stakeholder, the F-005 canary, an organisation hidden from some users, people with two or more roles", () => {
    const restricted = [...rowsOf("contacts"), ...rowsOf("accounts")].find((row) => String(row.contactid ?? row.accountid) === stakeholderOf("ASM-RESTRICTED"))!;
    expect(sensitivityOf(restricted)).toBe("restricted");
    expect(assessmentsOf(stakeholderOf("ASM-RESTRICTED")).length).toBeGreaterThan(0);
    const canary = assessmentsOf(stakeholderOf("ASM-CANARY")).find((row) => /CANARY-N2-ASM-RET-7F3A/.test(String(row.srih_comment)));
    expect(canary, "the F-005 assessment canary is reused").toBeDefined();
    expect(scopeOf(canary!)).toBe("retail-facing");
    // ASM-ORG-HIDDEN: every person of the organisation is hidden from some seeded user who holds a role that views records.
    const organisationId = stakeholderOf("ASM-ORG-HIDDEN");
    const people = rowsOf("contacts").filter((row) => row._parentcustomerid_value === organisationId);
    expect(people.length).toBeGreaterThan(0);
    expect(hubUsers().some((user) => people.every((person) => !maySee(user, person)) && user.roles.includes("se_lead") === false && user.roles.includes("engager"))).toBe(true);
    // ASM-ROLES: a person with two or more roles on links.
    const roles = new Set(rowsOf("srih_links").filter((row) => row._srih_person_value === stakeholderOf("ASM-ROLES")).map((row) => row._srih_role_value));
    expect(roles.size).toBeGreaterThanOrEqual(2);
    // Users with and without the column profile, in each scope.
    for (const scope of ["network", "retail-facing"]) {
      const inScope = hubUsers().filter((user) => user.scopes.includes(scope) && user.roles.length > 0);
      expect(inScope.some((user) => user.holdsColumnProfile), scope).toBe(true);
      expect(inScope.some((user) => !user.holdsColumnProfile), scope).toBe(true);
    }
  });

  it("fr_025 the heat-map cases: people in every column (Not assessed too), in one column only, and a cell with more than one person", () => {
    const columnsOf = (organisationId: string) => rowsOf("contacts").filter((row) => row._parentcustomerid_value === organisationId && row.statecode === 0)
      .map((row) => latestOf(String(row.contactid))?.srih_statusrating ?? "not-assessed");
    expect(new Set(columnsOf(stakeholderOf("ASM-HEAT-ALL")))).toEqual(new Set([...STATUSES, "not-assessed"]));
    expect(new Set(columnsOf(stakeholderOf("ASM-HEAT-ONE"))).size).toBe(1);
    const overflow = columnsOf(stakeholderOf("ASM-HEAT-OVERFLOW"));
    const biggest = Math.max(...STATUSES.map((status) => overflow.filter((column) => column === status).length));
    const pageSize = plan().cases.find((planned) => planned.caseId === "ASM-HEAT-OVERFLOW")?.pageSize ?? Infinity;
    expect(biggest, "one cell holds more people than one page").toBeGreaterThan(pageSize);
  });

  it("fr_025 ASM-ARCHIVED is an archived stakeholder who would otherwise be flagged, and the retry and concurrent cases have owners", () => {
    const archived = rowsOf("contacts").find((row) => row.contactid === stakeholderOf("ASM-ARCHIVED"))!;
    expect(archived.statecode).toBe(ARCHIVED);
    expect(latestOf(stakeholderOf("ASM-ARCHIVED")).srih_statusrating).toBe("at-risk");
    const owners = (caseId: string) => rowsOf("srih_relationshipassignments").filter((row) => row._srih_stakeholder_value === stakeholderOf(caseId) && ["primary-owner", "secondary"].includes(String(row.srih_assignmenttype)));
    expect(owners("ASM-RETRY").length).toBeGreaterThanOrEqual(1);
    expect(owners("ASM-CONCURRENT").length).toBeGreaterThanOrEqual(2);
  });

  it("fr_025 every case names a stakeholder the pack holds, and no case stakeholder is a person outside the cast", () => {
    const cast = new Set(rowsOf("contacts").map((row) => row.contactid));
    const organisations = new Set(rowsOf("accounts").map((row) => row.accountid));
    for (const planned of plan().cases) expect(cast.has(planned.stakeholder) || organisations.has(planned.stakeholder), planned.caseId).toBe(true);
    const caseIds = plan().cases.map((planned) => planned.caseId);
    for (const caseId of ["ASM-COOLING", "ASM-ATRISK", "ASM-STALE-60", "ASM-STALE-61", "ASM-STALE-74", "ASM-DRAFT-ONLY", "ASM-NEVER", "ASM-TIE-A", "ASM-TIE-B", "ASM-SHARED-A", "ASM-SHARED-B",
      "ASM-OWN-PRIMARY", "ASM-OWN-SECONDARY", "ASM-OWN-STEWARD", "ASM-OWN-NONE", "ASM-OWN-NOPROFILE", "ASM-OWN-LOST", "ASM-RESTRICTED", "ASM-CANARY", "ASM-ORG-HIDDEN", "ASM-ROLES",
      "ASM-HEAT-ALL", "ASM-HEAT-ONE", "ASM-HEAT-OVERFLOW", "ASM-ARCHIVED", "ASM-RETRY", "ASM-CONCURRENT"]) expect(caseIds, caseId).toContain(caseId);
  });
});

describe("TS-34 the pack's safety and repeatability (FR-027, FR-028)", () => {
  it("fr_027 two builds are identical and the seed records the pack version", () => {
    // F-045 (T035) adds a person, four issues and four links to the seed after F-025's layout is made, so the layout is
    // rebuilt from the earlier rows without them, as the generator makes it (data/synthetic/generate-pack.ts).
    const itemsAsGenerated = () => createRelationshipItems(hubUsers() as never, generatedEarlierRows().filter((row) => !isF045AddedRow(row.itemId)));
    const first = itemsAsGenerated();
    expect(first.length).toBeGreaterThan(594);
    expect(canonicalJson(itemsAsGenerated())).toBe(canonicalJson(first));
    expect(recordsSeed().packVersion).toBe(PACK_VERSION);
    const seeded = new Map(recordsSeed().records.map((record) => [record.itemId, record]));
    for (const item of first) expect(canonicalJson(seeded.get(item.itemId)?.mockSeedForm), item.itemId).toBe(canonicalJson(item.mockSeedForm));
    expect(JSON.parse(readFileSync(PATHS.packConfig, "utf8")).packVersion).toBe(PACK_VERSION);
  });

  it("fr_027 every earlier row of the records seed is unchanged", () => {
    const before = JSON.parse(execFileSync("git", ["show", `${BASE_COMMIT}:${PATHS.recordsSeed}`], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })) as ReturnType<typeof recordsSeed>;
    const now = new Map(recordsSeed().records.map((record) => [record.itemId, record]));
    // F-027, merged with the base after F-025, appends the FILTER-014 marker to one interaction's private note
    // (DEC-F027-01); that change is its own, so the marker is dropped before the comparison.
    const withoutF027Marker = (record: unknown): unknown => (record === undefined ? undefined : JSON.parse(JSON.stringify(record).replaceAll(" OPINION-MARKER-CON10-014", "")));
    // F-033 (merged after F-027) changes two values in earlier rows, and only these are left out of both sides
    // (tests/support/f033-earlier-rows.ts): `srih_source` of the unverified person and organisation, and F-033's one field in
    // the setting `access.hiddenFields`. Every other value of every earlier row is still compared.
    type SeedRow = (typeof before.records)[number];
    const comparable = (row: SeedRow | undefined, earlierRow: SeedRow): unknown => (row === undefined ? undefined : withoutF027Marker({
      ...row,
      // F-022 (pack 2.31.0, T086) changes seven named columns of the placeholder positions and versions
      // (tests/support/f022-earlier-rows.ts); they are left out of both sides too.
      mockSeedForm: withoutF022Changes(withoutF033Changes(row.mockSeedForm, earlierRow.mockSeedForm)),
      ...(row.realInterfaceForm === undefined ? {} : { realInterfaceForm: withoutF022Changes(withoutF033Changes(row.realInterfaceForm, earlierRow.mockSeedForm)) }),
    }));
    for (const record of before.records) expect(comparable(now.get(record.itemId), record), record.itemId).toEqual(comparable(record, record));
  });

  it("fr_027 the earlier features' answer keys are unchanged but for the pack version and the hashes of the seed files", () => {
    // Drops the fields a version bump or a new seed row must change; everything else has to be equal.
    // F-025's own interactions (ids 9501 and up, relationship-layout.ts) now appear in the timelines of the people they
    // link, which T026 allows ("update earlier count expectations only where the new rows change them"). They are
    // dropped from both sides, so every earlier entry still has to be equal.
    const isF025Interaction = (inner: unknown): boolean =>
      typeof inner === "object" && inner !== null && /^5eed0003-0000-4000-8000-0000000095\d\d$/.test(String((inner as { id?: unknown }).id));
    // F-026, merged with the base after F-025, adds its own issues, commitments, risks and links (rows 6101 and up,
    // accountability-layout.ts), which the register, interaction and risk keys list where they link. They are dropped from
    // both sides the same way, so every earlier entry still has to be equal.
    const F026_ROW = /^5eed00\d\d-0000-4000-8000-0000000061\d\d$/;
    const isF026Row = (inner: unknown): boolean =>
      F026_ROW.test(String(typeof inner === "object" && inner !== null ? (inner as { id?: unknown }).id : inner));
    // F-022 (pack 2.31.0, T086) adds its own issues (rows 60001 and up), listed where they link; dropped the same way.
    const isF022Row = (inner: unknown): boolean =>
      F022_ROW_ID.test(String(typeof inner === "object" && inner !== null ? (inner as { id?: unknown }).id : inner));
    // F-045 (pack 2.37.0, T035) adds its own issues (rows 80001 to 80004), listed where they link to person 3003; dropped the same way.
    const isF045Row = (inner: unknown): boolean =>
      F045_ROW_ID.test(String(typeof inner === "object" && inner !== null ? (inner as { id?: unknown }).id : inner));
    // F-022's own interactions also change four derived values of the interaction key's earlier cases (see withoutF022InteractionEffects).
    const plain = (value: unknown): unknown => withoutF022InteractionEffects(JSON.parse(JSON.stringify(value, (name, inner) => {
      if (["packVersion", "recordsSeedSha256", "identitySeedSha256"].includes(name)) return undefined;
      // F-042 (T008) adds one hub-only commitment, which the interaction key lists in `commitmentOrder`; dropped from both sides.
      // F-030's rows (ids numbered from 30001, any record kind) are dropped the same way, for the same reason.
      const isF030Row = (one: unknown) => typeof one === "string" && /^[0-9a-f]{8}-0000-4000-8000-0000000[3]\d{4}$/.test(one);
      return Array.isArray(inner) ? inner.filter((item) => !isF025Interaction(item) && !isF026Row(item) && !isF022Row(item) && !isF030Row(item) && item !== "5eed0005-0000-4000-8000-00000f042001" && !isF045Row(item)) : inner;
    })));
    // F-026's six risks also change the risk key's totals and matrix counts, which no filter can undo. F-025 does not
    // change the risk key, so it is compared with F-026's key just before the base merge (the first parent of the merge
    // commit), which holds every earlier risk and F-026's.
    const beforeCommitOf = (name: string) => (name === "risk-answer-key" ? F026_BEFORE_BASE_MERGE : BASE_COMMIT);
    for (const name of ["register-answer-key", "interaction-answer-key", "risk-answer-key", "capture-answer-key", "design-system-answer-key"]) {
      const path = `data/synthetic/answer-key/${name}.json`;
      const before = JSON.parse(execFileSync("git", ["show", `${beforeCommitOf(name)}:${path}`], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })) as unknown;
      const now = readJsonIfThere(path);
      // F-030's risks (rows 30001 and up) change the risk key's `total` and matrix `counts`. Those numbers are compared too: each is the earlier
      // number plus the F-030 risks the key itself lists in that view (pr feedback 6, ruling 3; DEC-F031-PACK-01 names this count field).
      const expected = name === "risk-answer-key" ? riskKeyWithF030Risks(before, now) : before;
      // DEC-F031-PACK-01 (ruling B): F-031's new records may appear in an earlier key; every other entry still has to be equal.
      expect(withoutF031Rows(plain(now)), name).toEqual(withoutF031Rows(plain(expected)));
    }
  });

  it("fr_028 every new item is marked simulated, safe, from the cast, on the simulation domains, and in the writing audit under WVR-002", () => {
    const items = createRelationshipItems();
    const pack = JSON.parse(readFileSync(PATHS.pack, "utf8")) as { syntheticPersons: never[] };
    expect(validatePackSafety({ items, syntheticPersons: pack.syntheticPersons, texts: [JSON.stringify(items)] }).reasons).toEqual([]);
    expect(items.every((item) => item.simulatedMarking === true)).toBe(true);
    // The new rows hold no email address at all, so no domain other than the simulation ones can appear.
    expect(JSON.stringify(items)).not.toMatch(/[\w.]+@[\w-]+\.\w+/);
    const stakeholders = new Set([...rowsOf("contacts"), ...rowsOf("accounts")].map((row) => row.contactid ?? row.accountid));
    for (const item of items.filter((candidate) => candidate.mockSeedForm._srih_stakeholder_value !== undefined)) {
      expect(stakeholders.has(item.mockSeedForm._srih_stakeholder_value), item.itemId).toBe(true);
    }
    const audit = JSON.parse(readFileSync(PATHS.writingAudit, "utf8")) as Array<{ itemId: string; safetyDecisionIds: string[] }>;
    const audited = new Map(audit.map((record) => [record.itemId, record]));
    for (const item of items) expect(audited.get(item.itemId)?.safetyDecisionIds, item.itemId).toContain("WVR-002");
    expect(audited.has(PLAN_PATH)).toBe(true);
  });

  it("fr_028 the generation log records the answer key before the items, each generation logged", () => {
    const log = readJsonIfThere<{ packVersion: string; entries: Array<{ step: string; order: number }> }>("data/synthetic/generated/relationship-generation-log.json");
    expect(log?.packVersion).toBe(PACK_VERSION);
    expect(log?.entries.map((entry) => [entry.step, entry.order])).toEqual([["relationship-answer-key", 1], ["relationship-items", 2]]);
  });

  it("syn_chk_15 npm run validate and npm run reconcile pass, the Local counts within 5%", () => {
    for (const script of ["validate", "reconcile"]) {
      expect(() => execFileSync("npm", ["run", script], { encoding: "utf8", stdio: "pipe", maxBuffer: 64 * 1024 * 1024 }), script).not.toThrow();
    }
  }, 300_000);
});
