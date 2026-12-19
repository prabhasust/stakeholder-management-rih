// F-031 T074 (TS-23; FR-017, FR-019, FS-NOT-05, FS-ACC-09, Story 6 scenarios 3, 4 and 10): each seeded user's digest equals the answer key
// section by section (What changed, What is overdue, What is next). A user with nothing gets "Nothing new this week" (`empty`). Every item
// names its record by type and id, so the page can link to it. No item is listed twice in a section. A user who may open nothing of a
// record gets nothing of it, not even a count. The fault clause: the read gives 503 or 429 and never a partial digest.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { StartedSystem } from "../helpers/started-system";
import { contractErrorsOf } from "../support/data-quality-contract";
import { DATA_QUALITY_CONTRACT } from "../support/data-quality-doors";
import { expectReadFaults } from "../support/data-quality-faults";
import { keyCase } from "../support/data-quality-key";
import { digestOf, digestTokenOf, keyDigests, startDigestSystem, type KeyDigest } from "../support/digest-doors";
import { recordIdOfKeyItem } from "../support/data-quality-key";

let system: StartedSystem;
beforeAll(async () => { system = await startDigestSystem(); }, 180_000);
afterAll(async () => { await system?.stop(); }, 60_000);

type Item = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- a digest body

/** The record id a key case names: a planted case has its own, any other is built from its number. */
const idOfCase = (caseId: string): string => {
  try { return keyCase(caseId).recordId; } catch { return recordIdOfKeyItem(caseId); }
};
const changeKey = (item: Item): string => `${item.kind}|${item.record.id}`;
const shown = (digests: KeyDigest[]) => digests.filter((one) => !one.refused);

describe("TS-23 the digest of each seeded user equals the key (FR-017)", () => {
  it("fr_017 every section of every user's digest holds the key's records, and nothing else", async () => {
    expect(shown(keyDigests()).length, "the key holds digests to compare").toBeGreaterThan(3);
    for (const key of shown(keyDigests())) {
      const reply = await digestOf(system, await digestTokenOf(system, key.user));
      expect(reply.status, `${key.user}: ${reply.text}`).toBe(200);
      expect(contractErrorsOf(DATA_QUALITY_CONTRACT, "WeeklyDigest", reply.body), key.user).toEqual([]);
      expect(reply.body.whatChanged.map(changeKey).sort(), `${key.user} What changed`).toEqual(key.whatChanged.map((item) => `${item.kind}|${idOfCase(item.caseId)}`).sort());
      expect(reply.body.whatIsOverdue.map((item: Item) => item.record.id).sort(), `${key.user} What is overdue`).toEqual(key.whatIsOverdue.map(idOfCase).sort());
      expect(reply.body.whatIsNext.map((item: Item) => item.record.id).sort(), `${key.user} What is next`).toEqual(key.whatIsNext.map(idOfCase).sort());
      expect(reply.body.empty, `${key.user} empty`).toBe(key.empty);
    }
  }, 300_000);

  it("fr_017 at least one seeded user has nothing at all, and the key says so", () => {
    expect(shown(keyDigests()).some((one) => one.empty), "the key holds an empty digest (Story 6 scenario 4)").toBe(true);
  });

  it("fr_017 an overdue item is overdue on the digest date, a next item is due on it or in the 7 days after, and the digest says when", async () => {
    for (const key of shown(keyDigests()).filter((one) => one.whatIsOverdue.length + one.whatIsNext.length > 0)) {
      const { body } = await digestOf(system, await digestTokenOf(system, key.user));
      body.whatIsOverdue.forEach((item: Item) => { expect(item.reviewState, key.user).toBe("overdue"); expect(item.nextReviewDate < body.digestDate, key.user).toBe(true); });
      body.whatIsNext.forEach((item: Item) => { expect(["due-today", "not-due"], key.user).toContain(item.reviewState); expect(item.nextReviewDate >= body.digestDate, key.user).toBe(true); });
      expect(Date.parse(body.windowStart), key.user).toBeLessThan(Date.parse(body.digestTime));
    }
  }, 120_000);
});

describe("TS-23 every item links to its record, and none is listed twice (FS-NOT-05)", () => {
  it("fs_not_05 each item names a record type and a uuid, the types the contract allows; no record appears twice in a section", async () => {
    for (const key of shown(keyDigests())) {
      const { body } = await digestOf(system, await digestTokenOf(system, key.user));
      const sections: Item[][] = [body.whatChanged, body.whatIsOverdue, body.whatIsNext, ...(body.newInteractionsByRole ?? []).map((group: Item) => group.interactions)];
      for (const section of sections) {
        const ids = section.map((item) => item.record.id);
        expect(new Set(ids).size, `${key.user} a record appears once in a section`).toBe(ids.length);
        section.forEach((item) => {
          expect(["person", "organisation", "position", "interaction"], key.user).toContain(item.record.recordType);
          expect(item.record.id, key.user).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
        });
      }
    }
  }, 120_000);
});

describe("TS-23 a user who may open nothing of a record gets nothing of it (FR-019, FS-ACC-09)", () => {
  it("fs_acc_09 no record of the key's absent list is in any section of that user's digest, in any form", async () => {
    let checked = 0;
    for (const key of shown(keyDigests()).filter((one) => one.absentEverywhere.length > 0)) {
      const reply = await digestOf(system, await digestTokenOf(system, key.user));
      for (const caseId of key.absentEverywhere) {
        const id = idOfCase(caseId);
        expect(reply.text, `${key.user} must not carry ${caseId}`).not.toContain(id);
        checked += 1;
      }
    }
    expect(checked, "some record is absent for some user").toBeGreaterThan(0);
  }, 120_000);
});

describe("TS-23 the fault clause (NFR-001, FS-DQ-05)", () => {
  it("nfr_001 under each fault the digest is a refusal in plain problem form, never a partial digest", async () => {
    const lead = keyDigests().find((one) => !one.refused && !one.empty)!;
    const token = await digestTokenOf(system, lead.user);
    await expectReadFaults(
      async (target) => digestOf(target, await digestTokenOf(target, lead.user)), system, "getWeeklyDigest",
      (reply) => { expect(reply.status, reply.text).toBe(200); expect(contractErrorsOf(DATA_QUALITY_CONTRACT, "WeeklyDigest", reply.body)).toEqual([]); },
    );
    expect((await digestOf(system, token)).status, "the shared system still answers after the faults").toBe(200);
  }, 300_000);
});
