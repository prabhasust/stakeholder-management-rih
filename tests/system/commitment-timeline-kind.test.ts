// F-021 T068 part (TS-25; FR-026, FS-INT-04, F-016 TB-01): the `commitment` kind on a person's timeline, through the started system.
// - Open commitments are under "Upcoming and overdue": overdue first, then upcoming, each by due date, oldest first.
// - Done commitments are under "History", newest closed first. Cancelled and removed commitments are not entries.
// - Which commitments a user sees on a person's timeline equals the key's, for each case and seeded user the key names.
// - Each entry names the commitment, its people with the role each holds on it, a status word and the address of its page.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { commitmentDoors, commitmentKey, commitmentLayout } from "../support/commitment-doors";
import { timelinePages } from "../support/interaction-doors";
import { users, versionOfCommitment } from "../support/commitment-writes";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

interface Entry {
  kind: string; id: string; group: "overdue" | "upcoming" | "history"; date: string; subject: string; path: string;
  status: { word: string }; people: Array<{ id: string; roles: Array<{ id: string }> }>;
}

const commitmentEntries = async (user: string, personId: string): Promise<Entry[]> =>
  (await timelinePages(system, await system.tokenFor(user), { recordType: "person", recordId: personId }, 100)).flat().filter((entry) => entry.kind === "commitment") as unknown as Entry[];

describe("T068 commitments on a person's timeline (FR-026)", () => {
  it("fr_026 for each case and user the key names, the groups hold the key's commitments, in due-date order", async () => {
    const findings: string[] = [];
    const entries = commitmentKey().entries.filter((entry) => (entry.registerLists?.timelineEntries.length ?? 0) > 0);
    expect(entries.length).toBeGreaterThan(5);
    const seen = new Set<string>();
    for (const entry of entries) {
      const person = entry.registerLists!.personLists[0].recordId;
      const user = entry.seededUser;
      if (seen.has(`${user}|${person}`)) continue;
      seen.add(`${user}|${person}`);
      const label = `${entry.caseId} on ${person.slice(-4)} as ${user.slice(-6)}`;
      const shown = await commitmentEntries(user, person);
      const idsOf = (group: Entry["group"], list: readonly { recordId: string; group: string }[] | Entry[]) =>
        (list as Array<{ id?: string; recordId?: string; group: string }>).filter((one) => one.group === group).map((one) => one.id ?? one.recordId!).sort();
      const key = entry.registerLists!.timelineEntries;
      for (const group of ["overdue", "upcoming"] as const) {
        if (JSON.stringify(idsOf(group, shown)) !== JSON.stringify(idsOf(group, key))) findings.push(`${label}: ${group} entries differ from the key`);
        const dueDates = shown.filter((one) => one.group === group).map((one) => one.date);
        if (JSON.stringify(dueDates) !== JSON.stringify([...dueDates].sort())) findings.push(`${label}: ${group} is not oldest due first`);
      }
      // The key keeps Cancelled commitments under history; the page does not (UI-02), so they are left out of the comparison.
      const keyHistory = key.filter((one) => one.group === "history").filter((one) => commitmentLayout().commitments.find((laid) => laid.id === one.recordId)?.status !== "cancelled");
      if (JSON.stringify(idsOf("history", shown)) !== JSON.stringify(idsOf("history", keyHistory))) findings.push(`${label}: history entries differ from the key`);
      const closed = shown.filter((one) => one.group === "history").map((one) => one.date);
      if (JSON.stringify(closed) !== JSON.stringify([...closed].sort().reverse())) findings.push(`${label}: history is not newest closed first`);
    }
    expect(findings).toEqual([]);
  }, 300_000);

  it("fr_026 an entry names the commitment, its people with their roles, a status word and its page", async () => {
    const one = commitmentLayout().commitments.find((laid) => laid.removal === null && laid.status === "open" && laid.links.length > 0 && laid.scope === "network")!;
    const link = one.links[0];
    const shown = (await commitmentEntries(users().lead, link.personId)).find((entry) => entry.id === one.id);
    expect(shown, one.caseId).toBeDefined();
    expect(shown!.subject).toBe(one.title);
    expect(shown!.path).toBe(`/my-commitments/${one.id}`);
    expect(["Open", "In progress"]).toContain(shown!.status.word);
    expect(shown!.people.some((person) => person.id === link.personId && person.roles.some((role) => role.id === link.roleId))).toBe(true);
  });

  it("fr_026 a done commitment is under history by when it was closed, and cancelled and removed ones are not entries", async () => {
    // The pack holds no done, cancelled or removed commitment with a linked person, so three open ones are changed here.
    system.records.reset();
    const token = await system.tokenFor(users().lead);
    const open = commitmentLayout().commitments.filter((laid) => laid.removal === null && laid.status === "open" && laid.links.length > 0 && laid.scope === "network");
    expect(open.length, "the pack has three open commitments with a linked person").toBeGreaterThanOrEqual(3);
    const [toClose, toCancel, toRemove] = open;
    const change = async (one: typeof toClose, method: "PUT" | "POST", tail: string, body: unknown) => {
      const reply = await commitmentDoors.change(system, token, method, `/${one.id}${tail}`, body, { version: await versionOfCommitment(system, token, one.id) });
      expect(reply.status, reply.text).toBe(200);
    };
    await change(toClose, "PUT", "/status", { status: "done", closureNote: "Finished." });
    await change(toCancel, "PUT", "/status", { status: "cancelled", closureNote: "Not needed." });
    await change(toRemove, "POST", "/remove", { removal: "soft-deleted" });

    const closed = (await commitmentEntries(users().lead, toClose.links[0].personId)).find((entry) => entry.id === toClose.id);
    expect(closed?.group).toBe("history");
    expect(closed!.status.word).toBe("Done");
    expect(closed!.date.slice(0, 10)).toBe(new Date().toISOString().slice(0, 10));
    for (const gone of [toCancel, toRemove]) {
      for (const link of gone.links) expect((await commitmentEntries(users().lead, link.personId)).map((entry) => entry.id), gone.caseId).not.toContain(gone.id);
    }
    system.records.reset();
  });
});
