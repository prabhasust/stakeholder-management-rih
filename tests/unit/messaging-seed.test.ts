// The messaging seed (FR-008, FR-009, FR-023 to FR-027; FS-NOT-01 to -04; SYN-CHK-16 to -19, SYN-SEED-05, SIM-DAT-10):
// T-SEED-01, -02, -03, -06 and -07. Expected values come from data-model section 6 and FR-025, not from the generator.
import "../support/offline-setup";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createMessageItems, type PlannedEvent } from "../../data/synthetic/messaging-events";
import type { PackItem } from "../../data/synthetic/types";
import { builtLocalPack } from "../helpers/built-local-pack";
import { compileMessagingSchema } from "../helpers/con-22-contract-fields";
import { currentSeedState, type SeedState } from "../helpers/seed-fingerprints";

interface SeedRecord {
  itemId: string;
  kind?: string;
  scope: string;
  sensitivity: string;
  responsiblePersonId: string;
  permittedViewers: string[];
  dateOffset: number;
  realInterfaceForm: Record<string, unknown>;
  mockSeedForm: Record<string, unknown>;
}

const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-020.json", "utf8")) as { records: SeedRecord[] };
const messages = seed.records.filter((record) => record.kind === "hub-event-message");
const fixtures = seed.records.filter((record) => typeof record.mockSeedForm.faultFixtureId === "string");
const packItems = builtLocalPack().pack.items;
const recordItems = packItems.filter((item) => item.kind === "hub-event-record");
const bodyOf = (record: SeedRecord) => record.mockSeedForm.body as { eventKind: string; recordId: string; eventTimeOffsetMinutes: number; scope: string; sensitivity: string };

describe("t_seed_01 the counts of FR-025", () => {
  it("holds exactly 18 messages with the specified count of each kind", () => {
    const counts: Record<string, number> = {};
    for (const message of messages) counts[bodyOf(message).eventKind] = (counts[bodyOf(message).eventKind] ?? 0) + 1;
    expect(messages).toHaveLength(18);
    expect(counts).toEqual({
      commitment_due_soon: 6, commitment_overdue: 6, position_submitted_for_approval: 2,
      position_approved: 1, position_returned: 1, risk_escalated: 2,
    });
  });

  it("holds one duplicate and one malformed fixture and nothing else", () => {
    expect(fixtures.map((fixture) => fixture.mockSeedForm.fault).sort()).toEqual(["duplicate", "malformed"]);
    expect(seed.records).toHaveLength(20);
  });

  it("is all hub-wide at General or Sensitive, dated from T-730 days to T, 9 on the queue and 9 on the topic", () => {
    for (const record of seed.records) {
      expect(record.scope).toBe("hub-wide");
      expect(["general", "sensitive"]).toContain(record.sensitivity);
    }
    for (const message of messages) {
      expect(bodyOf(message).eventTimeOffsetMinutes).toBeGreaterThanOrEqual(-1_051_200);
      expect(bodyOf(message).eventTimeOffsetMinutes).toBeLessThanOrEqual(0);
      expect(message.dateOffset).toBe(bodyOf(message).eventTimeOffsetMinutes);
    }
    const roles = messages.map((message) => message.mockSeedForm.entityRole);
    expect(roles.filter((role) => role === "queue")).toHaveLength(9);
    expect(roles.filter((role) => role === "topic")).toHaveLength(9);
  });

  it("numbers the messages MSG-0001 to MSG-0018 in time order", () => {
    expect(messages.map((message) => message.itemId)).toEqual(Array.from({ length: 18 }, (_, index) => `MSG-${String(index + 1).padStart(4, "0")}`));
    const times = messages.map((message) => message.dateOffset);
    expect(times).toEqual([...times].sort((first, second) => first - second));
  });
});

describe("t_seed_02 access fields and content", () => {
  it("carries the access fields of the record each message is about", () => {
    expect(recordItems).toHaveLength(6);
    for (const message of messages) {
      const source = recordItems.find((item) => item.hubEventRecord?.recordId === bodyOf(message).recordId) as PackItem;
      expect([message.scope, message.sensitivity, message.responsiblePersonId, message.permittedViewers])
        .toEqual([source.scope, source.sensitivity, source.responsiblePersonId, source.permittedViewers]);
    }
  });

  it("holds no title, text, name or opinion: a body has exactly its five fields", () => {
    for (const message of messages) {
      expect(Object.keys(bodyOf(message)).sort()).toEqual(["eventKind", "eventTimeOffsetMinutes", "recordId", "scope", "sensitivity"]);
    }
    for (const item of recordItems) expect(Object.keys(item.realInterfaceForm).sort()).toEqual(["recordId", "recordKind"]);
  });
});

describe("t_seed_03 each message is a pack item, in two forms", () => {
  it("is a hub-event-message about an existing pack record", () => {
    for (const message of messages) {
      const item = packItems.find((candidate) => candidate.itemId === message.itemId) as PackItem;
      expect(item.kind).toBe("hub-event-message");
      const about = packItems.find((candidate) => candidate.itemId === item.hubEventMessage?.aboutItemId);
      expect(about?.hubEventRecord?.recordId).toBe(bodyOf(message).recordId);
    }
  });

  it("holds the same content in the real-interface and mock-seed forms", () => {
    for (const message of messages) {
      expect(message.realInterfaceForm.body).toEqual(message.mockSeedForm.body);
      expect(message.realInterfaceForm.entityRole).toBe(message.mockSeedForm.entityRole);
      expect(message.realInterfaceForm.brokerProperties).toEqual({ MessageId: message.itemId, ContentType: "application/json" });
      expect(message.mockSeedForm.messageId).toBe(message.itemId);
    }
  });

  it("fits the messaging seed schema, which refuses an added title", () => {
    const validate = compileMessagingSchema("messaging-seed.schema.json");
    expect(validate(seed), JSON.stringify(validate.errors?.slice(0, 3))).toBe(true);
    const copy = structuredClone(seed) as unknown as { records: Array<Record<string, unknown>> };
    copy.records[0].title = "SIMULATED DATA";
    expect(validate(copy)).toBe(false);
  });
});

describe("t_seed_06 the builder refuses what no message may be about", () => {
  const record = (changes: Partial<PackItem> = {}): PackItem => ({ ...(recordItems[0] as PackItem), ...changes });
  const event = (changes: Partial<PlannedEvent> = {}): PlannedEvent => ({
    aboutItemId: recordItems[0].itemId, eventKind: "commitment_due_soon", offsetDays: -5, ...changes,
  });

  it("names a ring-fenced record and a restricted record", () => {
    expect(() => createMessageItems([record({ scope: "network" })], [event()])).toThrow(recordItems[0].itemId);
    expect(() => createMessageItems([record({ sensitivity: "restricted" })], [event()])).toThrow(recordItems[0].itemId);
  });

  it("names a record that is not in the pack", () => {
    expect(() => createMessageItems([record()], [event({ aboutItemId: "EVT-NOT-THERE" })])).toThrow("EVT-NOT-THERE");
  });

  it("refuses an event kind about a person", () => {
    expect(() => createMessageItems([record()], [event({ eventKind: "review_overdue" as PlannedEvent["eventKind"] })])).toThrow("review_overdue");
  });
});

describe("t_seed_07 nothing else changes", () => {
  // DEC-F020-MERGE-02: the fingerprints of sys-002, sys-004, sys-006, sys-009 and sys-021 in this fixture are the F-020
  // branch's, re-recorded at its second base merge. F-020's approved capture items change those seeds (the CAP-MAIL and
  // CAP-CAL plan items, the PACK-CAI capture items and the assistant mock's captureProposals); they become the base seeds
  // when F-020 merges, as T013 intends. Every other fingerprint is the base's (sys-001 and sys-001-changes differ from it
  // only in the generation and review ids).
  // F-033, merged with the base after F-020, re-records the same way the seeds its approved changes touch: sys-005 and
  // sys-022 (its notes and workbooks seeds, T024), sys-006 (two values of earlier rows, tests/support/f033-earlier-rows.ts),
  // sys-001 and sys-001-changes (generation and review ids only, GEN-030 and GEN-009-R20); and it adds its five required
  // values (T025 part F, V-NOTES-PAGES to V-UNVERIFIED-AT-T). Every other fingerprint and volume is unchanged.
  // F-035, merged after F-033, re-records the same way, after diffing each against the base 25cb7a50c: sys-006 adds only its
  // activity, follow, mention and noted-mark rows, the feed canary interaction and its commitment history rows 8101 to 8105;
  // sys-008 adds only the feed canary interaction; sys-001 and sys-001-changes differ only in GEN-031 and GEN-009-R21.
  // F-034, merged with the base after F-035, re-records the same way (DEC-F034-COORD-08), after diffing each against that
  // base: sys-006 only adds its 91 administration items PACK-ADM-0001 to 0091 (FR-033, tests/support/f034-admin-rows.ts),
  // every base row unchanged and in order; sys-008 keeps every base row by content and adds three report rows made from
  // them (one interaction, one link, one commitment), its RPT item ids renumbering after the first; sys-001 and
  // sys-001-changes differ only in the generation and review ids (GEN-032 and GEN-009-R22). Every other fingerprint and
  // volume is unchanged.
  // F-015, merged with the base after F-034, re-records the same way (DEC-F015-COORD-06), after diffing each against that
  // base: sys-006 only adds its 98 role lens items PACK-ROL-10001 to PACK-LNK-10077 (tests/support/f015-role-lens-rows.ts),
  // every base row unchanged and in order; sys-008 keeps every base row by content and adds 27 report rows made from those
  // items; sys-001 and sys-001-changes differ only in the generation and review ids (GEN-033 and GEN-009-R23). sys-009 is
  // the base seed (DEC-F015-COORD-05). Every other fingerprint and volume is unchanged.
  // F-022 (pack 2.31.0) re-records the same way after diffing: sys-006 adds its issue, position and interaction rows and changes
  // the placeholder positions (tests/support/f022-earlier-rows.ts), sys-008 follows sys-006, sys-009 adds AQ-F022-01 to -08,
  // Pr feedback 5 ruling 5: the sys-006, sys-008 and sys-009 fingerprints were re-recorded again, because F-022 gave its own
  // INT-L interactions different attendees (message-library-plan.json) so no earlier person's priority moves; only F-022's rows moved.
  // F-030 (pack 2.35.0) re-records sys-006 and sys-008 only: they gain F-030's briefing rows (data/synthetic/briefing-items.ts).
  // and sys-001 and sys-001-changes differ in the pack version and the generation and review ids (GEN-034 and GEN-009-R24).
  // F-031 (pack 2.32.0, DEC-F031-PACK-01) re-records four after diffing: sys-006 and sys-008 add its PACK-DQ records and the reports rows
  // made from them (tests/integration/data-quality-earlier-keys.test.ts compares every earlier row with the base's), and sys-001 and
  // sys-001-changes differ in the generation and review ids (GEN-035 and GEN-009-R25). Every other fingerprint and volume is unchanged.
  // F-042 (pack 2.33.0, after F-031 took 2.32.0) re-records seven fingerprints after diffing: sys-006 adds the own-G commitment, sys-008 follows it (its
  // report rows come from the records seed), sys-016, sys-025 and sys-026 are the three seeds F-042 builds, and sys-001 and
  // sys-001-changes differ in the pack version and the generation and review ids. No SYN section 9 volume moves.
  // F-042, merged with the base after F-031 (pack 2.33.0, GEN-036, GEN-009-R26), re-records four again, after the merge changed them:
  // sys-001 and sys-001-changes (F-042: GEN-036 and GEN-009-R26 ids; the pack version is left out of the fingerprint), sys-006 (F-031's
  // PACK-DQ rows now sit with F-042's own-G commitment) and sys-008 (F-042: its report rows follow sys-006). No other fingerprint or volume moves.
  // Pr feedback 6, re-recorded once after the last regeneration of the round: sys-006 and sys-016 and sys-026 changed by F-042
  // (the own-G commitment is now due 2027-03-31; sys-006 also holds F-031's PACK-DQ rows), sys-008 changed by F-042 (its report rows follow
  // sys-006), sys-001 and sys-001-changes changed by F-042 (generation and review ids). sys-025 is F-042's, unchanged this round.
  // F-039 (pack 2.34.0), merged with the base that holds F-031 and F-042 (pr-feedback-3, point 6), re-records the fixture once, after
  // its last regeneration. Five files differ from the base's copy: sys-001 and sys-001-changes (changed by F-039: the generation and
  // review ids GEN-037 and GEN-009-R27, after the renumber) and F-039's own seeds sys-015, sys-019 and sys-024 (the viewers of its
  // items, PACK_VIEWERS in f039-items.ts). sys-006 and sys-008 already match the base's copy, which holds F-031's and F-042's rows. The
  // volume V-UNVERIFIED-AT-T is 17 (F-031: 14 unverified external people and organisations). The other 19 of the 24 seed files are the
  // base's, unchanged. The five hashes were copied from this test's own diff after the last `npm run generate`.
  // Merge of the base that holds F-031 into F-030 (pack 2.35.0, GEN-036, GEN-009-R26), pr feedback 10 ruling 3: re-recorded only what the
  // merge changed. F-030 changed sys-006 and sys-008 (its briefing rows) and sys-001 and sys-001-changes (generation and review ids);
  // F-031 changed sys-009 (its assistant question set) and V-UNVERIFIED-AT-T 17 to 19 (its unverified counts), and also sys-006 and
  // sys-008 (its PACK-DQ rows and the reports rows made from them). Every other fingerprint and volume is unchanged.
  // Merge of the base that holds F-042 into F-030 (pack 2.35.0; F-031 took 2.32.0 and F-042 2.33.0): seeds-before.json was combined
  // key by key: F-042's fingerprints for sys-016, sys-025 and sys-026 (only F-042 changed them), F-030's for sys-009, sys-021 and
  // V-UNVERIFIED-AT-T (only F-030's side changed them), sys-001 and sys-001-changes equal on both sides. sys-006 and sys-008 changed on
  // both sides, so they are re-recorded after the regeneration (F-030's value stands in until then).
  // Pr feedback 14, ruling 5: seeds-before.json re-recorded after the last regeneration (nothing was regenerated this round), six
  // fingerprints, each changed by the feature named: sys-006 changed by F-030 (its briefing rows, with F-031's PACK-DQ rows and F-042's
  // own-G commitment), sys-008 changed by F-030 (its report rows follow sys-006), sys-016 and sys-026 changed by F-030 (the warehouse and
  // reporting seeds F-042 builds now carry F-030's briefing commitments and risks), sys-001 and sys-001-changes changed by F-030
  // (generation and review ids GEN-037 and GEN-009-R27). Every other fingerprint and volume is unchanged.
  // Merge of the base that holds F-039 into F-030 (pack 2.35.0; F-039 took 2.34.0): seeds-before.json was combined key by key, each
  // fingerprint from the side that changed it: F-039's for sys-015, sys-019 and sys-024 (its own seeds), F-030's for sys-006, sys-008,
  // sys-009, sys-016, sys-021, sys-026 and V-UNVERIFIED-AT-T. sys-001 and sys-001-changes are equal on both sides. No seed changed on
  // both sides; every fingerprint is re-checked after the regeneration. The seed files are the same 24 on both sides.
  // After that merge the driver wrote the seed records GEN-038 and GEN-009-R28, so sys-001 and sys-001-changes were re-recorded
  // (their generation and review ids only); no other file or volume moved.
  // F-032 (pack 2.36.0) re-records three after diffing: sys-001 and sys-001-changes differ in the pack version and the generation and
  // review ids (GEN-035 and its review record), and sys-003 holds the ten notification setting rows F-032 added (data-model section 5).
  // No volume moved. The sys-003 fingerprint was re-recorded once more after diffing: its two fault fixtures (duplicate and
  // malformed) each gained a faultFixtureId in their mock seed form, and nothing else in the file moved.
  // F-032 round 4 (pr feedback 4, ruling 1) re-recorded sys-003 once more after diffing: PLANT-ACCESS-007 is back in it as the base held it.
  // Pr feedback 5 (item 1) withdrew F-032's own plant PLANT-ACCESS-F032-001, so sys-003 holds PLANT-ACCESS-007, F-032's ten notifications
  // and its two fixtures. Pr feedback 5 re-recorded after the last regeneration, three files, each changed by F-032: sys-003 (the Teams
  // seed, as above) and sys-001 and sys-001-changes (F-032's renumber after F-042: generation id GEN-037 and review id GEN-009-R27).
  // sys-006, sys-008, sys-016, sys-025 and sys-026 are unchanged: they are F-031's and F-042's and F-032 did not touch them.
  // Pr feedback 6 (item 1), the last word on sys-003: it is back as the base holds it (the fingerprint is the base's), and F-032's ten
  // notifications and two fixtures are in data/synthetic/generated/teams-notifications.json, outside the seeds folder.
  // F-032 round 3 (merge 794d2c8b6ef) re-records five values after diffing. Changed by F-031 (pack 2.32.0, data quality step): sys-006 (the records seed, which gained
  // its PACK-DQ records), sys-008 (the reports rows worked out from it) and the volume V-UNVERIFIED-AT-T, 3 to 17. Changed by F-031 and
  // again by F-032's renumber to pack 2.36.0 (GEN-036, GEN-009-R26): sys-001 and sys-001-changes (directory rows, change list, generation ids).
  // F-032, merged with the base after F-042 (F-032 renumbered to pack 2.36.0): seeds-before.json combines both sides key by key.
  // sys-003 is F-032's (its Teams rows and plant); sys-006, sys-008, sys-016, sys-025 and sys-026 are the base's (F-031 and F-042);
  // sys-001 and sys-001-changes were the same on both sides. The fingerprints are re-recorded after the merged pack is regenerated.
  // After that merge the driver wrote the seed records GEN-038 and GEN-009-R28, so sys-001 and sys-001-changes were re-recorded
  // (their generation and review ids only); no other file or volume moved.
  // F-032, merged with the base after F-030 (F-032 renumbered to pack 2.36.0): the driver wrote the seed records GEN-039 and
  // GEN-009-R29, so sys-001 and sys-001-changes were re-recorded (their generation and review ids only); no other file or volume moved.
  // F-045 (pack 2.37.0, renumbered after F-031, F-042, F-039, F-030 and F-032 at merge-step) re-records the same way after diffing each against the base: sys-001 and
  // sys-001-changes differ only in the pack version and the generation and review ids; sys-006, sys-013 and sys-023 only add F-045's
  // rows (people, issues and links; policy items and consultations; the receipt submission) and change the pack version; sys-008 adds
  // one report row and its RPT-INT item ids renumber after it.
  // F-045 pr feedback 1 (item 5 and 6): seeds-before.json was re-recorded after the last regeneration (`npm run generate`, review record
  // GEN-009-R26). Four files moved, and each is named for the feature that changed it: sys-001 (pack version 2.37.0 and the generation
  // id, F-045), sys-001-changes (pack version 2.37.0 and review record GEN-009-R26, F-045), sys-006 (F-045's person, four issues, four
  // links and five policyWatch settings rows, tests/support/f045-added-rows.ts) and sys-008 (one report row made from them, F-045).
  // sys-013 and sys-023 (F-045's feed and portal items) already matched. The other 20 files are unchanged.
  // F-045 pr feedback 2: the merge took the base's copy, so it was re-recorded after the last regeneration (`npm run generate`, review
  // record GEN-009-R27, generation GEN-037). The files F-045 changes are sys-001 and sys-001-changes (pack version 2.37.0 and the
  // ids GEN-037 and GEN-009-R27), sys-006 (F-045's person, issues, links and policyWatch settings rows), sys-008 (one report row made
  // from them), and sys-013 and sys-023 (F-045's feed and portal items). F-042's and F-031's changes above are kept as they were.
  // F-045 merged with the base that holds F-039 (2.34.0): the fixture takes F-039's fingerprint for sys-024 (F-039's seed, which F-045
  // does not change) and F-045's for sys-023 (F-045's portal items, which F-039 does not change); every other line merged cleanly.
  // After that merge the driver wrote the seed records GEN-038 and GEN-009-R28, so sys-001 and sys-001-changes were re-recorded
  // (their generation and review ids only); no other file or volume moved.
  // F-045, merged with the base after F-032 (F-045 renumbered to pack 2.37.0): seeds-before.json combines both sides key by key,
  // each fingerprint from the side that changed it: sys-009 is the base's (only the base changed it). sys-001, sys-001-changes, sys-006
  // and sys-008 changed on both sides, so F-045's value stands in until they are re-recorded after the merged pack is regenerated.
  // Re-record it once more after the next `npm run generate` if this test's diff shows any file moved.
  // F-045, merged with the base after F-030 and F-032 (F-045 renumbered to pack 2.37.0), re-records four after diffing against
  // the base: sys-006 adds only F-045's 14 policy watch rows (PACK-ISS, PACK-LNK, PACK-PER and PACK-SET 8000x), sys-008 follows it
  // (the reports rows worked out from sys-006, one more row), and sys-001 and sys-001-changes moved by their review ids only
  // (GEN-040, GEN-009-R30). No volume moved.
  // F-045 (pack 2.37.0), after its gate suite of 22 Dec 2026, re-records two after diffing against the base 47c5dc0e9a: sys-006 (its retail
  // issue has a new title) and sys-008 (its one report row is numbered from 80001). Every base row of both is identical and in order.
  // F-029 (pack 2.38.0) re-records four fingerprints, copied from this test's own diff after the last `npm run generate`: sys-001 and
  // sys-001-changes (the generation and review ids), sys-009 (F-029's five added questions AQ-F029-01 to -05) and
  // sys-018 (the CON-18 question set of 20 items). The other 20 seed files are unchanged.
  const before = JSON.parse(readFileSync("tests/fixtures/messaging-seed/seeds-before.json", "utf8")) as SeedState;

  it("leaves the other 24 seed files and the SYN section 9 volumes as they were", () => {
    expect(currentSeedState()).toEqual(before);
    expect(Object.keys(before.seeds)).toHaveLength(24);
  });

  it("puts the six source records in no other seed", () => {
    const recordIds = recordItems.map((item) => String(item.hubEventRecord?.recordId));
    for (const fileName of Object.keys(before.seeds)) {
      const text = readFileSync(`data/synthetic/seeds/${fileName}`, "utf8");
      expect(recordIds.filter((recordId) => text.includes(recordId)), fileName).toEqual([]);
    }
  });
});
