// F-018 T018 (TS-42; FR-034 to FR-037, SYN-SEED-01 to 05, SYN-TIM-01, SYN-KEY-01, 02, 04, 06, SYN-SAF-01, 02, 06, 09,
// SIM-DAT-01, 03, 07, 09, NFR-SEC-D07): the pack holds every capture case of FR-035 and the answer key that says what
// each should give. Everything is checked on the generated seeds themselves, so a generator that drops a case fails
// here. The check of each case is in tests/support/capture-pack-cases.ts.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { validatePackSafety } from "../../data/synthetic/validate-safety";
import { RecordStore } from "../../mocks/record-store/store";
import { compileJsonSchema, loadJsonSchema } from "../helpers/contract-validator";
import { BASE_PACK_VERSION, nextMinorVersion, PACK_VERSION } from "../helpers/pack-version";
import { CASE_CHECKS } from "../support/capture-pack-cases";
import { withoutCaptureNoteField } from "../support/capture-pack-change";
import { withoutF022Changes } from "../support/f022-earlier-rows";
import { isF033SourceChange, withoutF033Changes } from "../support/f033-earlier-rows";
import {
  captureItems, DAY, eventsOf, fieldsOf, key, KEY_PATH, messagesOf, notes, optedIn, outlookRecords, packFile, PLAN_PATH,
  seedFile, T, userOf, type Address, type CalendarEvent, type Message, type OutlookRecord,
} from "../support/capture-pack-seeds";
import { hubUsers, identitySeed, PATHS, readJsonIfThere, recordsOf, rowsOf, scopeOf, sensitivityOf } from "../support/register-pack";

/** The commit this branch started from: pack 2.14.0, whose items earlier features rely on. */
const BASE_COMMIT = "171a6f2528dfa62d9716a87972055a7e3baa8949";
const CONTRACTS = "specs/018-capture/contracts";

describe("TS-42 the answer key (FR-036; SYN-KEY-01, 02, 04, 06)", () => {
  it("fr_036 validates against its schema and states this pack version", () => {
    const validate = compileJsonSchema("capture-answer-key.schema.json", CONTRACTS);
    expect(validate(readJsonIfThere(KEY_PATH)), JSON.stringify(validate.errors)).toBe(true);
    expect(key().packVersion).toBe(PACK_VERSION);
  });

  it("fr_035 holds each of the 36 cases of the schema exactly once, and each has a check here", () => {
    const defs = loadJsonSchema("capture-answer-key.schema.json", CONTRACTS).$defs as { caseId: { enum: string[] } };
    expect(defs.caseId.enum).toHaveLength(36);
    expect(key().cases.map((entry) => entry.caseId).sort()).toEqual([...defs.caseId.enum].sort());
    expect(Object.keys(CASE_CHECKS).sort()).toEqual(defs.caseId.enum.map((caseId) => caseId.slice(0, 7)).sort());
  });

  it("fr_036 every source a case names is in a seed or in the notes of the plan", () => {
    const known = new Set([
      ...outlookRecords("sys-002.json").map((record) => String(record.realInterfaceForm.id)),
      ...outlookRecords("sys-021.json").map((record) => String(record.realInterfaceForm.id)),
      ...captureItems().flatMap((row) => [String(row.srih_captureitemid), String(row.srih_sourcereference)]),
      ...notes().map((note) => note.noteId),
    ]);
    expect(key().cases.length).toBe(36);
    for (const entry of key().cases) {
      if (!entry.caseId.startsWith("CAP-C13-")) expect(entry.sourceRefs?.length, entry.caseId).toBeGreaterThan(0);
      expect((entry.sourceRefs ?? []).filter((reference) => !known.has(reference)), entry.caseId).toEqual([]);
    }
  });

  it("fr_036 each person the key expects to be matched is in the register, under the organisation it names", () => {
    const contacts = new Map(rowsOf("contacts").map((row) => [row.contactid, row._parentcustomerid_value]));
    const expected = key().cases.flatMap((entry) => entry.users.flatMap((user) => user.matchedPeople ?? []));
    expect(expected.length).toBeGreaterThan(0);
    for (const match of expected) expect(contacts.get(match.personId), match.personId).toBe(match.organisationId);
  });

  it("fr_035 the Evoenergy addresses of the plan are the users' own directory addresses", () => {
    const { directoryMail } = readJsonIfThere<{ directoryMail: Record<string, string> }>(PLAN_PATH)!;
    const { castToHubUser } = readJsonIfThere<{ outlook: { castToHubUser: Record<string, string> } }>(PATHS.packConfig)!.outlook;
    for (const [castId, address] of Object.entries(directoryMail)) {
      const account = identitySeed().records.find((record) => record.realInterfaceForm.id === castToHubUser[castId]);
      expect(account?.realInterfaceForm.mail, castId).toBe(address);
    }
  });

  it("syn_key_04 is generated before the items it describes", () => {
    const log = readJsonIfThere<{ entries: Array<{ step: string; order: number }> }>("data/synthetic/generated/capture-generation-log.json");
    expect(log?.entries.map((entry) => [entry.order, entry.step])).toEqual([[1, "capture-answer-key"], [2, "capture-items"]]);
  });

  it.each(["services", "mocks", "apps", "connectors", "packages"])("syn_key_04 no module under %s names the capture answer key", (folder) => {
    const sourceFiles = (directory: string): string[] => readdirSync(directory).flatMap((name) => {
      const path = join(directory, name);
      if (statSync(path).isDirectory()) return name === "node_modules" ? [] : sourceFiles(path);
      return /\.(ts|tsx)$/.test(name) ? [path] : [];
    });
    expect(existsSync(KEY_PATH)).toBe(true);
    expect(sourceFiles(folder).filter((file) => readFileSync(file, "utf8").includes("capture-answer-key"))).toEqual([]);
  });
});

describe("TS-42 every case of FR-035 is in the seeds", () => {
  it.each(Object.keys(CASE_CHECKS))("fr_035 %s", (caseId) => CASE_CHECKS[caseId]());

  it.each(["CAP-C01", "CAP-C14"])("fr_035 %s has a body sentence found in no subject, name or other pack item", (caseId) => {
    const sentence = readJsonIfThere<{ distinctSentences: Record<string, string> }>(PLAN_PATH)?.distinctSentences[caseId] ?? "";
    expect(sentence.length).toBeGreaterThan(20);
    const content = caseId === "CAP-C01" ? messagesOf(caseId)[0].message.body.content : eventsOf(caseId)[0].event.body.content;
    expect(content).toContain(sentence);
    const holders = packFile().items.filter((item) => JSON.stringify(item.mockSeedForm).includes(sentence));
    expect(holders).toHaveLength(1);
    expect(holders[0].mockSeedForm.subject).not.toContain(sentence);
  });
});

describe("TS-42 the seeded capture records (data-model sections 2 to 5)", () => {
  const accessOf = (userId: string) => {
    const user = userOf(userId);
    return [...user.scopes].sort().map((scope) => `${scope}:${user.clearance[scope]}`).join(",");
  };
  const current = (entitySet: string) => rowsOf(entitySet).filter((row) => row.statecode === 0);

  it("fr_007 each opted-in engager has one current 'on' row under their access with its read point, and nobody else has one", () => {
    const marked = hubUsers().filter((user) => optedIn(user.hubUserId)).map((user) => user.hubUserId).sort();
    const rows = current("srih_calendaroptins");
    expect(rows.map((row) => String(row._srih_user_value)).sort()).toEqual(marked);
    const historyOwner = eventsOf("CAP-C19")[0].owner;
    for (const row of rows) {
      const userId = String(row._srih_user_value);
      expect([row.srih_decision, row.srih_recordedby, row.srih_decidedunderaccess], userId).toEqual(["on", "user", accessOf(userId)]);
      expect([scopeOf(row), sensitivityOf(row)], userId).toEqual(["hub-wide", "general"]);
      // CAP-C19's user opted out and in again, so their current row is later than T - 30 days.
      if (userId !== historyOwner) expect(row.srih_decidedat, userId).toBe(new Date(T - 30 * DAY).toISOString());
      const points = current("srih_calendarreadpoints").filter((point) => point.srih_optin === row.srih_calendaroptinid);
      expect(points.map((point) => [point._srih_user_value, point.srih_failedruns]), userId).toEqual([[userId, 0]]);
    }
  });

  it("fr_027 each waiting item matching made has one rate record, not yet confirmed", () => {
    const matched = captureItems().filter((row) => row.srih_status === "new" && fieldsOf(row)?.origin === "matched");
    expect(matched.length).toBeGreaterThan(0);
    for (const item of matched) {
      const records = rowsOf("srih_capturerates").filter((row) => row.srih_captureitem === item.srih_captureitemid);
      expect(records.map((row) => [row._srih_user_value, row.srih_confirmed]), String(item.srih_captureitemid)).toEqual([[item._srih_user_value, false]]);
    }
  });

  it("fr_027 the key's capture rates are what the seeded rate records give", () => {
    expect(key().captureRates.length).toBeGreaterThanOrEqual(2);
    // "T-90d" is 90 days before T; "T" is T itself.
    const dayOf = (offset: string) => new Date(T + Number(offset.slice(1, -1) || 0) * DAY).toISOString().slice(0, 10);
    for (const expected of key().captureRates) {
      const records = rowsOf("srih_capturerates").filter((row) => row._srih_user_value === expected.userId
        && String(row.srih_countedon) >= dayOf(expected.from) && String(row.srih_countedon) <= dayOf(expected.to));
      const confirmed = records.filter((row) => row.srih_confirmed === true).length;
      expect([records.length, confirmed], expected.userId).toEqual([expected.matched, expected.confirmed]);
      expect(expected.rate).toBe(records.length === 0 ? null : Math.round((confirmed / records.length) * 100));
    }
  });

  it("syn_tim_01 the records mock moves the times inside a capture item with the rest of the seed", () => {
    const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as ConstructorParameters<typeof RecordStore>[0];
    const meeting = captureItems().find((row) => row.srih_status === "new" && row.srih_sourcetype === "calendar-event")!;
    const tenDaysAfterT = new RecordStore(seed, new Date(T + 10 * DAY));
    const stored = tenDaysAfterT.find("srih_captureitems", String(meeting.srih_captureitemid))!;
    // F-034 CR-14: capture items are a usage table, so they move by whole weeks. Ten days after T is Friday 11 December,
    // in the week that began Monday 7 December: one week after the pack week.
    const later = (value: unknown) => new Date(Date.parse(String(value)) + 7 * DAY).toISOString();
    const seeded = JSON.parse(String(meeting.srih_proposedsummaryandfields)) as { occurredAt: string; endsAt: string };
    expect(fieldsOf(stored.columns)).toMatchObject({ occurredAt: later(seeded.occurredAt), endsAt: later(seeded.endsAt) });
  });

  it("fr_017 a waiting item holds its values; a confirmed or dismissed one holds none of them", () => {
    expect(captureItems().length).toBeGreaterThan(0);
    for (const row of captureItems()) {
      const id = String(row.srih_captureitemid);
      const values = [row.srih_proposedmatches, row.srih_proposedsummaryandfields, row.srih_notetext, row.srih_sharedidentity];
      if (row.srih_status !== "new") {
        expect(values.filter((value) => value !== null && value !== undefined), id).toEqual([]);
        continue;
      }
      expect(fieldsOf(row)?.title, id).toEqual(expect.any(String));
      expect(["saved", "matched"], id).toContain(fieldsOf(row)?.origin);
      for (const value of values) expect(String(value ?? "").length, id).toBeLessThanOrEqual(4000);
    }
  });
});

/** Records that follow from a moved plant: the fault duplicate and the setting that suggests questions about the pack's records. */
const F020_DERIVED = /^(FAULT-SYS-\d+-DUPLICATE|PACK-SET-017)$/;

/** The source items whose hard-case or trap plant is on a different item than in pack 2.14.0 (F-020 T015). */
function movedPlantSources(): string[] {
  type Plants = { hardCases: Array<{ itemId: string }>; injectionTraps: Array<{ itemId: string }> };
  const earlier = JSON.parse(execFileSync("git", ["show", `${BASE_COMMIT}:data/synthetic/generated/plants.json`], { encoding: "utf8" })) as Plants;
  const now = JSON.parse(readFileSync("data/synthetic/generated/plants.json", "utf8")) as Plants;
  // Each kind on its own: a source that kept its trap but lost a hard case has a different body too.
  const moved = (before: Array<{ itemId: string }>, after: Array<{ itemId: string }>) => {
    const [was, is] = [new Set(before.map((plant) => plant.itemId)), new Set(after.map((plant) => plant.itemId))];
    return [...new Set([...was, ...is])].filter((itemId) => was.has(itemId) !== is.has(itemId));
  };
  return [...new Set([...moved(earlier.hardCases, now.hardCases), ...moved(earlier.injectionTraps, now.injectionTraps)])];
}

describe("TS-42 the pack stays safe, repeatable and unchanged for earlier features (FR-034, FR-037)", () => {
  const capturedOutlook = () => [...outlookRecords("sys-002.json"), ...outlookRecords("sys-021.json")].filter((record) => record.itemId.startsWith("CAP-"));
  const captureRecords = () => ["srih_captureitems", "srih_calendaroptins", "srih_calendarreadpoints", "srih_capturerates"].flatMap((entitySet) => recordsOf(entitySet));

  it("fr_034 every seed records the new pack version", () => {
    // F-018 took 2.15.0; F-021 merged after it and took 2.16.0; F-025 merged after F-021 and took 2.17.0; F-026 merged after F-025
    // and took 2.18.0; F-024 merged after F-026 and took 2.19.0; F-027 merged after F-024 and took 2.20.0; F-037 merged
    // after F-027 and took 2.21.0; F-040 merged after F-037 and took 2.22.0; F-020 merged after F-040 and took 2.23.0;
    // F-033 merged after F-020 and took 2.24.0; F-035 merged after F-033 and took 2.27.0; F-034 merged after F-035 and took
    // 2.29.0, so F-015, merged next, takes 2.30.0, and F-022 takes 2.31.0 (pack-version.ts).
    // F-031 then took the next minor, 2.32.0; F-042, merged after F-031, took 2.33.0; F-039, merged after F-042, renumbered to
    // 2.34.0 at merge-step; and F-030, merged after F-039, renumbered to 2.35.0 at merge-step. F-030 took 2.35.0, so F-032
    // (2.32.0 on its branch) renumbered to 2.36.0 at merge-step. F-045 (T035), merged after F-032, renumbered to 2.37.0 at
    // merge-step: it adds the policy items 720003 and 720004, the consultation 730004 and the submission 740004, so the pack
    // moves one minor version.
    // F-029 (DEC-F029-01) then took the next free minor of that base; the version is worked out, not written here.
    expect(PACK_VERSION).toBe(nextMinorVersion(BASE_PACK_VERSION));
    for (const name of readdirSync("data/synthetic/seeds").filter((file) => /^sys-\d{3}\.json$/.test(file))) {
      expect(seedFile(name).packVersion, name).toBe(PACK_VERSION);
    }
  });

  it("syn_seed_02 two builds of the capture items and of their key are identical", async () => {
    // Imported here, not at the top, so the other checks still run before T019 and T020 add the modules.
    const { createCaptureItems } = await import("../../data/synthetic/capture-items.js");
    const { createCaptureAnswerKey } = await import("../../data/synthetic/capture-answer-key.js");
    const users = readJsonIfThere<{ seededHubUsers: never[] }>("data/synthetic/generated/seeded-hub-users.json")!.seededHubUsers;
    expect(canonicalJson(createCaptureItems(users))).toBe(canonicalJson(createCaptureItems(users)));
    expect(canonicalJson(createCaptureAnswerKey(users, PACK_VERSION))).toBe(canonicalJson(key()));
  });

  it("syn_saf_01 every person on a capture message or meeting is in the cast, at a simulation domain, and marked simulated", () => {
    const cast = new Set(packFile().syntheticPersons.map((person) => person.inventedName));
    expect(capturedOutlook().length).toBeGreaterThan(0);
    for (const record of capturedOutlook()) {
      const form = record.realInterfaceForm as unknown as Partial<Message> & Partial<CalendarEvent>;
      const people = [form.from, form.organizer, ...(form.toRecipients ?? []), ...(form.ccRecipients ?? []), ...(form.attendees ?? [])]
        .filter((person): person is Address => Boolean(person));
      for (const { emailAddress } of people) {
        expect(cast.has(emailAddress.name), `${record.itemId} ${emailAddress.name}`).toBe(true);
        expect(emailAddress.address, record.itemId).toMatch(/@(evo-sim|gov-sim)\.example$/);
      }
      expect(record.simulatedMarking, record.itemId).toBe(true);
      expect(form.body!.content, record.itemId).toContain("SIMULATED DATA");
    }
  });

  it("syn_saf_09 no prohibited identifier or content is in the capture records, messages, meetings or notes", () => {
    expect(captureRecords().length).toBeGreaterThan(0);
    const result = validatePackSafety({ items: [...captureRecords(), ...capturedOutlook()], texts: notes().map((note) => note.text) });
    expect(result).toMatchObject({ reasons: [] });
    for (const note of notes()) expect(note.text, note.noteId).toContain("SIMULATED DATA");
  });

  it("fr_037 every capture record carries its scope, level, responsible person, viewers and date offset", () => {
    for (const record of captureRecords()) {
      expect(scopeOf(record.mockSeedForm), record.itemId).not.toBe("unknown");
      expect(record.mockSeedForm.srih_sensitivity, record.itemId).toBeDefined();
      expect(record.responsiblePersonId, record.itemId).toBe(record.mockSeedForm._srih_user_value);
      // The usual records-seed viewer list: who may see a capture record is the owner rule (RS-21), not this list.
      expect(record.permittedViewers, record.itemId).toEqual(["MOCK-READONLY-PERSONA", "MOCK-TEST-PERSONA"]);
      expect(typeof record.dateOffset, record.itemId).toBe("number");
    }
  });

  it("sim_dat_07 mail is at most sensitive and calendar at most general-personal", () => {
    for (const record of outlookRecords("sys-002.json")) expect(["general", "sensitive"], record.itemId).toContain(record.sensitivity);
    for (const record of outlookRecords("sys-021.json")) {
      expect(record.sensitivity, record.itemId).toBe("general");
      expect(["general", "general-personal"], record.itemId).toContain(record.dataClass);
    }
  });

  it("fr_037 the Local counts still reconcile: 40 government people and 150 pack interactions", () => {
    const government = recordsOf("contacts").filter((record) => /^PACK-PER-3\d{3}$/.test(record.itemId) && record.mockSeedForm.srih_persontype === "external");
    const interactions = recordsOf("srih_interactions").filter((record) => /^INT-\d+$/.test(record.itemId));
    expect(Math.abs(government.length - 40)).toBeLessThanOrEqual(2);
    expect(Math.abs(interactions.length - 150)).toBeLessThanOrEqual(7);
  });

  it.each(["sys-002.json", "sys-006.json", "sys-021.json"])("fr_034 every record of %s in pack 2.14.0 is still there, unchanged", (name) => {
    const text = execFileSync("git", ["show", `${BASE_COMMIT}:data/synthetic/seeds/${name}`], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    const earlier = JSON.parse(text) as { records: OutlookRecord[] };
    const now = new Map(seedFile(name).records.map((record) => [record.itemId, record]));
    // Two additions are F-018's own: the meeting's shared identity, and one hidden field on one setting.
    // F-021 (merged after F-018) changes one value in four records, checked exactly in commitment-pack.test.ts (TS-38):
    // the three commitments stored "overdue" and the `commitment.reminders` setting. Only that one value is left out.
    const withoutF021Value = (form: Record<string, unknown> | undefined, earlierForm: Record<string, unknown>) => {
      // F-033 (CR-F033-06 E, pack 2.18.0): two values are left out and nothing else (tests/support/f033-earlier-rows.ts):
      // `srih_source` of the one unverified person and organisation, and F-033's one field in the setting `access.hiddenFields`.
      form = withoutF033Changes(form, earlierForm);
      // F-022 (pack 2.31.0): seven named columns of the placeholder positions and versions (tests/support/f022-earlier-rows.ts).
      form = withoutF022Changes(form);
      if (isF033SourceChange(earlierForm)) return form;
      if (earlierForm.srih_status === "overdue") { const { srih_status: _status, ...rest } = form ?? {}; return rest; }
      if (earlierForm.srih_key === "commitment.reminders") { const { srih_value: _value, ...rest } = form ?? {}; return rest; }
      return form;
    };
    const comparable = (record: OutlookRecord | undefined, earlierForm: Record<string, unknown>) => {
      if (!record) return "missing";
      const { iCalUId: _added, ...realInterfaceForm } = record.realInterfaceForm ?? {};
      // F-027's own addition: the FILTER-014 marker, appended to one interaction's private note (DEC-F027-01).
      return canonicalJson([withoutCaptureNoteField(withoutF021Value(record.mockSeedForm, earlierForm)), withoutCaptureNoteField(withoutF021Value(realInterfaceForm, earlierForm))]).replaceAll(" OPINION-MARKER-CON10-014", "");
    };
    // F-020 (T015, data-model section 10.2) moves some hard cases and traps onto messages and meetings a seeded engager
    // can capture, so a source that held a plant in 2.14.0 and does not now (or the reverse) differs in its body only.
    // Listed exactly: the sources whose plant moved, the fault duplicate (a copy of one record) and the suggested-questions
    // setting (it names records of the pack). Nothing else may differ.
    const changed = earlier.records.filter((record) => comparable(now.get(record.itemId), record.mockSeedForm) !== comparable(record, record.mockSeedForm)).map((record) => record.itemId);
    expect(changed.filter((itemId) => !movedPlantSources().some((source) => itemId.startsWith(`${source}-U`)) && !F020_DERIVED.test(itemId))).toEqual([]);
  });
});
