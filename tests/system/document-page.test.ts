// F-024 T040 (TS-18; FR-012, FR-014, FR-020, FR-022, SC-003): the document page, read through the started system as each
// seeded user, equals the document answer key.
// - Status, and for a user who may not open the document the same 404 body as a random address.
// - Exactly the four highlights in order; "Stored with" is named only when the user may open the parent.
// - State, labels, the linked records (the parent marked, once) and the linked people with their roles; each count equals
//   the entries shown, so a hidden linked record or person is neither shown nor counted.
// - The actions equal the key's. `editAddress` and the Edit in Microsoft 365 action are asserted at T083, not here.
// - A held move (`state: moving`, only `id` and `state`) is asserted with the move itself in T090.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { documentContractErrors, documentDoors, keyPages, requireAddress, userOf, type KeyPage } from "../support/document-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(5_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

interface PageView {
  state: string;
  highlights: Record<string, unknown> & { storedWith: { recordId: string } | null };
  labels: { labelState: string; sensitivityLabel: string | null; retentionLabel: string | null };
  linkedRecords: Array<{ isParent: boolean; record: { recordId: string } }>;
  linkedRecordsCount: number;
  linkedPeople: Array<{ person: { recordId: string }; role: { id: string; retired: boolean } }>;
  linkedPeopleCount: number;
  actions: Record<string, boolean>;
}

const sorted = (values: string[]) => [...values].sort();

/** The differences between one page reply and its key entry; empty when they agree. */
function differencesOf(entry: KeyPage, page: PageView): string[] {
  const found: string[] = [];
  const expected = entry.expected;
  const errors = documentContractErrors("DocumentPageView", page);
  if (errors.length > 0) found.push(`contract ${errors.slice(0, 3).join("; ")}`);
  if (page.state !== expected.state) found.push(`state ${page.state}, key ${expected.state}`);
  if (JSON.stringify(Object.keys(page.highlights)) !== JSON.stringify(expected.highlights)) found.push(`highlights ${Object.keys(page.highlights).join()}`);
  if ((page.highlights.storedWith !== null) !== expected.storedWithShown) found.push("storedWith shown differs");
  if (page.labels.labelState !== expected.labelState) found.push(`labelState ${page.labels.labelState}`);
  if (page.labels.sensitivityLabel !== expected.sensitivityLabel || page.labels.retentionLabel !== expected.retentionLabel) found.push("label names differ");
  const parents = page.linkedRecords.filter((link) => link.isParent);
  if (parents.length !== (expected.storedWithShown ? 1 : 0)) found.push(`${parents.length} parent links shown`);
  const further = page.linkedRecords.filter((link) => !link.isParent).map((link) => link.record.recordId);
  if (JSON.stringify(sorted(further)) !== JSON.stringify(sorted(expected.linkedRecordIds ?? []))) found.push("linked records differ");
  if (page.linkedRecordsCount !== page.linkedRecords.length) found.push("linked records count is not the entries shown");
  const people = page.linkedPeople.map((link) => `${link.person.recordId} ${link.role.id} ${link.role.retired}`);
  const keyPeople = (expected.linkedPeople ?? []).map((link) => `${link.personId} ${link.roleId} ${link.retired}`);
  if (JSON.stringify(sorted(people)) !== JSON.stringify(sorted(keyPeople))) found.push("linked people differ");
  if (page.linkedPeopleCount !== page.linkedPeople.length) found.push("linked people count is not the entries shown");
  const shownActions = Object.entries(page.actions).filter(([name, allowed]) => allowed && name !== "editInMicrosoft365").map(([name]) => name);
  const keyActions = (expected.actions ?? []).filter((name) => name !== "editInMicrosoft365");
  if (JSON.stringify(sorted(shownActions)) !== JSON.stringify(sorted(keyActions))) found.push(`actions ${shownActions.join()}, key ${keyActions.join()}`);
  return found;
}

describe("TS-18 the document page equals the answer key (FR-014, FR-022)", () => {
  it("fr_014 every key page entry gives the key's status, highlights, labels, links, counts and actions", async () => {
    const entries = keyPages();
    expect(entries.length).toBeGreaterThan(0);
    const mismatches: string[] = [];
    let compared = 0;
    for (const entry of entries) {
      const token = await system.tokenFor(userOf(entry.persona));
      const reply = await documentDoors.get(system, token, requireAddress(system, entry.documentId));
      const label = `${entry.caseId} ${entry.persona}`;
      compared += 1;
      if (reply.status !== entry.expected.status) { mismatches.push(`${label}: status ${reply.status}, key ${entry.expected.status}`); continue; }
      if (reply.status === 404) {
        const random = await documentDoors.get(system, token, { driveId: `b!${randomUUID()}`, itemId: randomUUID() });
        const withoutId = (text: string) => text.replace(/"requestId":"[^"]*"/, "");
        if (withoutId(reply.text) !== withoutId(random.text)) mismatches.push(`${label}: 404 body differs from a random address's`);
        continue;
      }
      for (const difference of differencesOf(entry, reply.body as PageView)) mismatches.push(`${label}: ${difference}`);
    }
    expect(compared).toBe(entries.length);
    expect(mismatches).toEqual([]);
  }, 600_000);

  it("fr_012 the key holds pages with further linked records, linked people and a retired role, so the run above proves each", () => {
    expect(keyPages().some((entry) => (entry.expected.linkedRecordIds?.length ?? 0) > 0)).toBe(true);
    expect(keyPages().some((entry) => (entry.expected.linkedPeople?.length ?? 0) > 0)).toBe(true);
    expect(keyPages().some((entry) => entry.expected.linkedPeople?.some((link) => link.retired))).toBe(true);
    expect(keyPages().some((entry) => entry.expected.status === 404)).toBe(true);
  });
});
