// F-015 T009 (TS-22; FR-018, FR-019, FR-020, FR-021; SYN-KEY-01, SYN-KEY-06, SYN-PRN-07, SYN-CHK-08, SYN-CHK-15, SYN-CHK-16,
// SYN-SAF-01, SYN-SAF-10, SYN-SEED-01, SYN-SEED-04, SYN-TIM-01, SIM-DAT-10): the pack with F-015's seed step holds every FR-018
// case, read through the answer key (`tests/helpers/role-lens-key.ts`, which fails on 0 entries run), and the counts are
// measured on the generated files. No count is typed here that the key or the spec does not give.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { layoutRoleLens, loadRoleLensInputs, createRoleLensItems, type RoleLensPlan, type SeedRow } from "../../data/synthetic/role-lens-items";
import { loadVolumeParameters, makeVolumePeople, makeVolumeRecords, volumePersonKey, volumeRecordKey } from "../../data/synthetic/role-lens-volume";
import { PACK_VERSION } from "../helpers/pack-version";
import { isF031Item } from "../support/f031-pack-items";
import { isF039Item } from "../support/f039-pack-items";
import { countEntryRun, entriesFor, expectEntriesRun, resetEntryCount, roleLensKey } from "../helpers/role-lens-key";
import { hubUsers, recordsSeed, rowsOf } from "../support/register-pack";

const PLAN_PATH = "data/synthetic/config/role-lens-plan.json";
const PACK_PATH = "data/synthetic/generated/pack.json";
const LOG_PATH = "data/synthetic/generated/role-lens-generation-log.json";
const KEY_PATH = "data/synthetic/answer-key/role-lens-answer-key.json";
const plan = JSON.parse(readFileSync(PLAN_PATH, "utf8")) as RoleLensPlan;
const sha256 = (text: string) => createHash("sha256").update(text, "utf8").digest("hex");

interface PackRow { itemId: string; kind: string; simulatedMarking?: boolean; hubRecord?: unknown; mockSeedForm: Record<string, unknown> }
/** The step's items are the last ones in the pack, starting at its placeholder role (the first item `role-lens-items.ts` makes). Read once: the pack is large. */
let cachedStep: PackRow[] | undefined;
const stepItems = (): PackRow[] => {
  if (cachedStep === undefined) {
    const items = (JSON.parse(readFileSync(PACK_PATH, "utf8")) as { items: PackRow[] }).items;
    const first = items.findIndex((item) => item.itemId === `PACK-ROL-${plan.firstNumber}`);
    expect(first, "the step's placeholder role is in the pack").toBeGreaterThanOrEqual(0);
    cachedStep = items.slice(first).filter((item) => !isF031Item(item.itemId) && !isF039Item(item.itemId)); // F-031 and F-039 append their named items after the step
  }
  return cachedStep;
};
const stepIds = (): Set<string> => new Set(stepItems().map((item) => item.itemId));
const entitySet = (row: Record<string, unknown>) => String(row["@srih.entitySet"] ?? "");

/** Every case key FR-018 names, taken from the plan and the extra cases T010 adds, so the key is checked against a list written here. */
const ITEM_CASES: Record<number, readonly string[]> = {
  1: ["RL-ROLES-ON-TYPES"],
  2: ["RL-TWO-ROLES-MEETING", "RL-THREE-ROLES", "RL-MULTI-ROLE-PEOPLE"],
  3: ["RL-CLIENT-ROLES"],
  4: ["RL-RETIRED-ROLE"],
  5: ["RL-SCOPE-SPREAD", "RL-HIDDEN-ONLY-LINK"],
  6: ["RL-DRAFT-SUGGEST-READY", "RL-DRAFT-HIDDEN-ROLELESS", "RL-DRAFT-ROLELESS-VISIBLE", "RL-DRAFT-ALL-ROLES-SET", "RL-DRAFT-NO-EXTERNAL-INTERNAL-ONLY", "RL-DRAFT-OTHER-USER"],
  7: ["RL-CAPTURE-TWO-ROLES", "RL-CAPTURE-ACTIONS", "RL-CAPTURE-NOT-ALLOWED", "RL-CAPTURE-LINKED-HIDDEN", "RL-CAPTURE-OUTCOME-HIDDEN"],
  8: ["RL-ROLES-SEEN-DIFF"],
  9: ["RL-NO-LINK"],
  10: ["RL-MIXED-TYPE"],
};
const EXTRA_CASES = ["RL-ROLE-ADMIN", "RL-ROLE-CHANGE", "RL-SETTINGS-TOGGLE", "RL-SUGGEST-CAP", "RL-VOLUME-RECORDS", "RL-VOLUME-PEOPLE"];
const ALL_CASES = [...Object.values(ITEM_CASES).flat(), ...EXTRA_CASES];

describe("TS-22 the answer key holds every case of FR-018 (FR-019)", () => {
  it("fr_019 the key is valid-shaped and carries the pack version and the step it precedes", () => {
    const key = roleLensKey();
    expect(key.packVersion).toBe(PACK_VERSION);
    expect(key.writtenBefore).toBe("role-lens-items");
    expect(key.entries.length).toBeGreaterThan(0);
  });

  it("fr_018 each of items 1 to 10 has at least one key entry, and every case key of the plan is in the key", () => {
    resetEntryCount();
    for (const [item, caseKeys] of Object.entries(ITEM_CASES)) {
      const entries = entriesFor(caseKeys);
      expect(entries.length, `FR-018 item ${item}`).toBeGreaterThan(0);
      for (const entry of entries) { expect(entry.fr018Item).toBe(Number(item)); countEntryRun(); }
    }
    expectEntriesRun(Object.values(ITEM_CASES).flat());
    const planned = [...plan.interactions.map((one) => one.key), ...plan.reusedDrafts.map((one) => one.caseKey), ...plan.addedLinks.map((one) => one.caseKey)];
    for (const caseKey of planned) expect(ALL_CASES, `plan case ${caseKey} is checked here`).toContain(caseKey);
    expect(entriesFor(EXTRA_CASES).length).toBeGreaterThan(0);
  });

  it("fr_019 every entry carries SYS-006 as its backend and names its seeded user", () => {
    resetEntryCount();
    for (const entry of entriesFor(ALL_CASES)) {
      countEntryRun();
      expect(entry.backends.map((backend) => backend.system)).toEqual(["SYS-006"]);
      expect(entry.user.length).toBeGreaterThan(0);
    }
    expectEntriesRun(ALL_CASES);
  });

  it("syn_key_01 the generation log writes the key (order 1) before the items (order 2), and the key's hash is the file's", () => {
    const log = JSON.parse(readFileSync(LOG_PATH, "utf8")) as { packVersion: string; entries: Array<{ step: string; order: number; sha256: string }> };
    expect(log.packVersion).toBe(PACK_VERSION);
    expect(log.entries.map((entry) => [entry.step, entry.order])).toEqual([["role-lens-answer-key", 1], ["role-lens-items", 2]]);
    expect(log.entries[0].sha256).toBe(sha256(readFileSync(KEY_PATH, "utf8")));
  });
});

describe("TS-22 the step's interactions and links (FR-018 items 1, 2, 6, 7)", () => {
  const interactionKeys = () => plan.interactions.map((one) => one.key);

  it("fr_018 the interactions made equal the keys that name one, Draft and Confirmed taken from the key (data-model section 5: 7)", () => {
    const made = stepItems().filter((item) => entitySet(item.mockSeedForm) === "srih_interactions");
    const keyed = interactionKeys();
    expect(made.length).toBe(keyed.length);
    // A key that names a draft holds a confirm attempt by its owner; the confirmed one holds none.
    const draftKeys = keyed.filter((caseKey) => entriesFor([caseKey]).some((entry) => entry.attempts?.some((attempt) => attempt.name === "confirm by the owner")));
    expect(made.filter((item) => item.mockSeedForm.srih_status === "draft").length).toBe(draftKeys.length);
    expect(made.filter((item) => item.mockSeedForm.srih_status === "confirmed").length).toBe(keyed.length - draftKeys.length);
  });

  it("fr_018 the stakeholder-role links on the records the step creates split as FR-018 item 1 says, within the stated bands", () => {
    // The spec's split and its relative 5% bands, written here from FR-018 item 1 and not read from the generator.
    const bands: Record<string, [number, number]> = { "Policy setter": [33.25, 36.75], "Customer / developer": [28.5, 31.5], Owner: [14.25, 15.75], Regulator: [19, 21] };
    const roleNames = new Map(rowsOf("srih_roles").map((row) => [String(row.srih_roleid), String(row.srih_name)]));
    const created = new Set(stepItems().filter((item) => entitySet(item.mockSeedForm) === "srih_interactions").map((item) => String(item.mockSeedForm.srih_interactionid)));
    const links = rowsOf("srih_links").filter((row) => created.has(String(row._srih_artefact_value)));
    const stakeholder = links.map((row) => roleNames.get(String(row._srih_role_value))).filter((name): name is string => name !== undefined && name in bands);
    expect(stakeholder.length).toBeGreaterThan(0);
    for (const [role, [low, high]] of Object.entries(bands)) {
      const share = (stakeholder.filter((name) => name === role).length / stakeholder.length) * 100;
      expect(share, `${role} share`).toBeGreaterThanOrEqual(low);
      expect(share, `${role} share`).toBeLessThanOrEqual(high);
    }
    expect(stakeholder.length, "FR-018 item 1: 20 stakeholder-role links on the step's records").toBe(20);
  });

  it("fr_018 a person with two roles on one meeting, a meeting with three, and at least 4 people with two or more roles, each found through its key case", () => {
    const roleNames = new Map(rowsOf("srih_roles").map((row) => [String(row.srih_roleid), String(row.srih_name)]));
    const links = rowsOf("srih_links");
    const rolesOn = (recordItemId: string, personId: string) => new Set(links.filter((row) => row._srih_artefact_value === recordItemId && row._srih_person_value === personId).map((row) => roleNames.get(String(row._srih_role_value))));
    const meetingsOf = (caseKey: string) => {
      const entry = entriesFor([caseKey])[0];
      const ids = new Set(entry.surfaces!.flatMap((surface) => surface.listed));
      return recordsSeed().records.filter((record) => ids.has(record.itemId)).map((record) => record.mockSeedForm);
    };
    const three = meetingsOf("RL-THREE-ROLES").filter((meeting) => links.some((link) => link._srih_artefact_value === meeting.srih_interactionid
      && rolesOn(String(meeting.srih_interactionid), String(link._srih_person_value)).size === 3));
    expect(three.length).toBeGreaterThanOrEqual(1);
    const two = meetingsOf("RL-TWO-ROLES-MEETING").filter((meeting) => links.some((link) => link._srih_artefact_value === meeting.srih_interactionid
      && rolesOn(String(meeting.srih_interactionid), String(link._srih_person_value)).size >= 2));
    expect(two.length).toBeGreaterThanOrEqual(6);
    expect(entriesFor(["RL-MULTI-ROLE-PEOPLE"])[0].surfaces!.length, "people holding two or more roles").toBeGreaterThanOrEqual(4);
  });

  it("fr_018 the client roles, the retired-role link, both scopes with a canary, and the hidden-only link are each found through their key case", () => {
    const rolesOffered = entriesFor(["RL-CLIENT-ROLES"])[0].rolesOffered!;
    expect(rolesOffered.internalRoles.length, "at least two client roles").toBeGreaterThanOrEqual(2);
    expect(rolesOffered.internalRoles.some((name) => name.includes("(placeholder)")), "a labelled placeholder").toBe(true);
    expect(entriesFor(["RL-RETIRED-ROLE"])[0].rolesOffered!.externalRoles).toContain(plan.retiredRoleName);
    const spread = entriesFor(["RL-SCOPE-SPREAD"]);
    expect(new Set(spread.map((entry) => entry.user)), "both scopes tested").toEqual(new Set(["network-cleared", "retail-cleared"]));
    expect(JSON.stringify(rowsOf("srih_interactions")), "the Retail-facing canary").toContain("CANARY");
    const hidden = entriesFor(["RL-HIDDEN-ONLY-LINK"]).find((entry) => entry.user === "network-cleared")!;
    const regulator = hidden.surfaces!.find((surface) => surface.surface === "LS-08" && surface.choice.externalRole === "Regulator" && surface.choice.internalRole === undefined)!;
    expect(regulator.mustNotAppear.length, "the record whose only Regulator link is hidden is held back").toBeGreaterThanOrEqual(1);
    expect(regulator.listed.filter((itemId) => regulator.mustNotAppear.includes(itemId))).toEqual([]);
  });

  it("fr_018 every one of the six types has a record, and RL-NO-LINK names a record with no person link", () => {
    for (const set of ["srih_interactions", "srih_commitments", "srih_issues", "srih_risks", "srih_documents", "srih_positions"]) expect(rowsOf(set).length, set).toBeGreaterThan(0);
    const noLink = plan.addedLinks.find((one) => one.caseKey === "RL-NO-LINK")!;
    expect(noLink.links).toEqual([]);
  });

  it("fr_018 FR-018 item 8: the lens lists a different number from Roles seen", () => {
    const entry = entriesFor(["RL-ROLES-SEEN-DIFF"]).find((one) => one.rolesSeenVersusLens)!;
    expect(entry.rolesSeenVersusLens!.lensListed).not.toBe(entry.rolesSeenVersusLens!.rolesSeenCount);
  });

  it("fr_018 every added link meets the eligibility rule: no link names a record or person of F-014's, F-016's or F-051's key, but the internal person and the step's own interactions", () => {
    const earlier = ["register", "interaction", "design-system"].flatMap((name) => readFileSync(`data/synthetic/answer-key/${name}-answer-key.json`, "utf8").match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g) ?? []);
    const keyed = new Set(earlier);
    const own = new Set(stepItems().filter((item) => entitySet(item.mockSeedForm) === "srih_interactions").map((item) => String(item.mockSeedForm.srih_interactionid)));
    const internal = new Set(rowsOf("srih_links").filter((row) => String(row.srih_linktype) === "attendee").map((row) => String(row._srih_person_value)).filter((id) => keyed.has(id)));
    const added = stepItems().filter((item) => entitySet(item.mockSeedForm) === "srih_links").map((item) => item.mockSeedForm);
    expect(added.length).toBeGreaterThan(0);
    for (const link of added) {
      if (!own.has(String(link._srih_artefact_value))) expect(keyed.has(String(link._srih_artefact_value)), `record ${link._srih_artefact_value}`).toBe(false);
      if (!internal.has(String(link._srih_person_value)) && !own.has(String(link._srih_artefact_value))) expect(keyed.has(String(link._srih_person_value)), `person ${link._srih_person_value}`).toBe(false);
    }
  });

  it("fr_018 every person a step link or suggestion names is in the seed's people, so is a cast or seeded internal person", () => {
    const people = new Set(rowsOf("contacts").map((row) => String(row.contactid)));
    for (const item of stepItems()) {
      const form = item.mockSeedForm;
      if (entitySet(form) === "srih_links") expect(people.has(String(form._srih_person_value)), item.itemId).toBe(true);
      if (entitySet(form) === "srih_aisuggestions") expect(people.has(String(form._srih_suggestedperson_value)), item.itemId).toBe(true);
    }
  });

  it("fr_018 no item of the step is a source of F-019's six-week answer, so that answer keeps its source count (DEC-F015-COORD-05)", () => {
    const questions = (JSON.parse(readFileSync("data/synthetic/seeds/sys-009.json", "utf8")) as { questionSet: Array<{ questionKind: string; sourceReferences: string[] }> }).questionSet;
    const sixWeekSources = questions.find((question) => question.questionKind === "six-week")!.sourceReferences;
    expect(sixWeekSources.filter((itemId) => stepIds().has(itemId))).toEqual([]);
  });
});

describe("TS-22 the counts, each naming the set it covers (FR-020; SYN-CHK-08, SYN-CHK-15, SYN-CHK-16)", () => {
  const within = (actual: number, target: number) => Math.abs(actual - target) <= target * 0.05;

  it("fr_020 the pack's reconcile items still hold 10 organisations, 40 people and 150 interactions within 5%, and 150 plus the step's interactions is at most 157", () => {
    const seed = recordsSeed().records.filter((record) => !record.itemId.startsWith("FAULT-"));
    const interactionsInPack = seed.filter((record) => record.mockSeedForm["@srih.entitySet"] === "srih_interactions" && /^INT-\d+$/.test(record.itemId)).length;
    expect(within(interactionsInPack, 150), `pack interactions ${interactionsInPack}`).toBe(true);
    const own = plan.interactions.length;
    expect(interactionsInPack + own, "pack interactions plus the step's").toBeLessThanOrEqual(157);
  });

  it("fr_020 the whole seed holds the step's items, records the pack version and keeps dates as offsets from T (no limit of 157 on the seed)", () => {
    const seed = recordsSeed();
    expect(seed.packVersion).toBe(PACK_VERSION);
    const inSeed = new Set(seed.records.map((record) => record.itemId));
    for (const item of stepItems()) if (item.hubRecord) expect(inSeed.has(item.itemId), item.itemId).toBe(true);
    const own = stepIds();
    for (const record of seed.records.filter((candidate) => own.has(candidate.itemId))) {
      expect(typeof record.dateOffset, `${record.itemId} date offset`).toBe("number");
      expect(record.scope, `${record.itemId} scope`).toBeTruthy();
      expect(record.sensitivity, `${record.itemId} sensitivity`).toBeTruthy();
    }
  });

  it("fr_020 two builds of the step from the same inputs are byte-identical", () => {
    const own = new Set(stepItems().map((item) => item.itemId));
    const rows: SeedRow[] = recordsSeed().records.filter((record) => !own.has(record.itemId) && !record.itemId.startsWith("FAULT-"))
      .map((record) => ({ itemId: record.itemId, scope: String(record.scope), sensitivity: record.sensitivity as SeedRow["sensitivity"], mockSeedForm: record.mockSeedForm }));
    const build = () => { const inputs = loadRoleLensInputs(hubUsers(), rows); return canonicalJson(createRoleLensItems(inputs, layoutRoleLens(inputs))); };
    expect(build()).toBe(build());
  });
});

describe("TS-22 the volume rows are made in memory exactly as the key states (FR-004, FR-018 last paragraph)", () => {
  it("fr_004 RL-VOLUME-RECORDS: 101 records of one type, one role, one person; the key lists the first 100 and says there are more", () => {
    const parameters = loadVolumeParameters();
    const made = makeVolumeRecords(hubUsers(), parameters);
    const entry = entriesFor(["RL-VOLUME-RECORDS"])[0];
    expect(entry.inMemory).toBe(true);
    expect(made.records.length).toBe(made.links.length);
    expect(made.records.length).toBe(entry.surfaces![0].listed.length + 1);
    expect(new Set(made.links.map((link) => link.mockSeedForm._srih_person_value)).size, "one person").toBe(1);
    expect(entry.surfaces![0].more).toBe(true);
    expect(entry.surfaces![0].listed[0]).toBe(volumeRecordKey(0));
  });

  it("fr_004 RL-VOLUME-PEOPLE: more than 300 people of one organisation; the key says the roll-up is incomplete", () => {
    const parameters = loadVolumeParameters();
    const made = makeVolumePeople(hubUsers(), parameters);
    const entry = entriesFor(["RL-VOLUME-PEOPLE"])[0];
    expect(entry.inMemory).toBe(true);
    expect(new Set(made.people.map((person) => person.mockSeedForm._parentcustomerid_value)).size, "one organisation").toBe(1);
    expect(made.people.length).toBeGreaterThan(300);
    expect(entry.surfaces![0].rollUpComplete).toBe(false);
    expect(entry.surfaces![0].mustNotAppear).toContain(volumePersonKey(300));
    expect(JSON.stringify(recordsSeed()), "never written to a seed").not.toContain("Volume Colleague1\"");
  });
});

describe("TS-22 every value is synthetic and safe (FR-021; SYN-SAF-01, SYN-SAF-09, SYN-SAF-10, SIM-DAT-10)", () => {
  it("syn_saf_10 every item of the step is marked as simulated data", () => {
    for (const item of stepItems()) expect(item.simulatedMarking, item.itemId).toBe(true);
  });

  it("syn_saf_09 no government, financial or health identifier field is on a step row", () => {
    const forbidden = /(tfn|abn|acn|medicare|passport|licen[cs]e|bank|account(number)?|bsb|healthcare|health_?id|nmi|mirn)/i;
    for (const item of stepItems()) for (const column of Object.keys(item.mockSeedForm)) expect(column, `${item.itemId}.${column}`).not.toMatch(forbidden);
  });

  it("syn_saf_06 the writing audit records the placeholder role and the seven interactions under WVR-002", () => {
    const audit = readFileSync("data/synthetic/answer-key/writing-audit.json", "utf8");
    for (const item of stepItems().filter((candidate) => candidate.kind === "role" || entitySet(candidate.mockSeedForm) === "srih_interactions")) expect(audit, item.itemId).toContain(`"itemId":"${item.itemId}"`);
  });
});
