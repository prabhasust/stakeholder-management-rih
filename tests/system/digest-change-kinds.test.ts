// F-031 T075 (TS-24; FR-017): the three kinds of item. Changed (each of the five edit kinds), recertified and confirmed. A record recertified
// and then edited in the window appears once, as recertified, dated by the recertification. An interaction that occurred before the window
// and was confirmed inside it is new, and the reverse is not. A change only to a linked record does not appear. An archived record does
// not appear. No item says "updated" or holds a value or a field name. A confirmed interaction with no confirmedOn is never new. The change
// history is never read.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { StartedSystem } from "../helpers/started-system";
import { keyCase } from "../support/data-quality-key";
import { digestOf, digestTokenOf, keyDigests, startDigestSystem } from "../support/digest-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startDigestSystem(); }, 180_000);
afterAll(async () => { await system?.stop(); }, 60_000);

type Item = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- a digest body

/** Every item of every digest the key holds, as the door gives it, with whose digest and which section. */
async function everyItem(): Promise<Array<{ user: string; section: string; item: Item }>> {
  const found: Array<{ user: string; section: string; item: Item }> = [];
  for (const key of keyDigests().filter((one) => !one.refused)) {
    const { body } = await digestOf(system, await digestTokenOf(system, key.user));
    for (const section of ["whatChanged", "whatIsOverdue", "whatIsNext"]) body[section].forEach((item: Item) => found.push({ user: key.user, section, item }));
    (body.newInteractionsByRole ?? []).forEach((group: Item) => group.interactions.forEach((item: Item) => found.push({ user: key.user, section: "newInteractionsByRole", item })));
  }
  return found;
}

const changesOf = (items: Awaited<ReturnType<typeof everyItem>>, caseId: string) =>
  items.filter((entry) => entry.section === "whatChanged" && entry.item.record?.id === keyCase(caseId).recordId);

describe("TS-24 the three kinds (FR-017)", () => {
  it("fr_017 each of the five edit kinds is a changed item, and a record recertified then edited is one recertified item", async () => {
    const items = await everyItem();
    for (const caseId of ["DQ-DIGEST-EDIT-FIELD", "DQ-DIGEST-EDIT-OWNER", "DQ-DIGEST-EDIT-RECERT", "DQ-DIGEST-EDIT-STATUS", "DQ-DIGEST-EDIT-STEWARD"]) {
      const found = changesOf(items, caseId);
      expect(found.length, `${caseId} shows for someone`).toBeGreaterThan(0);
      found.forEach((entry) => expect(["changed", "recertified"], caseId).toContain(entry.item.kind));
    }
    const thenEdited = changesOf(items, "DQ-DIGEST-RECERT-THEN-EDIT");
    expect(thenEdited.length, "recertified then edited shows for someone").toBeGreaterThan(0);
    for (const entry of thenEdited) {
      expect(entry.item.kind, "one item, as recertified").toBe("recertified");
      const row = system.records.readRow(keyCase("DQ-DIGEST-RECERT-THEN-EDIT").recordType === "organisation" ? "accounts" : "contacts", keyCase("DQ-DIGEST-RECERT-THEN-EDIT").recordId);
      expect(Date.parse(entry.item.date), "dated by the last-recertified date").toBe(Date.parse(String(row?.srih_lastrecertifiedon)));
    }
    expect(items.filter((entry) => entry.section === "whatChanged" && entry.item.kind === "confirmed").length, "confirmed items exist").toBeGreaterThan(0);
    expect(items.filter((entry) => entry.item.kind === "recertified").length, "recertified items exist").toBeGreaterThan(0);
  }, 180_000);

  it("fr_017 a change only to a linked record, and an archived record, appear for nobody", async () => {
    const items = await everyItem();
    for (const caseId of ["DQ-DIGEST-LINKED-ONLY", "DQ-DIGEST-ARCHIVED"]) {
      expect(items.filter((entry) => entry.item.record?.id === keyCase(caseId).recordId).map((entry) => `${entry.user} ${entry.section}`), caseId).toEqual([]);
    }
  }, 180_000);

  it("fr_017 an interaction that occurred before the window and was confirmed inside it is new; one that occurred inside and was confirmed before is not", async () => {
    const items = await everyItem();
    const confirmedIds = new Set(items.filter((entry) => entry.item.kind === "confirmed").map((entry) => entry.item.record.id));
    expect(confirmedIds.has(keyCase("DQ-DIGEST-MEETING-OCCURRED-INSIDE").recordId), "occurred inside, confirmed before the window").toBe(false);
    const insideKey = keyDigests().flatMap((one) => one.whatChanged).filter((item) => item.kind === "confirmed").map((item) => item.caseId);
    expect(insideKey, "the key holds a meeting confirmed inside the window").toContain("DQ-DIGEST-MEETING-CONFIRMED-INSIDE");
    expect(confirmedIds.has(keyCase("DQ-DIGEST-MEETING-CONFIRMED-INSIDE").recordId), "confirmed inside the window, occurred before it").toBe(true);
  }, 180_000);
});

describe("TS-24 an item says what and when, never what changed (FR-017)", () => {
  it("fr_017 an item holds a kind, a date and a record, and a record holds a type, an id, a name and a sensitivity: nothing else, and never the word updated", async () => {
    for (const key of keyDigests().filter((one) => !one.refused)) {
      const reply = await digestOf(system, await digestTokenOf(system, key.user));
      expect(reply.text, key.user).not.toMatch(/updated/i);
      const sections: Item[][] = [reply.body.whatChanged, ...(reply.body.newInteractionsByRole ?? []).map((group: Item) => group.interactions)];
      for (const item of sections.flat()) {
        expect(Object.keys(item).sort(), key.user).toEqual(["date", "kind", "record"]);
        expect(Object.keys(item.record).sort(), key.user).toEqual(["id", "name", "recordType", "sensitivity"]);
      }
    }
  }, 120_000);

  // A confirmed interaction with no confirmedOn is never new: the store refuses a null for the field, so a system test cannot make one;
  // tests/unit/digest-sections.test.ts holds the case.

  it("fr_017 building a digest reads no change history", async () => {
    const key = keyDigests().find((one) => !one.refused && !one.empty)!;
    const reply = await digestOf(system, await digestTokenOf(system, key.user));
    const mine = system.records.requestLog().filter((entry) => entry.requestIdentifier === reply.requestId);
    expect(mine.length, "the digest's own store calls are in the request log").toBeGreaterThan(0);
    expect(mine.filter((entry) => /history/i.test(entry.outcome)), "no history read").toEqual([]);
  }, 60_000);
});
