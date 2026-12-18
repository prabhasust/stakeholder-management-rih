// F-016 T034 (G2 condition 1; TS-03, TS-08; FR-011, FR-035, NFR-RF-01, FS-ACC-03): the restore list, `listRemovedInteractions`.
// - It answers only a holder of the right of the kind asked for (F-006 delete with the condition soft-delete or archive),
//   and only interactions in a scope and level the user holds, and a draft only to its owner. Every other role is 403 and
//   is shown nothing.
// - Each kind's list holds the removed interactions of that kind that the user may open, the newest removal first.
// - A bad query (no kind, an unknown kind, a bad page size) is 400 naming the parameter.
// - It is in the ring-fence probe's door registry (surface `interaction-restore-list`); the probe and the canary sweep
//   call it for every seeded user, and the replies below are what they are told to find nothing in.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { RECORD_DOORS } from "../../mocks/ring-fence-probe/door-registry";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionContractErrors } from "../support/interaction-doors";
import { interactionWrites, keyRemovalCases } from "../support/interaction-writes";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const KINDS = ["soft-deleted", "archived"] as const;
interface Item { id: string; subject: string; removal: string; removedOn: string }

describe("TS-03 the restore list is a probed door (G2 condition 1)", () => {
  it("nfr_rf_01 the ring-fence probe's registry holds listRemovedInteractions", () => {
    expect(RECORD_DOORS).toContain("listRemovedInteractions");
  });
});

describe("TS-08 who the restore list answers (FR-035, FS-ACC-03)", () => {
  it("fr_035 each kind's list is 200 for a holder of that kind's right, a page the contract accepts, and 403 for everyone else", async () => {
    system.records.reset();
    const heldBy: Record<string, string[]> = { "soft-deleted": [], archived: [] };
    for (const user of seededUsers()) {
      const token = await system.tokenFor(user.hubUserId);
      for (const kind of KINDS) {
        const reply = await interactionWrites.listRemoved(system, token, `removal=${kind}&pageSize=100`);
        expect([200, 403], `${user.hubUserId} ${kind}: ${reply.text}`).toContain(reply.status);
        if (reply.status === 200) {
          heldBy[kind].push(user.hubUserId);
          expect(interactionContractErrors("RemovedInteractionPage", reply.body), `${user.hubUserId} ${kind}`).toEqual([]);
          for (const item of reply.body.items as Item[]) expect(item.removal, `${user.hubUserId} ${kind}`).toBe(kind);
        } else {
          expect(reply.body.items, `${user.hubUserId} ${kind} refused body`).toBeUndefined();
        }
      }
    }
    // The pack gives the lead the soft delete and the steward the archive, and nobody holds both.
    expect(heldBy["soft-deleted"].length).toBeGreaterThan(0);
    expect(heldBy.archived.length).toBeGreaterThan(0);
    expect(heldBy["soft-deleted"].filter((id) => heldBy.archived.includes(id))).toEqual([]);
  }, 300_000);

  it("fr_035 a seeded removed interaction is on its kind's list for the user the key lets restore it, and on no other list or user's", async () => {
    system.records.reset();
    // The key's restore-by-the-same-role case (INT-14-3) starts with a restore of each seeded removed interaction: where that
    // is ok the user holds the kind's right and may open the interaction, so it must be on the list of its kind.
    const restores = keyRemovalCases().filter((entry) => entry.caseId === "INT-14-3").flatMap((entry) => entry.steps
      .filter((step) => step.action === "restore")
      .map((step) => ({ user: entry.seededUser, interaction: step.interaction, listed: step.outcome.expect === "ok" })));
    expect(restores.length).toBeGreaterThan(0);
    for (const { user, interaction, listed } of restores) {
      const kind = String(system.records.readRow("srih_interactions", interaction)?.srih_removal);
      const other = kind === "archived" ? "soft-deleted" : "archived";
      const token = await system.tokenFor(user);
      const own = await interactionWrites.listRemoved(system, token, `removal=${kind}&pageSize=100`);
      const ids = own.status === 200 ? (own.body.items as Item[]).map((item) => item.id) : [];
      expect(ids.includes(interaction), `${user} ${kind} list holds ${interaction}: ${own.text}`).toBe(listed);
      // A kind's list never holds an interaction of the other kind.
      const otherList = await interactionWrites.listRemoved(system, token, `removal=${other}&pageSize=100`);
      const otherIds = otherList.status === 200 ? (otherList.body.items as Item[]).map((item) => item.id) : [];
      expect(otherIds, `${user} ${other} list`).not.toContain(interaction);
    }
  }, 300_000);

  it("fr_035 the list is newest removal first, and a page of one is followed to the same entries", async () => {
    system.records.reset();
    const holder = seededUsers().find((user) => user.roles.includes("se_lead") && user.scopes.includes("network"))!.hubUserId;
    const token = await system.tokenFor(holder);
    const all = await interactionWrites.listRemoved(system, token, "removal=soft-deleted&pageSize=100");
    expect(all.status, all.text).toBe(200);
    const items = all.body.items as Item[];
    const dates = items.map((item) => item.removedOn);
    expect([...dates].sort().reverse()).toEqual(dates);
    const paged: string[] = [];
    let cursor: string | undefined;
    for (let pages = 0; pages < 100; pages += 1) {
      const page = await interactionWrites.listRemoved(system, token, `removal=soft-deleted&pageSize=1${cursor === undefined ? "" : `&cursor=${encodeURIComponent(cursor)}`}`);
      expect(page.status, page.text).toBe(200);
      paged.push(...(page.body.items as Item[]).map((item) => item.id));
      cursor = page.body.nextCursor as string | undefined;
      if (cursor === undefined) break;
    }
    expect(paged).toEqual(items.map((item) => item.id));
  }, 120_000);

  it("fr_035 no kind, an unknown kind and a bad page size are 400 naming the parameter", async () => {
    const holder = seededUsers().find((user) => user.roles.includes("se_lead") && user.scopes.includes("network"))!.hubUserId;
    const token = await system.tokenFor(holder);
    for (const [query, field] of [["", "removal"], ["removal=deleted", "removal"], ["removal=archived&pageSize=0", "pageSize"], ["removal=archived&pageSize=101", "pageSize"]] as const) {
      const reply = await interactionWrites.listRemoved(system, token, query);
      expect([reply.status, reply.body.field], query).toEqual([400, field]);
    }
  });
});
