// F-021 T066 (TS-23, TS-26; FR-023, FR-024, FR-028, FS-INT-05): `getCommitment`, the commitment page, through the started system.
// - For each case and seeded user the key names, the page's due state, `madeTo`, `counts`, the consulted and informed people the
//   user may open, whether the source shows, `maskedFields` and the kinds of history line equal the key's.
// - A commitment the user may not open is 404 with one body, the same as one that does not exist.
// - Counts are the lengths of the lists returned and no other number; a hidden person, user or source is not shown or counted.
// - `COM-HIDDEN-SOURCE` opens with `source: null` and the hidden interaction is named nowhere.
// - A removed commitment opens for a user who may open it, with `removal` set.
// The fault clause for `getCommitment` is in tests/system/commitment-faults.test.ts (its read case).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { commitmentContractErrors, commitmentDoors, commitmentKey, commitmentLayout, laidCommitment } from "../support/commitment-doors";
import { users } from "../support/commitment-writes";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

interface PageBody {
  id: string; dueState: string; removal: string | null; source: { id: string; subject: string } | null;
  madeTo: { state: string; person?: { id: string }; more?: number };
  people: Array<{ person: { id: string } }>; consulted: Array<{ id: string }>; informed: Array<{ id: string }>;
  history: Array<{ field: string }>; counts: { people: number; history: number }; maskedFields: string[];
}
interface KeyPage {
  opens: boolean; dueState?: string; madeTo?: { state: string; personId?: string; more?: number }; counts?: { people: number; history: number };
  consultedShown?: string[]; informedShown?: string[]; sourceShown?: boolean; maskedFields?: string[]; historyFields?: string[];
}

const open = async (user: string, caseId: string) => commitmentDoors.get(system, await system.tokenFor(user), laidCommitment(caseId).id);
const hubUserOf = (internalPersonId: string) => commitmentLayout().internalPeople.find((person) => person.id === internalPersonId)!.hubUserId;

describe("T066 the commitment page (FR-023, FR-024, FR-028)", () => {
  it("fr_023 for each case and user the key names, the page equals the key", async () => {
    const findings: string[] = [];
    const entries = commitmentKey().entries.filter((entry) => entry.page !== undefined);
    expect(entries.length).toBeGreaterThan(20);
    for (const entry of entries) {
      const key = entry.page as unknown as KeyPage;
      const label = `${entry.caseId} as ${entry.seededUser.slice(-6)}`;
      const reply = await open(entry.seededUser, entry.caseId);
      if (!key.opens) {
        if (reply.status !== 404) findings.push(`${label}: the key says it does not open, got ${reply.status}`);
        continue;
      }
      if (reply.status !== 200) { findings.push(`${label}: got ${reply.status} ${reply.text.slice(0, 120)}`); continue; }
      const page = reply.body as unknown as PageBody;
      const errors = commitmentContractErrors("CommitmentRecordView", reply.body);
      if (errors.length > 0) findings.push(`${label}: not the contract's shape: ${errors[0]}`);
      if (page.dueState !== key.dueState) findings.push(`${label}: dueState ${page.dueState}, key ${key.dueState}`);
      // CR-F021-13: F-016's `hasHiddenLinks` takes a commitment, so "none" and "hidden" are told apart as the key does.
      if (page.madeTo.state !== key.madeTo!.state) findings.push(`${label}: madeTo ${page.madeTo.state}, key ${key.madeTo!.state}`);
      if (key.madeTo!.state === "named" && (page.madeTo.person?.id !== key.madeTo!.personId || page.madeTo.more !== key.madeTo!.more)) {
        findings.push(`${label}: madeTo names ${page.madeTo.person?.id} and ${page.madeTo.more} more, key ${key.madeTo!.personId} and ${key.madeTo!.more}`);
      }
      if (page.counts.people !== key.counts!.people || page.counts.people !== page.people.length) findings.push(`${label}: people count ${page.counts.people} (list ${page.people.length}), key ${key.counts!.people}`);
      if (page.counts.history !== key.counts!.history || page.counts.history !== page.history.length) findings.push(`${label}: history count ${page.counts.history} (list ${page.history.length}), key ${key.counts!.history}`);
      const same = (got: string[], wanted: string[]) => JSON.stringify([...got].sort()) === JSON.stringify([...wanted].sort());
      if (!same(page.consulted.map((one) => one.id), key.consultedShown!.map(hubUserOf))) findings.push(`${label}: consulted differs from the key`);
      if (!same(page.informed.map((one) => one.id), key.informedShown!.map(hubUserOf))) findings.push(`${label}: informed differs from the key`);
      if ((page.source !== null) !== key.sourceShown) findings.push(`${label}: source ${page.source === null ? "null" : "shown"}, key ${key.sourceShown}`);
      if (JSON.stringify(page.maskedFields) !== JSON.stringify(key.maskedFields)) findings.push(`${label}: maskedFields ${JSON.stringify(page.maskedFields)}, key ${JSON.stringify(key.maskedFields)}`);
      if (!same([...new Set(page.history.map((line) => line.field))], key.historyFields!)) findings.push(`${label}: history fields differ from the key`);
    }
    // Grouped by what differs, so a shared cause reads as one line.
    const kinds = new Map<string, string[]>();
    for (const finding of findings) kinds.set(finding.replace(/^\S+ as \S+: /, "").replace(/[0-9a-f-]{36}|\d+/g, "#").slice(0, 70), [...(kinds.get(finding.replace(/^\S+ as \S+: /, "").replace(/[0-9a-f-]{36}|\d+/g, "#").slice(0, 70)) ?? []), finding]);
    expect([...kinds].map(([kind, list]) => `${list.length} x ${kind} e.g. ${list[0]}`)).toEqual([]);
  }, 300_000);

  it("fr_024 a commitment with no external link says none, and one with a link the user may not read says hidden", async () => {
    const entries = commitmentKey().entries.filter((entry) => (entry.page as unknown as KeyPage | undefined)?.opens === true);
    const wanting = (state: string) => entries.filter((entry) => (entry.page as unknown as KeyPage).madeTo?.state === state);
    // The key has both answers, or this test would pass for any page.
    expect(wanting("none").length).toBeGreaterThan(0);
    expect(wanting("hidden").length).toBeGreaterThan(0);
    for (const entry of [...wanting("none").slice(0, 6), ...wanting("hidden").slice(0, 6)]) {
      const page = (await open(entry.seededUser, entry.caseId)).body as unknown as PageBody;
      const wanted = (entry.page as unknown as KeyPage).madeTo!.state;
      expect(page.madeTo.state, `${entry.caseId} as ${entry.seededUser.slice(-6)}`).toBe(wanted);
      // "None recorded" and "Hidden" name no one.
      expect(page.madeTo.person).toBeUndefined();
    }
  }, 60_000);

  it("fr_023 a commitment that does not exist is 404 with the body of a hidden one", async () => {
    const token = await system.tokenFor(users().lead);
    const missing = await commitmentDoors.get(system, token, "5eed0005-0000-4000-8000-00000000ffff");
    expect(missing.status, missing.text).toBe(404);
    const hidden = commitmentLayout().commitments.find((one) => one.scope === "retail-facing" && one.removal === null)!;
    const noAccess = await commitmentDoors.get(system, await system.tokenFor(users().internalNetwork), hidden.id);
    expect(noAccess.status, noAccess.text).toBe(404);
    expect(noAccess.body.type).toBe(missing.body.type);
    expect(noAccess.body.title).toBe(missing.body.title);
    expect(noAccess.text).not.toContain(hidden.title);
  });

  it("fr_028 COM-HIDDEN-SOURCE opens with source null, and the hidden interaction is named nowhere in the reply", async () => {
    const one = laidCommitment("COM-HIDDEN-SOURCE");
    // The users the key says open the commitment but not its source interaction.
    const blind = commitmentKey().entries.filter((entry) => entry.caseId === "COM-HIDDEN-SOURCE" && (entry.page as unknown as KeyPage).opens && (entry.page as unknown as KeyPage).sourceShown === false);
    expect(blind.length).toBeGreaterThan(0);
    for (const entry of blind) {
      const reply = await open(entry.seededUser, "COM-HIDDEN-SOURCE");
      expect(reply.status, reply.text).toBe(200);
      expect((reply.body as unknown as PageBody).source).toBeNull();
      expect(reply.text).not.toContain(String(one.sourceInteractionId));
    }
  });

  it("fr_023 counts are the lengths of the lists returned and no other number", async () => {
    const reply = await open(users().lead, "COM-RACI");
    expect(reply.status, reply.text).toBe(200);
    const page = reply.body as unknown as PageBody;
    expect(page.counts).toEqual({ people: page.people.length, history: page.history.length });
  });

  it("fr_025 a removed commitment opens for a user who may open it, with removal set", async () => {
    const reply = await open(users().lead, "COM-SOFTDEL");
    expect(reply.status, reply.text).toBe(200);
    expect((reply.body as unknown as PageBody).removal).toBe("soft-deleted");
  });
});
