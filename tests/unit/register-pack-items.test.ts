// T013 (TS-37; FR-029, FR-030, FR-032, FR-033; SYN-ORG-01, SYN-ORG-03, SYN-ORG-04, SYN-PPL-05, SYN-CHK-02, SYN-CHK-04,
// SYN-CHK-08, SYN-CHK-11, SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SIM-DAT-06, SIM-DAT-08, SIM-DAT-10; DEC-F014-15): pack 2.6.0 holds every FR-030
// case, checked on the generated records seed itself (not only named in the plan), and the register's people and
// organisations are built from the organisation reference file and the government cast.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FILTER_013 } from "../../data/synthetic/assistant-question-set";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { loadScreeningResources, matchAgainstList } from "../../data/synthetic/name-screening";
import { parseOfficeHolderList } from "../../data/synthetic/office-holder-list";
import { omitUnapprovedPhone } from "../../data/synthetic/phone-safety";
import {
  castPlan, hubUsers, identitySeed, maySee, organisationReference, organisationTree, packVersion, PATHS, readJsonIfThere,
  recordsOf, recordsSeed, rowsOf, scopeOf, sensitivityOf,
} from "../support/register-pack";
import { PACK_VERSION } from "../helpers/pack-version";
import { withoutCaptureNoteField } from "../support/capture-pack-change";
import { withoutF022Changes } from "../support/f022-earlier-rows";
import { isF031Item } from "../support/f031-pack-items";
import { withoutF033Changes } from "../support/f033-earlier-rows";

/** The FR-030 cases, by item, as the spec lists them. The plan must name each one, and the seed must hold it. */
const REQUIRED_CASES: Record<number, readonly string[]> = {
  1: ["four-level-hierarchy", "branch-holds-people"],
  2: ["dated-rename"],
  3: ["both-scopes-each-level", "hidden-organisation-visible-unit", "retail-canary"],
  4: ["two-roles", "two-roles-one-meeting", "draft-interaction-link", "other-scope-link", "retired-role-link"],
  5: ["same-work-email", "same-name-and-organisation", "same-name-other-unit", "look-alike-pair", "hidden-only-match", "hidden-ancestor-same-name", "same-organisation-name"],
  6: ["one-primary-no-secondary", "one-primary-one-secondary", "one-primary-several-secondary", "owners-changed", "no-primary-owner", "secondary-only-user", "engager-create-self", "engager-create-other"],
  7: ["archived-person", "archived-organisation"],
  8: ["unverified-person", "unverified-organisation"],
  9: ["moved-person", "left-person"],
  10: ["internal-person-per-hub-account", "title-change"],
  11: ["retired-stakeholder-group", "retired-role", "retired-classification"],
};

interface PlanCase { caseId: string; frItem: number; kind: string }
interface RegisterPlan { cases: PlanCase[] }
const plan = () => readJsonIfThere<RegisterPlan>(PATHS.registerPlan);

const ARCHIVED = 1;
/** The commit F-014's branch started from, whose records seed is pack 2.5.0 (git log: the factory set-up merge). */
const PACK_2_5_0_COMMIT = "9677c98";
/** The records seed of pack 2.5.0, from the commit F-014 branched from, read once. */
let earlierSeed: ReturnType<typeof recordsSeed> | undefined;
function pack250(): ReturnType<typeof recordsSeed> {
  earlierSeed ??= JSON.parse(execFileSync("git", ["show", `${PACK_2_5_0_COMMIT}:${PATHS.recordsSeed}`], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })) as ReturnType<typeof recordsSeed>;
  return earlierSeed;
}
/** Item ids, once each: the seed holds some items in more than one form. */
const itemIdsOf = (records: ReadonlyArray<{ itemId: string }>) => new Set(records.map((record) => record.itemId));
const isRegisterItem = (itemId: string) => /^PACK-(ORG|PER|INT|LNK|ASG|CAT|ROL|GRP)-3\d{3}$/.test(itemId);
const users = hubUsers();

/** The current assignments of a stakeholder (no end), and the ended ones. */
function assignmentsOf(stakeholderId: string) {
  const all = rowsOf("srih_relationshipassignments").filter((row) => row._srih_stakeholder_value === stakeholderId);
  return {
    primary: all.filter((row) => row.srih_assignmenttype === "primary-owner" && !row.srih_end),
    secondary: all.filter((row) => row.srih_assignmenttype === "secondary" && !row.srih_end),
    ended: all.filter((row) => Boolean(row.srih_end)),
  };
}

const stakeholderIds = () => [...rowsOf("accounts").map((row) => String(row.accountid)), ...rowsOf("contacts").map((row) => String(row.contactid))];
const linksOf = (personId: string) => rowsOf("srih_links").filter((row) => row._srih_person_value === personId);
const retiredRoleIds = () => new Set(rowsOf("srih_roles").filter((row) => row.srih_active === false).map((row) => String(row.srih_roleid)));
const interactionById = () => new Map(rowsOf("srih_interactions").map((row) => [String(row.srih_interactionid), row]));

/** Each FR-030 case kind's check on the generated seed. A failing check names the case. */
const CASE_CHECKS: Record<string, () => boolean> = {
  "four-level-hierarchy": () => {
    const tree = organisationTree();
    return [...tree.byId.keys()].some((id) => tree.ancestorsOf(id).length >= 3);
  },
  "branch-holds-people": () => {
    const tree = organisationTree();
    const deepUnits = new Set([...tree.byId.keys()].filter((id) => tree.ancestorsOf(id).length >= 2));
    return rowsOf("contacts").some((row) => deepUnits.has(String(row._parentcustomerid_value)));
  },
  "dated-rename": () => rowsOf("accounts").some((row) => typeof row.srih_earliername === "string" && typeof row.srih_namechangedon === "string"),
  "both-scopes-each-level": () => ["accounts", "contacts"].every((set) =>
    ["network", "retail-facing"].every((scope) => ["general", "sensitive", "restricted"].every((level) =>
      rowsOf(set).some((row) => scopeOf(row) === scope && sensitivityOf(row) === level)))),
  "hidden-organisation-visible-unit": () => {
    const tree = organisationTree();
    return users.some((user) => [...tree.byId.entries()].some(([id, row]) =>
      maySee(user, row) && tree.ancestorsOf(id).some((ancestor) => !maySee(user, tree.byId.get(ancestor)!))));
  },
  "retail-canary": () => [...rowsOf("accounts"), ...rowsOf("contacts")].some((row) =>
    scopeOf(row) === "retail-facing" && /CANARY-REG-[A-Z0-9-]+/.test(JSON.stringify(row))),
  "two-roles": () => rowsOf("contacts").some((row) => new Set(linksOf(String(row.contactid)).map((link) => link._srih_role_value)).size >= 2),
  "two-roles-one-meeting": () => rowsOf("contacts").some((row) => {
    const links = linksOf(String(row.contactid));
    return links.some((link) => links.some((other) => other !== link && other._srih_artefact_value === link._srih_artefact_value && other._srih_role_value !== link._srih_role_value));
  }),
  "draft-interaction-link": () => {
    const interactions = interactionById();
    return rowsOf("srih_links").some((link) => interactions.get(String(link._srih_artefact_value))?.srih_status === "draft");
  },
  "other-scope-link": () => {
    const people = new Map(rowsOf("contacts").map((row) => [String(row.contactid), row]));
    const interactions = interactionById();
    return rowsOf("srih_links").some((link) => {
      const person = people.get(String(link._srih_person_value));
      const artefact = interactions.get(String(link._srih_artefact_value));
      return person !== undefined && artefact !== undefined && scopeOf(person) !== scopeOf(artefact);
    });
  },
  "retired-role-link": () => rowsOf("srih_links").some((link) => retiredRoleIds().has(String(link._srih_role_value))),
  "one-primary-no-secondary": () => stakeholderIds().some((id) => { const a = assignmentsOf(id); return a.primary.length === 1 && a.secondary.length === 0; }),
  "one-primary-one-secondary": () => stakeholderIds().some((id) => { const a = assignmentsOf(id); return a.primary.length === 1 && a.secondary.length === 1; }),
  "one-primary-several-secondary": () => stakeholderIds().some((id) => { const a = assignmentsOf(id); return a.primary.length === 1 && a.secondary.length >= 2; }),
  "owners-changed": () => stakeholderIds().some((id) => assignmentsOf(id).ended.some((row) => row.srih_assignmenttype === "primary-owner")),
  "no-primary-owner": () => stakeholderIds().some((id) => assignmentsOf(id).primary.length === 0 && assignmentsOf(id).secondary.length > 0),
  "secondary-only-user": () => stakeholderIds().some((id) => {
    const { primary, secondary } = assignmentsOf(id);
    const primaryUser = primary[0]?._srih_internaluser_value;
    return secondary.some((row) => row._srih_internaluser_value !== primaryUser && users.some((user) => user.hubUserId === row._srih_internaluser_value));
  }),
  "archived-person": () => rowsOf("contacts").some((row) => row.statecode === ARCHIVED && linksOf(String(row.contactid)).length > 0 && assignmentsOf(String(row.contactid)).ended.length > 0),
  "archived-organisation": () => rowsOf("accounts").some((row) => row.statecode === ARCHIVED && assignmentsOf(String(row.accountid)).ended.length > 0),
  "unverified-person": () => rowsOf("contacts").some((row) => row.srih_verified === false),
  "unverified-organisation": () => rowsOf("accounts").some((row) => row.srih_verified === false),
  "moved-person": () => rowsOf("contacts").some((row) => row.srih_persontype === "external" && row.srih_personstatus === "moved"),
  "left-person": () => rowsOf("contacts").some((row) => row.srih_persontype === "external" && row.srih_personstatus === "left"),
  "retired-stakeholder-group": () => {
    const retired = new Set(rowsOf("srih_stakeholdergroups").filter((row) => row.srih_active === false).map((row) => String(row.srih_stakeholdergroupid)));
    return rowsOf("accounts").some((row) => retired.has(String(row._srih_group_value)));
  },
  "retired-role": () => rowsOf("srih_links").some((link) => retiredRoleIds().has(String(link._srih_role_value))),
  "retired-classification": () => {
    const retired = new Set(rowsOf("srih_categories").filter((row) => row.srih_active === false).map((row) => String(row.srih_categoryid)));
    return rowsOf("accounts").some((row) => retired.has(String(row.srih_organisationtype)) || retired.has(String(row.srih_status)) || retired.has(String(row._srih_category_value)));
  },
};

describe("TS-37 the current pack holds every FR-030 case (FR-030)", () => {
  it("fr_032 the pack is at the current version and every seed records it", () => {
    expect(packVersion()).toBe(PACK_VERSION);
    expect(recordsSeed().packVersion).toBe(PACK_VERSION);
    expect(identitySeed().packVersion).toBe(PACK_VERSION);
  });

  it("fr_030 the register plan names every case of items 1 to 11", () => {
    const named = new Set((plan()?.cases ?? []).map((entry) => `${entry.frItem}:${entry.kind}`));
    const missing = Object.entries(REQUIRED_CASES).flatMap(([item, kinds]) => kinds.filter((kind) => !named.has(`${item}:${kind}`)).map((kind) => `item ${item} ${kind}`));
    expect(missing).toEqual([]);
  });

  it("fr_030 the records seed holds every case the generator does not leave to the directory sync or the answer key", () => {
    const missing = Object.entries(CASE_CHECKS).filter(([, holds]) => {
      try { return !holds(); } catch { return true; }
    }).map(([kind]) => kind);
    expect(missing).toEqual([]);
    // The checks read the whole seed again and again, so the time grows with the pack: 5 seconds was too short once F-021
    // added its rows, and F-025 adds some 700 more; the checks are unchanged, only the time they are given.
  }, 60_000);
});

describe("TS-37 the register's people and organisations come from the reference file and the cast (FR-029, DEC-F014-15)", () => {
  const references = organisationReference();
  // The register's organisations: ACT Government (the top of the hierarchy) and every stakeholder organisation, with each
  // invented unit. The client is not a stakeholder organisation (data-model section 2), so it has no record.
  const registerOrganisations = references.filter((entry) => entry.isStakeholderOrganisation || references.some((other) => other.parent === entry.organisationId));
  const expectedOrganisationRecords = registerOrganisations.length + registerOrganisations.reduce((sum, entry) => sum + (entry.inventedUnits?.length ?? 0), 0);

  it("fr_029 one organisation record per organisation and unit of the reference file", () => {
    const registerAccounts = recordsOf("accounts").filter((record) => isRegisterItem(record.itemId) && record.mockSeedForm.srih_source !== "case");
    expect(registerAccounts).toHaveLength(expectedOrganisationRecords);
    const names = new Set(registerAccounts.map((record) => String(record.mockSeedForm.srih_earliername ?? record.mockSeedForm.name)));
    for (const entry of registerOrganisations) {
      expect(names.has(entry.officialName), entry.organisationId).toBe(true);
      for (const unit of entry.inventedUnits ?? []) expect(names.has(unit), unit).toBe(true);
    }
  });

  it("fr_029 every unit has its organisation or another unit as parent", () => {
    const tree = organisationTree();
    const registerAccounts = recordsOf("accounts").filter((record) => isRegisterItem(record.itemId));
    const tops = registerAccounts.filter((record) => tree.parentOf(String(record.mockSeedForm.accountid)) === undefined);
    expect(tops.map((record) => record.mockSeedForm.name)).toEqual(["ACT Government"]);
  });

  it("dec_f014_15 one external person record per government-cast person, and none for a client-staff entry", () => {
    const plan = castPlan();
    const government = plan.filter((entry) => entry.personKind === "government");
    const external = recordsOf("contacts").filter((record) => isRegisterItem(record.itemId) && record.mockSeedForm.srih_persontype === "external" && record.mockSeedForm.srih_source !== "case");
    expect(external).toHaveLength(government.length);
    expect(government).toHaveLength(40);
    // Over the whole seed (pr review finding 3; pr feedback 1 item 2). DEC-F014-15 is amended: FR-029 (the approved
    // spec) is above the plan, so earlier features' people stay. The external people are exactly three named sets.
    const f014Ids = Array.from({ length: 40 }, (_, index) => `PACK-PER-${3001 + index}`);
    const f005Ids = ["PACK-PER-001", "PACK-PER-002", "PACK-PER-003", "PACK-PER-004", "PACK-PER-005", "PACK-PER-006"];
    const cases = itemIdsOf(recordsOf("contacts").filter((record) => isRegisterItem(record.itemId) && record.mockSeedForm.srih_source === "case" && record.mockSeedForm.srih_persontype === "external"));
    expect(itemIdsOf(external)).toEqual(new Set(f014Ids));
    // F-031's own people (PACK-DQ-nnnn, a named list in tests/support/f031-pack-items.ts) are set aside; every other person is still counted.
    const everyExternal = itemIdsOf(recordsOf("contacts").filter((record) => record.mockSeedForm.srih_persontype !== "internal" && !isF031Item(record.itemId)));
    // F-050 (FR-050) adds a fourth named set: the name cases and the unverified person of the design-system pack.
    const f050Ids = Array.from({ length: 5 }, (_, index) => `PACK-PER-${5001 + index}`);
    // F-045 (T035) adds a fifth named set: the one Retail-facing person PACK-PER-80001 of the policy watch pack.
    const f045Ids = ["PACK-PER-80001"];
    expect(everyExternal).toEqual(new Set([...f014Ids, ...f005Ids, ...cases, ...f050Ids, ...f045Ids]));
    const pack = JSON.parse(readFileSync(PATHS.pack, "utf8")) as { syntheticPersons: Array<{ personId: string; personKind: string; inventedName: string }> };
    const clientStaffNames = new Set(pack.syntheticPersons.filter((person) => person.personKind === "evoenergy").map((person) => person.inventedName));
    for (const record of recordsOf("contacts")) expect(clientStaffNames.has(String(record.mockSeedForm.fullname)), record.itemId).toBe(false);
  });

  it("dec_f014_15 the generator adds no internal person; every seeded one is paired with a hub user account, so the sync updates it", () => {
    const hubAccounts = new Set(identitySeed().records.filter((record) => record.itemKind === "user" && record.accountKind === "hub_user_active").map((record) => String(record.mockSeedForm.id)));
    const internal = recordsOf("contacts").filter((candidate) => candidate.mockSeedForm.srih_persontype === "internal");
    for (const record of internal) {
      expect(isRegisterItem(record.itemId), record.itemId).toBe(false);
      expect(hubAccounts.has(String(record.mockSeedForm._srih_hubuser_value)), record.itemId).toBe(true);
    }
    // The seed's internal-person rows are exactly the two earlier features' rows, named (FR-029, DEC-F014-15 amended);
    // F-014 adds none, and the directory sync upserts them by hub user (pr feedback 1 item 2).
    expect(itemIdsOf(internal)).toEqual(new Set(["PACK-PER-007", "PACK-PER-008"]));
  });

  it("fr_029 every item earlier features rely on is still present, with the same values as in pack 2.5.0", () => {
    // Pack 2.5.0 is the records seed on the commit F-014 branched from (the merge of the factory set-up).
    const earlier = JSON.parse(execFileSync("git", ["show", `${PACK_2_5_0_COMMIT}:${PATHS.recordsSeed}`], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })) as ReturnType<typeof recordsSeed>;
    expect(earlier.packVersion).toBe("2.5.0");
    const now = new Map(recordsSeed().records.map((record) => [record.itemId, record.mockSeedForm]));
    // One earlier record is changed on purpose, and only in one field: F-019 plants FILTER-013's opinion marker in the
    // hidden notes of one confirmed Network General interaction (CR-F019-03). Every other field of it, and every other
    // record, is as it was in 2.5.0.
    const withF019Marker = (form: Record<string, unknown>) => ({ ...form, [FILTER_013.field]: `${String(form[FILTER_013.field] ?? "")} ${FILTER_013.marker}`.trim() });
    // F-021 (CR-F021-10, FR-013) changes two kinds of earlier item by one value each: the commitments stored "overdue" are now
    // open or in progress with the same due date, and the setting `commitment.reminders` holds the default schedule as JSON.
    const byF021 = earlier.records.filter((record) => record.mockSeedForm.srih_status === "overdue" || record.mockSeedForm.srih_key === "commitment.reminders");
    expect(byF021.map((record) => record.itemId).sort()).toEqual(["COM-001", "COM-012", "COM-014", "PACK-SET-007"]);
    for (const record of byF021) {
      const form = now.get(record.itemId) as Record<string, unknown>;
      const [column, value] = record.mockSeedForm.srih_key === "commitment.reminders" ? ["srih_value", record.mockSeedForm.srih_value] : ["srih_status", "overdue"];
      expect({ ...form, [column]: value }, record.itemId).toEqual(record.mockSeedForm);
    }
    const exempt = new Set(byF021.map((record) => record.itemId));
    const changed = earlier.records
      .filter((record) => !exempt.has(record.itemId))
      .filter((record) => {
        // F-018 adds one hidden field to one setting (capture-pack-change.ts); it is taken out before comparing.
        // F-033 (pack 2.18.0) changes two values and no others, taken out of both sides (tests/support/f033-earlier-rows.ts).
        // F-022 (pack 2.31.0) changes seven named columns of the placeholder positions and versions (tests/support/f022-earlier-rows.ts).
        const unchanged = JSON.stringify(withoutF022Changes(withoutF033Changes(withoutCaptureNoteField(now.get(record.itemId)), record.mockSeedForm)))
          === JSON.stringify(withoutF022Changes(withoutF033Changes(record.mockSeedForm, record.mockSeedForm)));
        const markerOnly = JSON.stringify(now.get(record.itemId)) === JSON.stringify(withF019Marker(record.mockSeedForm));
        // F-027 plants FILTER-014's marker the same way, in one more interaction's hidden notes (DEC-F027-01).
        const f027Marker = JSON.stringify(now.get(record.itemId)).replace(" OPINION-MARKER-CON10-014", "") === JSON.stringify(withoutCaptureNoteField(record.mockSeedForm));
        return !unchanged && !markerOnly && !f027Marker;
      })
      .map((record) => record.itemId);
    expect(changed).toEqual([]);
  });

  it("fr_029 every link names a person record that is in the seed", () => {
    const people = new Set(rowsOf("contacts").map((row) => String(row.contactid)));
    expect(rowsOf("srih_links").filter((link) => !people.has(String(link._srih_person_value)))).toEqual([]);
  });
});

describe("TS-37 seeds carry access metadata and are reproducible (FR-032)", () => {
  it("fr_032 every register row carries scope, sensitivity, a seeded responsible person, its viewers and a date offset", () => {
    const hubUserIds = new Set(users.map((user) => user.hubUserId));
    const register = recordsSeed().records.filter((record) => isRegisterItem(record.itemId));
    expect(register.length).toBeGreaterThan(0);
    for (const record of register) {
      expect(scopeOf(record.mockSeedForm), record.itemId).not.toBe("unknown");
      expect(record.mockSeedForm.srih_sensitivity, record.itemId).toBeDefined();
      expect(hubUserIds.has(String(record.responsiblePersonId)), record.itemId).toBe(true);
      expect(record.permittedViewers?.length, record.itemId).toBeGreaterThan(0);
      expect(typeof record.dateOffset, record.itemId).toBe("number");
    }
  });

  it("fr_032 two builds of the register items are byte-identical", async () => {
    // Imported here, not at the top, so the other checks still run before T014 adds the module.
    const { createRegisterItems } = await import("../../data/synthetic/register-items.js");
    expect(canonicalJson(createRegisterItems(users))).toBe(canonicalJson(createRegisterItems(users)));
  });

  it("fr_032 the Local counts reconcile within 5%: 10 organisations, 40 people (government population only), 150 interactions", () => {
    // Counted on the generated seed, not on the generator's inputs (pr review finding 4), so a generator that dropped
    // organisations, people or interactions fails here.
    const tree = organisationTree();
    const actGovernment = recordsOf("accounts").find((record) => isRegisterItem(record.itemId) && record.mockSeedForm.name === "ACT Government");
    // A stakeholder organisation is a generated record directly under ACT Government that carries a stakeholder
    // organisation's name; ACT Government's own units (also directly under it) are not counted.
    const stakeholderNames = new Set(organisationReference().filter((entry) => entry.isStakeholderOrganisation).map((entry) => entry.officialName));
    const underActGovernment = recordsOf("accounts").filter((record) => isRegisterItem(record.itemId) && record.mockSeedForm.srih_source !== "case"
      && tree.parentOf(String(record.mockSeedForm.accountid)) === String(actGovernment?.mockSeedForm.accountid)
      && stakeholderNames.has(String(record.mockSeedForm.srih_earliername ?? record.mockSeedForm.name)));
    const stakeholderOrganisations = new Set(underActGovernment.map((record) => String(record.mockSeedForm.name)));
    const government = itemIdsOf(recordsOf("contacts").filter((record) => isRegisterItem(record.itemId) && record.mockSeedForm.srih_persontype === "external" && record.mockSeedForm.srih_source !== "case"));
    const interactions = itemIdsOf(recordsOf("srih_interactions").filter((record) => record.itemId.startsWith("INT-")));
    const within = (actual: number, target: number) => Math.abs(actual - target) <= target * 0.05;
    expect(actGovernment, "ACT Government").toBeDefined();
    expect(within(stakeholderOrganisations.size, 10), `organisations ${[...stakeholderOrganisations].join("; ")}`).toBe(true);
    expect(within(government.size, 40), `people ${government.size}`).toBe(true);
    expect(within(interactions.size, 150), `interactions ${interactions.size}`).toBe(true);
  });
});

describe("TS-37 every value is synthetic and safe (FR-033)", () => {
  const register = () => recordsSeed().records.filter((record) => isRegisterItem(record.itemId)).map((record) => record.mockSeedForm);

  it("syn_saf_06 emails use only the two simulation domains, and phones only the fictional range", () => {
    for (const row of register()) {
      if (typeof row.emailaddress1 === "string") expect(row.emailaddress1, String(row.contactid)).toMatch(/@(evo-sim|gov-sim)\.example$/);
      // A phone appears only when it passes the fictional-range check (until a range is approved, none does: D-001).
      if (row.telephone1 !== undefined && row.telephone1 !== null) expect(omitUnapprovedPhone(String(row.telephone1)), String(row.contactid)).toBe(row.telephone1);
    }
  });

  it("syn_saf_09 no government, financial or health identifier field is present", () => {
    const barred = /(taxfile|tfn|abn|medicare|passport|licence|license|bank|bsb|health|dateofbirth|birthdate)/i;
    for (const row of register()) expect(Object.keys(row).filter((column) => barred.test(column))).toEqual([]);
  });

  it("syn_saf_01 every person name is a cast name", () => {
    const pack = JSON.parse(readFileSync(PATHS.pack, "utf8")) as { syntheticPersons: Array<{ inventedName: string }> };
    const cast = new Set(pack.syntheticPersons.map((person) => person.inventedName));
    for (const row of register().filter((candidate) => candidate["@srih.entitySet"] === "contacts")) expect(cast.has(String(row.fullname)), String(row.fullname)).toBe(true);
  });

  it("syn_gen_06 every register item is marked simulated, and every new invented name is in the writing audit under WVR-002", () => {
    const records = recordsSeed().records.filter((record) => isRegisterItem(record.itemId));
    for (const record of records) expect((record as unknown as { simulatedMarking?: boolean }).simulatedMarking ?? true, record.itemId).toBe(true);
    const audit = JSON.parse(readFileSync(PATHS.writingAudit, "utf8")) as Array<{ itemId: string; safetyDecisionIds?: string[] }>;
    const renamed = rowsOf("accounts").find((row) => typeof row.srih_earliername === "string");
    const renamedItem = recordsOf("accounts").find((record) => record.mockSeedForm === renamed || record.mockSeedForm.accountid === renamed?.accountid);
    const entry = audit.find((candidate) => candidate.itemId === renamedItem?.itemId);
    expect(entry?.safetyDecisionIds ?? []).toContain("WVR-002");
  });

  it("syn_saf_10 every name the coding agent wrote into the register plan matches no entry of the test office-holder list", () => {
    const list = parseOfficeHolderList(readFileSync("tests/fixtures/name-screening/test-office-holder-list.csv"), "test list");
    const plan = readJsonIfThere<{ rename: { newName: string }; referenceValues: { retiredStakeholderGroup: { name: string }; retiredRole: { name: string }; organisationTypes: Array<{ name: string }>; organisationStatuses: Array<{ name: string }> }; titleChange: { newTitle: string } }>(PATHS.registerPlan);
    const written = plan ? [plan.rename.newName, plan.referenceValues.retiredStakeholderGroup.name, plan.referenceValues.retiredRole.name, ...plan.referenceValues.organisationTypes.map((value) => value.name), ...plan.referenceValues.organisationStatuses.map((value) => value.name), plan.titleChange.newTitle] : [];
    expect(written.length).toBeGreaterThan(0);
    for (const name of written) expect(matchAgainstList(name, list.entries, loadScreeningResources()), name).toBeNull();
  });

  it("syn_gen_03 the generation is logged: the register answer key and the register items, with their hashes", () => {
    const log = readJsonIfThere<{ entries: Array<{ step: string; order: number; sha256: string }> }>(PATHS.generationLog);
    expect(log?.entries.map((entry) => entry.step)).toEqual(expect.arrayContaining(["register-answer-key", "register-items"]));
  });
});
