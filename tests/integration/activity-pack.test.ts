// F-035 T019 (TS-28; FR-029, FR-031, FR-032, NFR-003, NFR-SEC-D07, SC-009, SIM-DAT-01, SIM-DAT-03, SIM-DAT-04 to 06, SYN-CHK-02,
// SYN-CHK-08, SYN-CHK-11, SYN-CHK-15, SYN-CHK-16, SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SEED-01, SYN-SEED-04, SYN-TIM-01,
// SYN-PRN-07): the pack holds every FR-029 case, checked on the generated records seed itself, with the facts worked out
// here from the plan file and the seed's rows and not from the hub's code or the generator's layout.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { createActivityItems, isActivityRow } from "../../data/synthetic/activity-items";
import { validatePackSafety } from "../../data/synthetic/validate-safety";
import { activityId, followId, mentionRowId, notedMarkId } from "../../services/bff/src/activity/activity-ids";
import { BASE_PACK_VERSION, nextMinorVersion, PACK_VERSION } from "../helpers/pack-version";
import { F022_ROW_ID, withoutF022Changes, withoutF022InteractionEffects } from "../support/f022-earlier-rows";
import { riskKeyWithF030Risks } from "../support/f030-risk-key";
import { F045_ROW_ID } from "../support/f045-added-rows";
import { withoutF031Rows } from "../support/f031-earlier-keys";
import { hubUsers, PATHS, readJsonIfThere, recordsOf, recordsSeed, rowsOf, scopeOf, sensitivityOf, type Row } from "../support/register-pack";

/**
 * The commit whose records seed is pack 2.24.0 with none of F-035's rows: the base F-035 was last merged with (it was
 * 0f233615, pack 2.17.0, then 2659961d77, pack 2.23.0, before the later merges). Every earlier row of the seed, and every
 * earlier answer key, must still be what that commit holds.
 */
const BASE_COMMIT = "25cb7a50c";
/** F-042's own-G commitment (data-model section 8); it joins the interaction key's commitment order. */
const F042_OWN_G_COMMITMENT_ID = "5eed0005-0000-4000-8000-00000f042001";
const T = Date.UTC(2026, 11, 1);
const DAY = 24 * 60 * 60 * 1000;
const PLAN_PATH = "data/synthetic/config/activity-plan.json";
const KEY_PATH = "data/synthetic/answer-key/activity-answer-key.json";
const LOG_PATH = "data/synthetic/generated/activity-generation-log.json";

interface Plan {
  users: Record<string, string>;
  changes: Array<{ label: string; case: string; days: number; actor: string; change: string; record: string }>;
  history: unknown[];
  follows: unknown[];
  mentions: Array<{ recipients: string[]; author: string; record: string; days: number; key: string }>;
  marks: unknown[];
  volume: { records: unknown[]; perRecord: number };
  cases: Array<{ caseId: string; users: string[] }>;
}
const plan = (): Plan => JSON.parse(readFileSync(PLAN_PATH, "utf8")) as Plan;
const earlierSeed = () => JSON.parse(execFileSync("git", ["show", `${BASE_COMMIT}:${PATHS.recordsSeed}`], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })) as ReturnType<typeof recordsSeed>;

const activities = () => rowsOf("srih_activities");
const daysBeforeT = (iso: unknown) => (T - Date.parse(String(iso))) / DAY;

describe("TS-28 the activity rows of the pack hold the plan's counts (FR-029, FR-031)", () => {
  it("fr_029 the rows of each F-035 table equal the plan's, and the key's counts", () => {
    const p = plan();
    const expected = {
      activity: p.changes.length + p.volume.records.length * p.volume.perRecord,
      follow: p.follows.length + p.volume.records.length,
      mention: p.mentions.reduce((total, send) => total + send.recipients.length, 0),
      notedMark: p.marks.length,
      commitmentHistory: p.history.length,
      interaction: 1,
    };
    expect(activities()).toHaveLength(expected.activity);
    expect(rowsOf("srih_follows")).toHaveLength(expected.follow);
    expect(rowsOf("srih_mentions")).toHaveLength(expected.mention);
    expect(rowsOf("srih_notedmarks")).toHaveLength(expected.notedMark);
    expect(recordsOf("srih_commitmenthistories").filter((record) => isActivityRow(record))).toHaveLength(expected.commitmentHistory);
    expect(recordsOf("srih_interactions").filter((record) => isActivityRow(record))).toHaveLength(expected.interaction);
    expect(readJsonIfThere<{ counts: unknown }>(KEY_PATH)?.counts).toEqual(expected);
  });

  it("fr_029 every FR-029 case the plan names has rows, and every item of 1 to 9 is covered", () => {
    const p = plan();
    const cases = new Set(p.cases.map((one) => one.caseId));
    for (const caseId of ["FEED-1-30D", "FEED-1-31D", "FEED-1-1", "FEED-1-2", "FEED-1-3", "FEED-1-4", "FEED-1-5", "FEED-1-6", "FEED-2-1", "FEED-3-1", "FEED-3-2", "FEED-3-3",
      "FEED-4-1", "FEED-4-2", "FEED-4-3", "FEED-4-4", "FEED-4-5", "FEED-4-6", "FEED-5-1", "FEED-5-2", "FEED-5-3", "FEED-5-4", "FEED-5-5", "FEED-6-1", "FEED-6-2", "FEED-6-3",
      "FEED-6-4", "FEED-6-5", "FEED-6-6", "FEED-7-1", "FEED-7-2", "FEED-7-3", "FEED-7-4", "FEED-7-5", "FEED-7-6", "FEED-8-1", "FEED-8-2", "FEED-8-3", "FEED-8-4", "FEED-8-5", "FEED-9-1"]) {
      expect(cases, caseId).toContain(caseId);
    }
    // Every kind of change on each record kind (FR-003).
    const kinds = new Set(activities().map((row) => `${row.srih_recordtable}:${row.srih_change}`));
    for (const wanted of ["person:created", "person:owner-added", "person:owner-removed", "person:moved-organisation", "person:interaction-confirmed", "person:details-updated",
      "organisation:created", "organisation:owner-added", "organisation:details-updated", "organisation:archived", "issue:created", "issue:status-changed", "issue:owner-changed",
      "issue:text-updated", "issue:stakeholder-linked", "issue:archived", "commitment:archived"]) {
      expect(kinds.has(wanted), wanted).toBe(true);
    }
    const history = new Set(recordsOf("srih_commitmenthistories").filter((record) => isActivityRow(record)).map((record) => String(record.mockSeedForm.srih_field)));
    expect([...history].sort()).toEqual(["due-date", "owner", "status"]);
  });

  it("fr_029 the change 30 days before T is in the pack, and so is the one 31 days before; they fall either side of the window", () => {
    const labelled = (label: string) => plan().changes.find((one) => one.label === label)!;
    expect([labelled("A30").case, labelled("A31").case]).toEqual(["FEED-1-30D", "FEED-1-31D"]);
    const byDay = (days: number) => activities().filter((row) => Math.round(daysBeforeT(row.srih_occurredon)) === days);
    expect(byDay(30).length).toBeGreaterThanOrEqual(1);
    expect(byDay(31).length).toBeGreaterThanOrEqual(1);
    // The window opens at 00:00 Canberra 30 days before T's Canberra date: 2026-11-01 00:00 +11:00, which is 2026-10-31T13:00Z.
    const windowStart = Date.parse("2026-10-31T13:00:00Z");
    for (const row of byDay(30)) expect(Date.parse(String(row.srih_occurredon))).toBeGreaterThanOrEqual(windowStart);
    for (const row of byDay(31)) expect(Date.parse(String(row.srih_occurredon))).toBeLessThan(windowStart);
  });

  it("fr_029 the rows cover both scopes and all three levels, each taking its record's scope and level", () => {
    const rows = [...activities(), ...rowsOf("srih_follows"), ...rowsOf("srih_mentions"), ...rowsOf("srih_notedmarks")];
    expect(new Set(rows.map(scopeOf))).toEqual(new Set(["network", "retail-facing"]));
    expect(new Set(rows.map(sensitivityOf))).toEqual(new Set(["general", "sensitive", "restricted"]));
    const records = new Map([...rowsOf("contacts"), ...rowsOf("accounts"), ...rowsOf("srih_issues"), ...rowsOf("srih_commitments")]
      .map((row) => [String(row.contactid ?? row.accountid ?? row.srih_issueid ?? row.srih_commitmentid), row]));
    for (const row of rows) {
      const parent = records.get(String(row.srih_record));
      expect(parent, String(row.srih_record)).toBeDefined();
      expect([scopeOf(row), sensitivityOf(row)]).toEqual([scopeOf(parent!), sensitivityOf(parent!)]);
    }
  });

  it("fr_029 the cases that must never appear have their rows: a draft, a capture item and a soft-deleted commitment", () => {
    const draft = rowsOf("srih_interactions").find((row) => row.srih_interactionid === "5eed0003-0000-4000-8000-000000007011");
    expect(draft?.srih_status).toBe("draft");
    expect(activities().some((row) => row.srih_related === draft!.srih_interactionid)).toBe(true);
    expect(rowsOf("srih_captureitems").some((row) => row.srih_captureitemid === "5eed0015-0000-4000-8000-000000008001")).toBe(true);
    const deleted = rowsOf("srih_commitments").find((row) => row.srih_commitmentid === "5eed0005-0000-4000-8000-000000008035");
    expect(deleted?.srih_removal).toBe("soft-deleted");
    // The change on it is an activity row, not a history row: F-021's commitment page counts a commitment's history rows against its own
    // key, so F-035 adds none to a commitment of F-021's (DEC-F035-COORD-02).
    expect(activities().some((row) => row.srih_record === deleted!.srih_commitmentid)).toBe(true);
    expect(recordsOf("srih_commitmenthistories").some((record) => isActivityRow(record) && record.mockSeedForm._srih_commitment_value === deleted!.srih_commitmentid)).toBe(false);
  });

  it("fr_029 the canary is in the subject of one new retail-facing interaction, and in no other row of the seed", () => {
    const holders = recordsSeed().records.filter((record) => JSON.stringify(record).includes("CANARY-FEED-RET-7F3A"));
    expect(holders.map((record) => record.itemId)).toEqual(["PACK-INT-9801"]);
    const interaction = holders[0].mockSeedForm;
    expect(String(interaction.srih_subject)).toContain("CANARY-FEED-RET-7F3A");
    expect([scopeOf(interaction), sensitivityOf(interaction), interaction.srih_status]).toEqual(["retail-facing", "sensitive", "confirmed"]);
    // The earlier canary interaction is reused, not repeated.
    expect(rowsOf("srih_interactions").some((row) => String(row.srih_summary).includes("CANARY-INT-RET-7F3A"))).toBe(true);
  });

  it("fr_029 the 'twice' case holds one row for one colleague, record and Canberra day, and a later day gives a second row; 10 and 11 colleagues are in the plan", () => {
    const rows = rowsOf("srih_mentions");
    const day = (iso: unknown) => new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Canberra" }).format(new Date(String(iso)));
    const seen = new Set<string>();
    for (const row of rows) {
      const one = [row.srih_author, row.srih_recipient, row.srih_recordtable, row.srih_record, day(row.srih_senton)].join("|");
      expect(seen.has(one), one).toBe(false);
      seen.add(one);
    }
    const attempts = readJsonIfThere<{ entries: Array<{ caseId: string; expected: { attempts?: Array<{ outcome: string; refusal?: { field?: string }; sent?: string[]; notSent?: string[] }> } }> }>(KEY_PATH)!
      .entries.filter((entry) => entry.caseId === "FEED-6-4").flatMap((entry) => entry.expected.attempts ?? []);
    expect(attempts.map((one) => one.outcome)).toEqual(["done", "refused"]);
    expect(attempts[0].sent!.length + attempts[0].notSent!.length).toBe(10);
    expect(attempts[1].refusal?.field).toBe("colleagues");
  });

  it("fr_029 the volume user has at least 45 items under all, so three pages of 20", () => {
    const entry = readJsonIfThere<{ entries: Array<{ caseId: string; expected: { feeds?: { all: unknown[] }; pages?: number } }> }>(KEY_PATH)!.entries.find((one) => one.caseId === "FEED-9-1")!;
    expect(entry.expected.feeds!.all.length).toBeGreaterThanOrEqual(45);
    expect(entry.expected.pages).toBe(Math.ceil(entry.expected.feeds!.all.length / 20));
  });

  it("fr_031 a seeded follow, mention and mark has the id the doors would give it, so a repeat meets the row", () => {
    for (const row of rowsOf("srih_follows")) {
      expect(row.srih_followid, String(row.srih_record)).toBe(followId({ follower: String(row.srih_follower), recordTable: String(row.srih_recordtable), record: String(row.srih_record) }));
    }
    for (const row of rowsOf("srih_mentions")) {
      const canberraDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Canberra" }).format(new Date(String(row.srih_senton)));
      expect(row.srih_mentionid).toBe(mentionRowId({ author: String(row.srih_author), recipient: String(row.srih_recipient), recordTable: String(row.srih_recordtable), record: String(row.srih_record), canberraDay }));
    }
    for (const row of rowsOf("srih_notedmarks")) {
      expect(row.srih_notedmarkid).toBe(notedMarkId({ notedBy: String(row.srih_notedby), itemKind: String(row.srih_itemkind), itemId: String(row.srih_itemid) }));
    }
    for (const row of activities()) {
      expect(row.srih_activityid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    }
    // The activity id is made from the record, the change, a revision, the related record and the person.
    const first = activities()[0];
    expect(activityId({ record: String(first.srih_record), change: String(first.srih_change), revision: "pack-1", related: first.srih_related as string | undefined, person: first.srih_person as string | undefined })).toBe(first.srih_activityid);
  });
});

describe("TS-28 the pack's safety and repeatability (FR-032, NFR-003)", () => {
  it("fr_032 two builds are identical, and the seed records the pack version (2.27.0 at F-035, 2.30.0 since F-015)", () => {
    const first = createActivityItems();
    expect(first.length).toBeGreaterThan(100);
    expect(canonicalJson(createActivityItems())).toBe(canonicalJson(first));
    // F-035 took 2.27.0; F-034, merged after it, took 2.29.0, and F-015, merged after F-034, took 2.30.0 (pack-version.ts).
    // F-022, merged after F-015, took 2.31.0; F-031 then took the next minor, 2.32.0.
    // F-042, merged after F-031, took 2.33.0; F-039, merged after F-042, renumbered to 2.34.0 at merge-step; and F-030, merged
    // after F-039, renumbered to 2.35.0 at merge-step. F-030 took 2.35.0, so F-032 (2.32.0 on its branch) renumbered to 2.36.0
    // at merge-step.
    // F-045 (T035), merged after F-032, renumbered to 2.37.0 at merge-step: it adds feed items 720003, 720004, 730004 and 740004.
    // F-029 (DEC-F029-01) then took the next free minor of that base; the version is worked out, not written here.
    expect(PACK_VERSION).toBe(nextMinorVersion(BASE_PACK_VERSION));
    expect(recordsSeed().packVersion).toBe(PACK_VERSION);
    const seeded = new Map(recordsSeed().records.map((record) => [record.itemId, record]));
    for (const item of first) expect(canonicalJson(seeded.get(item.itemId)?.mockSeedForm), item.itemId).toBe(canonicalJson(item.mockSeedForm));
    expect(JSON.parse(readFileSync(PATHS.packConfig, "utf8")).packVersion).toBe(PACK_VERSION);
  });

  it("syn_seed_01 the pack version (2.27.0 at F-035, 2.30.0 since F-015) is recorded in every seed the generator writes", () => {
    for (const name of ["sys-001", "sys-002", "sys-004", "sys-006", "sys-009", "sys-010"]) {
      expect(JSON.parse(readFileSync(`data/synthetic/seeds/${name}.json`, "utf8")).packVersion, name).toBe(PACK_VERSION);
    }
  });

  it("fr_032 every earlier row of the records seed is unchanged", () => {
    const now = new Map(recordsSeed().records.map((record) => [record.itemId, record]));
    // F-022 (pack 2.31.0, T086): seven named columns of the placeholder positions and versions are left out of both sides
    // (tests/support/f022-earlier-rows.ts); every other column of every earlier row is still compared.
    const comparable = (row: SeedRow | undefined): unknown => (row === undefined ? undefined : {
      ...row,
      mockSeedForm: withoutF022Changes(row.mockSeedForm),
      ...(row.realInterfaceForm === undefined ? {} : { realInterfaceForm: withoutF022Changes(row.realInterfaceForm) }),
    });
    type SeedRow = ReturnType<typeof recordsSeed>["records"][number];
    for (const record of earlierSeed().records) expect(comparable(now.get(record.itemId)), record.itemId).toEqual(comparable(record));
  });

  it("fr_032 the earlier features' answer keys are unchanged but for the pack version and the hashes of the seed files", () => {
    // Drops the fields a version bump or a new seed row must change; everything else has to be equal.
    // F-030's rows have numbers from 30001 (the last group of their ids, in any record kind's guid). The register and interaction keys list
    // every visible organisation, commitment and so on, so those ids are dropped from the lists too.
    const isBriefingId = (inner: unknown) => typeof inner === "string" && /^[0-9a-f]{8}-0000-4000-8000-0000000[3]\d{4}$/.test(inner);
    // F-022 (pack 2.31.0, T086) adds its own issues (rows 60001 and up), which the register key lists where they link to a
    // person or organisation. They are dropped from both sides, so every earlier entry still has to be equal.
    // F-045 (pack 2.37.0, T035) does the same with its issues 80001 to 80004 (F045_ROW_ID): the register key lists two of them on person 3003.
    const isF022Row = (inner: unknown): boolean => {
      const id = String(typeof inner === "object" && inner !== null ? (inner as { id?: unknown }).id : inner);
      return F022_ROW_ID.test(id) || F045_ROW_ID.test(id);
    };
    const plain = (value: unknown): unknown => withoutF022InteractionEffects(JSON.parse(JSON.stringify(value, (name, inner) => {
      if (["packVersion", "recordsSeedSha256", "identitySeedSha256"].includes(name)) return undefined;
      // F-042 (T008) adds one hub-only commitment, PACK-REF-90001, which the interaction key lists in `commitmentOrder`.
      // It is dropped from both sides, like F-030's briefing ids, so every earlier entry still has to be equal.
      return Array.isArray(inner) ? inner.filter((item) => !isF022Row(item) && !isBriefingId(item) && item !== F042_OWN_G_COMMITMENT_ID) : inner;
    })));
    // F-030 (DEC-F031-PACK-01): the relationship key is not in this list any more. It ranks and maps every stakeholder the hub holds, so it gains F-030's
    // people (map points, needs-attention items, list ids). tests/contract/earlier-keys-only-gain-briefing-ids.test.ts compares it with its base copy and
    // allows only those additions and the counts that follow.
    for (const name of ["register-answer-key", "interaction-answer-key", "risk-answer-key", "capture-answer-key", "design-system-answer-key", "commitment-answer-key"]) {
      const path = `data/synthetic/answer-key/${name}.json`;
      const before = JSON.parse(execFileSync("git", ["show", `${BASE_COMMIT}:${path}`], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })) as unknown;
      const now = readJsonIfThere(path);
      // F-030's risks (rows 30001 and up) change the risk key's `total` and matrix `counts`. Those numbers are compared too: each is the earlier
      // number plus the F-030 risks the key itself lists in that view (pr feedback 6, ruling 3; DEC-F031-PACK-01 names this count field).
      const expected = name === "risk-answer-key" ? riskKeyWithF030Risks(before, now) : before;
      // DEC-F031-PACK-01 (ruling B): F-031's new records may appear in an earlier key; every other entry still has to be equal.
      expect(withoutF031Rows(plain(now)), name).toEqual(withoutF031Rows(plain(expected)));
    }
  });

  it("fr_032 every new item is marked simulated, safe, from the cast and on the simulation domains, and carries no address", () => {
    const items = createActivityItems();
    const pack = JSON.parse(readFileSync(PATHS.pack, "utf8")) as { syntheticPersons: never[] };
    expect(validatePackSafety({ items, syntheticPersons: pack.syntheticPersons, texts: [JSON.stringify(items)] }).reasons).toEqual([]);
    expect(items.every((item) => item.simulatedMarking === true)).toBe(true);
    expect(JSON.stringify(items)).not.toMatch(/[\w.]+@[\w-]+\.\w+/);
    // Every person the rows name is a seeded hub user of the cast.
    const known = new Set(hubUsers().map((user) => user.hubUserId));
    const named = (row: Row) => ["srih_actor", "srih_person", "srih_follower", "srih_author", "srih_recipient", "srih_notedby", "srih_itemauthor", "_srih_actedby_value"]
      .flatMap((column) => (row[column] === undefined || row[column] === null ? [] : [String(row[column])]));
    for (const item of items) for (const id of named(item.mockSeedForm)) expect(known.has(id), `${item.itemId} ${id}`).toBe(true);
  });

  it("fr_032 each item is in the writing audit under WVR-002, and so is the plan file", () => {
    const audit = JSON.parse(readFileSync(PATHS.writingAudit, "utf8")) as Array<{ itemId: string; safetyDecisionIds: string[] }>;
    const audited = new Map(audit.map((record) => [record.itemId, record]));
    for (const item of createActivityItems()) expect(audited.get(item.itemId)?.safetyDecisionIds, item.itemId).toContain("WVR-002");
    expect(audited.has(PLAN_PATH)).toBe(true);
  });

  it("fr_032 the generation log records the answer key before the items, each generation logged", () => {
    const log = readJsonIfThere<{ packVersion: string; entries: Array<{ step: string; order: number }> }>(LOG_PATH);
    expect(log?.packVersion).toBe(PACK_VERSION);
    expect(log?.entries.map((entry) => [entry.step, entry.order])).toEqual([["activity-answer-key", 1], ["activity-items", 2]]);
  });

  it("fr_032 the leaver and the mover of the plan are the users F-009's change records name (CHG-SIM-007 and CHG-SIM-004)", () => {
    const changes = (JSON.parse(readFileSync("data/synthetic/answer-key/access-change-answer-key.json", "utf8")) as { entries: Array<{ itemId: string; directoryObjectId: string }> }).entries;
    const idOf = (itemId: string) => changes.find((entry) => entry.itemId === itemId)?.directoryObjectId;
    expect(plan().users.leaver).toBe(idOf("CHG-SIM-007"));
    expect(plan().users.ownerA).toBe(idOf("CHG-SIM-004"));
  });

  it("syn_chk_15 npm run validate and npm run reconcile pass, the Local counts within 5%", () => {
    for (const script of ["validate", "reconcile"]) {
      expect(() => execFileSync("npm", ["run", script], { encoding: "utf8", stdio: "pipe", maxBuffer: 64 * 1024 * 1024 }), script).not.toThrow();
    }
  }, 300_000);
});
