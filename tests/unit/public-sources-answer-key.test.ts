// T-KEY-01, T-KEY-02 (FR-026, SYN-KEY-01, SYN-KEY-06; US5-1 to US5-4): every item and fault fixture of both seeds has an
// answer-key entry naming its seeded backend and the tests that use it, and the generator writes the key before the
// items. Expected results are in data-model section 5. The key is read by tests only (SYN-KEY-04).
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ANSWER_KEY_PATH, answerKey, feedsSeed, generationLog, portalSeed,
  type AnswerKeyEntry, type SeedRecord,
} from "../helpers/public-sources-data";

/** F-045 adds feed and portal items to the same seeds; its own key (policy-watch-answer-key.json) covers them, not this one. */
const policyWatchOwnItemIds = (): Set<string> => {
  const own = JSON.parse(readFileSync("data/synthetic/answer-key/policy-watch-answer-key.json", "utf8")) as { entries: Array<{ itemIds: string[] }> };
  return new Set(own.entries.flatMap((entry) => entry.itemIds));
};

const allRecords = (): SeedRecord[] => {
  const keyed = new Set((answerKey()?.entries ?? []).map((entry) => entry.itemId));
  const otherKey = policyWatchOwnItemIds();
  return [...feedsSeed().records, ...portalSeed().records].filter((record) => keyed.has(record.itemId) || !otherKey.has(record.itemId));
};

/** The entry of one item, or undefined when the key has none. */
const entryOf = (itemId: string): AnswerKeyEntry | undefined => answerKey()?.entries.find((entry) => entry.itemId === itemId);

const testsOf = (itemId: string): string[] => (entryOf(itemId)?.expectedConnectorResults ?? []).map((result) => result.test);

/** Submissions and the portal's fault fixtures are seeded into SYS-023; everything else into SYS-013. */
const backendOf = (itemId: string): string => (itemId.startsWith("PACK-ITEM-74") || itemId.startsWith("FAULT-SYS-023") ? "SYS-023" : "SYS-013");

const recordsWithPrefix = (prefix: string): SeedRecord[] => allRecords().filter((record) => record.itemId.startsWith(prefix));

describe("T-KEY-01 the public-sources answer key (FR-026)", () => {
  it("fr_026 the key file exists, is marked simulated and holds an entry for every item and fault fixture of both seeds", () => {
    expect(answerKey(), ANSWER_KEY_PATH).toBeDefined();
    expect(answerKey()?.marker).toBe("SIMULATED DATA");
    const missing = allRecords().map((record) => record.itemId).filter((itemId) => entryOf(itemId) === undefined);

    expect(missing).toEqual([]);
  });

  it("syn_key_06 each entry names its seeded backend and holds at least one test with an expected result", () => {
    const entries = answerKey()?.entries ?? [];

    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      expect(entry.seededBackends, entry.itemId).toContain(backendOf(entry.itemId));
      expect(entry.expectedConnectorResults.length, entry.itemId).toBeGreaterThan(0);
      for (const result of entry.expectedConnectorResults) {
        expect(result.test, entry.itemId).toMatch(/^T-[A-Z]+-\d{2}$/);
        expect(result.expected.length, entry.itemId).toBeGreaterThan(10);
      }
    }
  });

  it("fr_026 every directory change names the read that returns it (T-DIR-01) and each role change names T-DIR-02", () => {
    const changes = recordsWithPrefix("PACK-ITEM-71");
    const roleChanges = changes.filter((record) => record.mockSeedForm.changeKind === "role_change");

    expect(changes.length).toBeGreaterThan(0);
    for (const change of changes) expect(testsOf(change.itemId), change.itemId).toContain("T-DIR-01");
    expect(roleChanges.length).toBeGreaterThan(0);
    for (const change of roleChanges) expect(testsOf(change.itemId), change.itemId).toContain("T-DIR-02");
  });

  it("fr_026 every policy item names T-POL-01", () => {
    const policyItems = recordsWithPrefix("PACK-ITEM-72");

    expect(policyItems.length).toBeGreaterThan(0);
    for (const item of policyItems) expect(testsOf(item.itemId), item.itemId).toContain("T-POL-01");
  });

  it("fr_026 every consultation names its closesAt and the open-read result (T-CNS-01) and its policy-read result (T-CNS-02)", () => {
    const consultations = recordsWithPrefix("PACK-ITEM-73");

    expect(consultations.length).toBeGreaterThan(0);
    for (const consultation of consultations) {
      expect(testsOf(consultation.itemId), consultation.itemId).toEqual(expect.arrayContaining(["T-CNS-01", "T-CNS-02"]));
      const openResult = entryOf(consultation.itemId)?.expectedConnectorResults.find((result) => result.test === "T-CNS-01");
      expect(openResult?.expected, consultation.itemId).toContain("closesAt");
      expect(openResult?.expected, consultation.itemId).toContain("open read");
    }
  });

  it("fr_026 every submission names the receipt a read returns (T-RCP-01)", () => {
    const submissions = recordsWithPrefix("PACK-ITEM-74");

    expect(submissions.length).toBeGreaterThan(0);
    for (const submission of submissions) expect(testsOf(submission.itemId), submission.itemId).toContain("T-RCP-01");
  });

  it("us5_3 each fault fixture names the fault it is for (duplicate T-FLT-02, malformed T-FLT-03)", () => {
    expect(testsOf("FAULT-SYS-013-DUPLICATE")).toContain("T-FLT-02");
    expect(testsOf("FAULT-SYS-023-DUPLICATE")).toContain("T-FLT-02");
    expect(testsOf("FAULT-SYS-013-MALFORMED")).toContain("T-FLT-03");
    expect(testsOf("FAULT-SYS-023-MALFORMED")).toContain("T-FLT-03");
  });

  it("fr_004 the two feed-mode changes name the mode that returns them (T-DIR-05, T-DIR-06)", () => {
    const notInHub = recordsWithPrefix("PACK-ITEM-71").find((record) => record.mockSeedForm.feedMode === "person_not_in_hub");
    const contradicts = recordsWithPrefix("PACK-ITEM-71").find((record) => record.mockSeedForm.feedMode === "contradicts_confirmed_record");

    expect(testsOf(notInHub!.itemId)).toContain("T-DIR-05");
    expect(testsOf(contradicts!.itemId)).toContain("T-DIR-06");
  });
});

describe("T-KEY-02 the key is written before the items (SYN-KEY-01)", () => {
  const orderOf = (step: string): number | undefined => generationLog()?.entries.find((entry) => entry.step === step)?.order;

  it("syn_key_01 the generation log lists the answer-key step before the items step", () => {
    expect(orderOf("public-sources-answer-key")).toBeDefined();
    expect(orderOf("public-sources-items")).toBeDefined();
    expect(orderOf("public-sources-answer-key")!).toBeLessThan(orderOf("public-sources-items")!);
  });

  it("syn_key_01 the key step records the hash of the key file that is on disk", () => {
    const onDisk = createHash("sha256").update(readFileSync(ANSWER_KEY_PATH)).digest("hex");

    expect(generationLog()?.entries.find((entry) => entry.step === "public-sources-answer-key")?.sha256).toBe(onDisk);
  });
});
