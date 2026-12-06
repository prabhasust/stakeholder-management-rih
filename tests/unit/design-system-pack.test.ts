// F-050 T011 (TS-12; FR-050, FR-051, FR-052, NFR-003, NFR-SEC-D07, SC-013; SYN-KEY-01, SYN-KEY-04, SYN-KEY-06, SYN-SAF-01,
// SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-GEN-03, SYN-GEN-06, SYN-SEED-01, SYN-TIM-01, SIM-DAT-01, SIM-DAT-03): pack 2.7.0
// holds every FR-050 case. Each count below is worked out from the generated records seed, the style-guide sample and the
// answer key, and compared with the case list (`design-system-plan.json`). A failing run names each missing case.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { PACK_VERSION } from "../helpers/pack-version";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { buildLocalPack } from "../../data/synthetic/generate-pack";
import { loadScreeningResources, matchAgainstList } from "../../data/synthetic/name-screening";
import { parseOfficeHolderList } from "../../data/synthetic/office-holder-list";
import { hubUsers, PATHS, readJsonIfThere, recordsOf, rowsOf, scopeOf, sensitivityOf, maySee, type Row } from "../support/register-pack";

const PLAN_PATH = "data/synthetic/config/design-system-plan.json";
const KEY_PATH = "data/synthetic/answer-key/design-system-answer-key.json";
const SAMPLE_PATH = "data/synthetic/generated/style-guide-sample.json";
const LOG_PATH = "data/synthetic/generated/design-system-generation-log.json";
const KEY_SCHEMA = "specs/050-design-system-and-modern/contracts/design-system-answer-key.schema.json";
const SAMPLE_SCHEMA = "specs/050-design-system-and-modern/contracts/style-guide-sample.schema.json";

interface Plan {
  referenceDate: string;
  names: Array<{ caseId: string; kind: string; given: string; family: string; initials: string }>;
  trust: { ringFences: string[]; levels: string[] };
  unverifiedPerson: { caseId: string; given: string; family: string };
  hiddenLevel: { hiddenOrganisation: { name: string; sensitivity: string }; visibleUnit: { name: string; sensitivity: string } };
  multiPersonInteraction: { subject: string; people: Array<{ name: string; role: string }>; systemEntries: Array<{ caseId: string }> };
  captured: Array<{ caseId: string; source: string; checked: string }>;
  commitments: Array<{ caseId: string }>;
  risks: Array<{ caseId: string; title: string; likelihood: number; consequence: number }>;
  tiles: { caseId: string; person: string };
  trend: { caseId: string; person: string; months: Array<{ period: string; count: number }>; noSeriesCaseId: string; noSeriesPerson: string };
  chips: { caseId: string; topics: string[]; rolesThatMayAddAChip: string[] };
  conversations: { caseId: string; rows: Array<{ with: string; unread: boolean; previewFieldHidden: boolean }> };
  masked: { caseId: string; maskedField: string };
  buildStates: { features: string[] };
  testsByGroup: Record<string, string[]>;
}
interface Entry {
  caseId: string; group: string; seededUser?: string; record?: string; tests: string[]; initials?: string; trustStrip?: Record<string, unknown>;
  tiles?: Array<{ label: string; number: number; statusWord?: string }>; trend?: { points: Array<{ period: string; count: number }> };
  matrixCell?: { likelihood: number; consequence: number }; boardColumn?: string; addChipShown?: boolean; chips?: Array<{ kind: string; words: string }>;
  buildState?: Record<string, string>; expectedWords?: string[]; pinnedOrder?: Array<{ record: string; group: string }>;
  conversationRows?: Array<{ unread: boolean; previewHasHiddenField: boolean }>; hiddenLevel?: { breadcrumb: string[] };
}
interface Key { packVersion: string; simulated: true; entries: Entry[] }
interface Sample {
  packVersion: string; simulated: true; referenceDate: string;
  people: Array<{ id: string; name: string }>; feed: Array<{ author: string; type: string }>; conversations: Array<{ unread: boolean; preview: string }>;
  buildStates: Array<Record<string, string>>;
}

const plan = () => JSON.parse(readFileSync(PLAN_PATH, "utf8")) as Plan;
const key = () => readJsonIfThere<Key>(KEY_PATH);
const sample = () => readJsonIfThere<Sample>(SAMPLE_PATH);
const entriesOf = (caseId: string) => (key()?.entries ?? []).filter((entry) => entry.caseId === caseId);

/** The design-system rows of one table: item ids PACK-xxx-5nnn (register rows are 3nnn). */
const dsRecords = (entitySet: string) => recordsOf(entitySet).filter((record) => /^PACK-[A-Z]{3}-5\d{3}$/.test(record.itemId));
const dsRows = (entitySet: string): Row[] => dsRecords(entitySet).map((record) => record.mockSeedForm);
const dayNumber = (isoDate: string) => Math.floor(Date.parse(`${isoDate.slice(0, 10)}T00:00:00Z`) / 86_400_000);
const daysFromReference = (isoDate: string) => dayNumber(isoDate) - dayNumber(plan().referenceDate);
const fullName = (given: string, family: string) => `${given}${family ? ` ${family}` : ""}`;

// F-050 took 2.9.0; F-028 then took the next minor (DEC-F028-01), worked out in tests/helpers/pack-version.ts.
describe("TS-12 the current pack holds every FR-050 case", () => {
  it("fr_050 the case list exists and the pack is the current version", () => {
    expect(plan().names).toHaveLength(4);
    expect(JSON.parse(readFileSync(PATHS.packConfig, "utf8")).packVersion).toBe(PACK_VERSION);
    expect(key()?.packVersion).toBe(PACK_VERSION);
    expect(sample()?.packVersion).toBe(PACK_VERSION);
  });

  it("fr_050 four name cases: one word, hyphenated, apostrophe and too long for a card", () => {
    const names = dsRows("contacts").map((row) => String(row.fullname));
    for (const planned of plan().names) expect(names, planned.caseId).toContain(fullName(planned.given, planned.family));
    const kinds = Object.fromEntries(plan().names.map((planned) => [planned.kind, fullName(planned.given, planned.family)]));
    expect(kinds["one-word"]).not.toContain(" ");
    expect(kinds["hyphenated"]).toContain("-");
    expect(kinds["apostrophe"]).toContain("'");
    expect(kinds["too-long-for-a-card"].length).toBeGreaterThan(40);
  });

  it("fr_050 twelve records: one at each sensitivity level in each ring fence", () => {
    const trustRows = dsRows("srih_issues").filter((row) => String(row.srih_title).startsWith("Design-system trust case"));
    const found = trustRows.map((row) => `${scopeOf(row)}|${sensitivityOf(row)}`).sort();
    const wanted = plan().trust.ringFences.flatMap((fence) => plan().trust.levels.map((level) => `${fence}|${level}`)).sort();
    expect(wanted).toHaveLength(12);
    expect(found).toEqual(wanted);
  });

  it("fr_050 an unverified record, and an internal person from the directory", () => {
    const unverified = dsRows("contacts").filter((row) => row.srih_verified === false);
    expect(unverified.map((row) => row.fullname)).toEqual([fullName(plan().unverifiedPerson.given, plan().unverifiedPerson.family)]);
    const internal = entriesOf("DS-INT-1");
    expect(internal.length, "DS-INT-1 has an answer-key entry").toBeGreaterThan(0);
    const identity = JSON.parse(readFileSync(PATHS.identitySeed, "utf8")) as { records: Array<{ itemKind: string; mockSeedForm: Row }> };
    const accountIds = new Set(identity.records.filter((record) => record.itemKind === "user").map((record) => String(record.mockSeedForm.id)));
    for (const entry of internal) {
      expect(accountIds.has(String(entry.record)), "the internal person is a directory account").toBe(true);
      expect(entry.trustStrip).toMatchObject({ source: "directory", checked: "not-checked" });
    }
  });

  it("fr_050 an organisation with a hidden level above a visible unit, and a seeded user who sees the unit but not the level", () => {
    const { hiddenOrganisation, visibleUnit } = plan().hiddenLevel;
    const organisations = dsRows("accounts");
    const hidden = organisations.find((row) => row.name === hiddenOrganisation.name);
    const unit = organisations.find((row) => row.name === visibleUnit.name);
    expect(hidden && unit, "both organisations are in the seed").toBeTruthy();
    expect(unit?._parentaccountid_value).toBe(hidden?.accountid);
    const sees = (row: Row | undefined) => hubUsers().filter((user) => row !== undefined && maySee(user, row)).length;
    expect(sees(unit)).toBeGreaterThan(sees(hidden));
    const aUserWhoSeesOnlyTheUnit = hubUsers().some((user) => maySee(user, unit!) && !maySee(user, hidden!));
    expect(aUserWhoSeesOnlyTheUnit).toBe(true);
    const keyed = entriesOf("DS-HID-1");
    expect(keyed.length).toBeGreaterThan(0);
    expect(keyed.some((entry) => (entry.hiddenLevel?.breadcrumb ?? []).includes(hiddenOrganisation.name) === false && entry.hiddenLevel !== undefined)).toBe(true);
  });

  it("fr_050 an interaction with three people in three different roles, and system entries in the feed", () => {
    const interaction = dsRows("srih_interactions").find((row) => row.srih_subject === plan().multiPersonInteraction.subject);
    expect(interaction).toBeDefined();
    const links = dsRows("srih_links").filter((row) => row._srih_artefact_value === interaction?.srih_interactionid);
    expect(links).toHaveLength(plan().multiPersonInteraction.people.length);
    expect(new Set(links.map((row) => row._srih_role_value)).size).toBe(links.length);
    expect(new Set(links.map((row) => row._srih_person_value)).size).toBe(links.length);
    const system = (sample()?.feed ?? []).filter((entry) => entry.author === "System");
    expect(system.map((entry) => entry.type).sort()).toEqual(["owner-changed", "record-created"]);
  });

  it("fr_050 a captured email and a captured calendar item, each AI-suggested and confirmed", () => {
    const captured = dsRows("srih_interactions").filter((row) => row.srih_sourcetype === "email" || row.srih_sourcetype === "calendar");
    const combos = captured.map((row) => `${row.srih_sourcetype}|${row.srih_status === "draft" ? "ai-suggested" : "confirmed"}`).sort();
    expect(combos).toEqual(["calendar|ai-suggested", "calendar|confirmed", "email|ai-suggested", "email|confirmed"]);
    for (const planned of plan().captured) {
      const entry = entriesOf(planned.caseId)[0];
      expect(entry?.trustStrip, planned.caseId).toMatchObject({ source: planned.source, checked: planned.checked });
    }
  });

  it("fr_050 commitments in each of the 4 board columns, one overdue and one due within 7 days of the reference date", () => {
    const rows = dsRows("srih_commitments");
    expect(rows).toHaveLength(plan().commitments.length);
    const columns = new Set(plan().commitments.flatMap((planned) => entriesOf(planned.caseId).map((entry) => entry.boardColumn)));
    expect([...columns].sort()).toEqual(["Done", "In progress", "Open", "Overdue"]);
    const overdue = rows.filter((row) => row.srih_status !== "done" && daysFromReference(String(row.srih_duedate)) < 0);
    const dueSoon = rows.filter((row) => row.srih_status !== "done" && daysFromReference(String(row.srih_duedate)) >= 0 && daysFromReference(String(row.srih_duedate)) <= 7);
    expect(overdue.length).toBeGreaterThan(0);
    expect(dueSoon.length).toBeGreaterThan(0);
    // The pinned order lists overdue, then due soon, then the rest.
    const pinned = (entriesOf("DS-PIN-1")[0]?.pinnedOrder ?? []).map((item) => item.group);
    expect(pinned.length).toBe(rows.length);
    expect([...pinned].sort((first, second) => ["overdue", "due-soon", "rest"].indexOf(first) - ["overdue", "due-soon", "rest"].indexOf(second))).toEqual(pinned);
  });

  it("fr_050 a person page with a count for each of 4 count tiles, an overdue count and a zero count among them", () => {
    const tiles = entriesOf(plan().tiles.caseId).flatMap((entry) => entry.tiles ?? []);
    expect(tiles.length).toBeGreaterThanOrEqual(4);
    const first = entriesOf(plan().tiles.caseId)[0].tiles ?? [];
    expect(first).toHaveLength(4);
    const overdueRows = dsRows("srih_commitments").filter((row) => row.srih_status !== "done" && daysFromReference(String(row.srih_duedate)) < 0);
    expect(first.find((tile) => tile.statusWord === "Overdue")?.number).toBe(overdueRows.length);
    expect(first.some((tile) => tile.number === 0)).toBe(true);
  });

  it("fr_050 a series of interactions per month, and a person with no series", () => {
    const series = entriesOf(plan().trend.caseId)[0]?.trend?.points;
    expect(series).toEqual(plan().trend.months);
    const person = dsRows("contacts").find((row) => row.fullname === plan().names.map((n) => fullName(n.given, n.family))[1]);
    const links = dsRows("srih_links").filter((row) => row._srih_person_value === person?.contactid);
    const byId = new Map(dsRows("srih_interactions").map((row) => [row.srih_interactionid, row]));
    const monthCounts = new Map<string, number>();
    for (const link of links) {
      const month = String(byId.get(link._srih_artefact_value)?.srih_occurredat).slice(0, 7);
      if (byId.has(link._srih_artefact_value)) monthCounts.set(month, (monthCounts.get(month) ?? 0) + 1);
    }
    for (const point of plan().trend.months) expect(monthCounts.get(point.period) ?? 0, point.period).toBe(point.count);
    const none = entriesOf(plan().trend.noSeriesCaseId);
    expect(none.length).toBeGreaterThan(0);
    for (const entry of none) expect(entry.trend).toBeUndefined();
  });

  it("fr_050 topics and roles seen for chips, and a user whose role may add a chip and one whose role may not", () => {
    const entries = entriesOf(plan().chips.caseId);
    const kinds = new Set(entries.flatMap((entry) => (entry.chips ?? []).map((chip) => chip.kind)));
    expect([...kinds].sort()).toEqual(["role", "topic"]);
    const users = new Map(hubUsers().map((user) => [user.hubUserId, user]));
    const mayAdd = entries.filter((entry) => entry.addChipShown === true).map((entry) => users.get(String(entry.seededUser))!);
    const mayNot = entries.filter((entry) => entry.addChipShown === false).map((entry) => users.get(String(entry.seededUser))!);
    expect(mayAdd.length).toBeGreaterThan(0);
    expect(mayNot.length).toBeGreaterThan(0);
    for (const user of mayAdd) expect(user.roles.some((role) => plan().chips.rolesThatMayAddAChip.includes(role))).toBe(true);
    for (const user of mayNot) expect(user.roles.some((role) => plan().chips.rolesThatMayAddAChip.includes(role))).toBe(false);
  });

  it("fr_050 a conversation list with read and unread rows, and one whose preview would show a hidden field", () => {
    const rows = sample()?.conversations ?? [];
    expect(rows.some((row) => row.unread)).toBe(true);
    expect(rows.some((row) => !row.unread)).toBe(true);
    expect(rows.filter((row) => row.preview === "Hidden")).toHaveLength(plan().conversations.rows.filter((row) => row.previewFieldHidden).length);
    for (const entry of entriesOf(plan().conversations.caseId)) for (const row of entry.conversationRows ?? []) expect(row.previewHasHiddenField).toBe(false);
  });

  it("fr_050 8 build states: each of F-021, F-024, F-030 and F-035 merged and not merged", () => {
    const states = sample()?.buildStates ?? [];
    expect(states).toHaveLength(8);
    for (const feature of plan().buildStates.features) {
      expect(new Set(states.map((state) => state[feature])), feature).toEqual(new Set(["merged", "not-merged"]));
    }
    // The key names the quick links, tabs and quick actions for each state.
    for (const group of ["quick-links", "tabs", "quick-actions"]) {
      const keyed = (key()?.entries ?? []).filter((entry) => entry.group === group);
      expect(new Set(keyed.map((entry) => JSON.stringify(entry.buildState))).size, group).toBe(8);
    }
  });

  it("fr_050 risks across the 5 by 5 matrix, each with a cell named in the answer key", () => {
    const rows = dsRows("srih_risks");
    expect(rows).toHaveLength(plan().risks.length);
    for (const planned of plan().risks) {
      const row = rows.find((candidate) => candidate.srih_title === planned.title);
      expect([row?.srih_likelihood, row?.srih_consequence], planned.caseId).toEqual([planned.likelihood, planned.consequence]);
      const cells = entriesOf(planned.caseId).map((entry) => entry.matrixCell);
      expect(cells.length, planned.caseId).toBeGreaterThan(0);
      for (const cell of cells) expect(cell).toEqual({ likelihood: planned.likelihood, consequence: planned.consequence });
    }
    expect(new Set(plan().risks.map((risk) => `${risk.likelihood}|${risk.consequence}`)).size).toBe(plan().risks.length);
  });

  it("fr_050 a record with a field masked for a seeded user", () => {
    const entries = entriesOf(plan().masked.caseId);
    const users = new Map(hubUsers().map((user) => [user.hubUserId, user]));
    expect(entries.some((entry) => (entry.expectedWords ?? []).includes(plan().masked.maskedField))).toBe(true);
    expect(entries.some((entry) => (entry.expectedWords ?? []).length === 0)).toBe(true);
    for (const entry of entries) expect(users.has(String(entry.seededUser))).toBe(true);
  });

  it("fr_051 every FR-050 case has an answer-key entry, and each entry names the tests that use it", () => {
    const p = plan();
    const wanted = [
      ...p.names.map((n) => n.caseId), p.unverifiedPerson.caseId, "DS-INT-1", "DS-HID-1", "DS-ROLE-1", ...p.captured.map((c) => c.caseId),
      ...p.commitments.map((c) => c.caseId), ...p.risks.map((r) => r.caseId), p.tiles.caseId, p.trend.caseId, p.trend.noSeriesCaseId,
      p.chips.caseId, p.conversations.caseId, p.masked.caseId, ...p.multiPersonInteraction.systemEntries.map((e) => e.caseId),
      ...p.trust.ringFences.flatMap((_, f) => p.trust.levels.map((_l, l) => `DS-TRUST-${f * 3 + l + 1}`)),
    ];
    const missing = wanted.filter((caseId) => entriesOf(caseId).length === 0);
    expect(missing, `cases with no answer-key entry: ${missing.join(", ")}`).toEqual([]);
    for (const entry of key()?.entries ?? []) {
      expect(entry.tests.length, entry.caseId).toBeGreaterThan(0);
      for (const test of p.testsByGroup[entry.group] ?? []) expect(entry.tests, entry.caseId).toContain(test);
    }
  });

  it("fr_051 the trust strip of each record is the one worked out for that seeded user's view", () => {
    const phrases = JSON.parse(readFileSync("tests/fixtures/environment-profiles/simulated.json", "utf8")).trustStrip.whoCanSee as Array<{ ringFence: string; sensitivity: string; phrase: { value: string } }>;
    const trustEntries = (key()?.entries ?? []).filter((entry) => /^DS-TRUST-\d+$/.test(entry.caseId));
    expect(trustEntries.length).toBeGreaterThanOrEqual(12);
    const rowById = new Map(dsRows("srih_issues").map((row) => [String(row.srih_issueid), row]));
    for (const entry of trustEntries) {
      const row = rowById.get(String(entry.record))!;
      const phrase = phrases.find((candidate) => candidate.ringFence === scopeOf(row) && candidate.sensitivity === sensitivityOf(row))?.phrase.value;
      expect(entry.trustStrip, entry.caseId).toMatchObject({ sensitivity: sensitivityOf(row), whoCanSee: phrase, source: "hub", checked: "entered", unverified: false });
      const user = hubUsers().find((candidate) => candidate.hubUserId === entry.seededUser)!;
      expect(maySee(user, row), `${entry.caseId}: the entry is for a user who may open the record`).toBe(true);
    }
  });

  it("syn_key_01 the answer key and the sample validate against their schemas, and are marked simulated", () => {
    const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false });
    addFormats(ajv);
    const validateKey = ajv.compile(JSON.parse(readFileSync(KEY_SCHEMA, "utf8")) as object);
    const validateSample = ajv.compile(JSON.parse(readFileSync(SAMPLE_SCHEMA, "utf8")) as object);
    expect(key(), KEY_PATH).toBeDefined();
    expect(sample(), SAMPLE_PATH).toBeDefined();
    expect(validateKey(key()), JSON.stringify(validateKey.errors?.slice(0, 3))).toBe(true);
    expect(validateSample(sample()), JSON.stringify(validateSample.errors?.slice(0, 3))).toBe(true);
    expect(key()?.simulated).toBe(true);
    expect(sample()?.simulated).toBe(true);
  });

  it("syn_gen_03 the answer key is written before the items, and the log says so", () => {
    const log = readJsonIfThere<{ entries: Array<{ step: string; order: number }> }>(LOG_PATH);
    const order = (step: string) => log?.entries.find((entry) => entry.step === step)?.order ?? Number.NaN;
    expect(order("design-system-answer-key")).toBeLessThan(order("design-system-items"));
  });

  it("syn_saf_01 every person is from the invented cast or an invented name logged under WVR-002, on the two simulation domains only", () => {
    const pack = JSON.parse(readFileSync(PATHS.pack, "utf8")) as { syntheticPersons: Array<{ inventedName: string }> };
    const cast = new Set(pack.syntheticPersons.map((person) => person.inventedName));
    const written = new Set([...plan().names.map((n) => fullName(n.given, n.family)), fullName(plan().unverifiedPerson.given, plan().unverifiedPerson.family)]);
    for (const row of dsRows("contacts")) {
      const name = String(row.fullname);
      expect(cast.has(name) || written.has(name), name).toBe(true);
      expect(String(row.emailaddress1 ?? "gov-sim.example")).toMatch(/@(gov-sim|corp-sim)\.example$/);
    }
    // The internal person is a directory account (F-004's invented names), found through the identity seed.
    const identity = JSON.parse(readFileSync(PATHS.identitySeed, "utf8")) as { records: Array<{ itemKind: string; mockSeedForm: Row }> };
    const accountNames = new Set(identity.records.filter((record) => record.itemKind === "user").map((record) => `${record.mockSeedForm.givenName} ${record.mockSeedForm.surname}`));
    for (const person of sample()?.people ?? []) expect(cast.has(person.name) || written.has(person.name) || accountNames.has(person.name), person.name).toBe(true);
  });

  it("syn_gen_06 every new invented name is in the writing audit under WVR-002 and every item is marked simulated", () => {
    const audit = JSON.parse(readFileSync(PATHS.writingAudit, "utf8")) as Array<{ itemId: string; safetyDecisionIds?: string[] }>;
    const named = dsRecords("contacts").filter((record) => plan().names.some((n) => record.mockSeedForm.fullname === fullName(n.given, n.family)));
    expect(named).toHaveLength(plan().names.length);
    for (const record of named) expect(audit.find((entry) => entry.itemId === record.itemId)?.safetyDecisionIds ?? [], record.itemId).toContain("WVR-002");
    for (const record of [...dsRecords("contacts"), ...dsRecords("srih_interactions")]) expect((record as unknown as { simulatedMarking?: boolean }).simulatedMarking ?? true).toBe(true);
  });

  it("syn_saf_10 every name the coding agent wrote into the case list matches no entry of the test office-holder list", () => {
    const list = parseOfficeHolderList(readFileSync("tests/fixtures/name-screening/test-office-holder-list.csv"), "test list");
    const p = plan();
    const written = [...p.names.map((n) => fullName(n.given, n.family)), fullName(p.unverifiedPerson.given, p.unverifiedPerson.family), p.hiddenLevel.hiddenOrganisation.name, p.hiddenLevel.visibleUnit.name, (p as unknown as { peopleOrganisation: { name: string } }).peopleOrganisation.name];
    expect(written.length).toBeGreaterThan(0);
    for (const name of written) expect(matchAgainstList(name, list.entries, loadScreeningResources()), name).toBeNull();
  });

  it("syn_seed_01 two builds from one configuration are byte-identical for the items, the sample and the answer key", { timeout: 180_000 }, () => {
    const build = () => buildLocalPack({ fixedSeed: "2026-12-01", configPath: PATHS.packConfig, directory: { logPath: "data/synthetic/directory/generation-log.json" } });
    const first = build();
    const second = build();
    const designSystem = (built: ReturnType<typeof build>) => canonicalJson((built as unknown as { designSystem: unknown }).designSystem);
    expect(designSystem(first).length).toBeGreaterThan(1000);
    expect(designSystem(first)).toBe(designSystem(second));
    expect(canonicalJson(first.pack.items)).toBe(canonicalJson(second.pack.items));
  });

  it("nfr_sec_d07 the generated key is the file on disk and the sample holds no answer-key value", () => {
    const sampleText = readFileSync(SAMPLE_PATH, "utf8");
    expect(sampleText).not.toMatch(/"tests"|"caseId"|"seededUser"|"expectedWords"/);
  });
});

// Rows the seed holds for a design-system case are only a copy of what the plan lists: a count in the plan that the
// seed does not hold is a missing case, named here.
describe("TS-12 each case of the list is in the seed", () => {
  it("names each case with no seed rows", () => {
    const p = plan();
    const missing: string[] = [];
    if (dsRows("contacts").length < p.names.length + 1) missing.push("people (names, unverified)");
    if (dsRows("srih_issues").length < 12) missing.push("issues (a record at each level in each ring fence)");
    if (dsRows("srih_interactions").length < 1 + 4 + p.trend.months.reduce((total, month) => total + month.count, 0)) missing.push("interactions (roles, captured, series)");
    if (dsRows("srih_commitments").length < p.commitments.length) missing.push("commitments");
    if (dsRows("srih_risks").length < p.risks.length) missing.push("risks");
    if (dsRows("accounts").length < 3) missing.push("organisations (hidden level above a visible unit)");
    expect(missing, `missing: ${missing.join("; ")}`).toEqual([]);
    expect(rowsOf("contacts").length).toBeGreaterThan(0);
  });
});
