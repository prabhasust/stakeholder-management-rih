// F-023 T025 (TS-04, TS-38; FR-019, FS-ACC-03, FS-ACC-04, NFR-RF-01): what a user may not open never reaches them.
// - A planted phrase on a Retail-facing risk reaches no reply to a Network-only user.
// - A link to a Retail-facing risk gives a Network user the same 404 body as a random id.
// - Totals, cell counts and filter results count only risks the user may open.
// - A link the user may not open never makes a role filter match (T097).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { entriesFor, laidRisk, riskDoors, riskLayout } from "../support/risk-doors";
import { users } from "../support/risk-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const canary = () => riskLayout().plan.canaryPhrase;
/** The test users cleared for Network records only. */
const networkOnly = () => [users().engagerOwner, users().engagerGeneral, users().steward];

/** Every reply a user can get from the read doors, with the widest filters. */
async function everyReadReply(token: string) {
  const wide = { status: "all", includeArchived: true };
  return [
    await riskDoors.list(system, token, { ...wide, pageSize: 100 }),
    await riskDoors.list(system, token, { ...wide, q: "lighthouse register" }),
    await riskDoors.matrix(system, token, wide),
    await riskDoors.escalated(system, token),
    await riskDoors.settings(system, token),
    await riskDoors.get(system, token, laidRisk("RSK-CANARY").id),
  ];
}

describe("TS-04 the risk register keeps to what the user may open (FR-019)", () => {
  it("nfr_rf_01 the planted phrase reaches the Retail-facing owner, so the sweep can find it", async () => {
    const replies = await everyReadReply(await system.tokenFor(users().retailOwner));
    expect(replies.some((reply) => reply.text.includes(canary()))).toBe(true);
  });

  it("fs_acc_03 the planted phrase reaches no Network-only user through any read door", async () => {
    for (const user of networkOnly()) {
      const replies = await everyReadReply(await system.tokenFor(user));
      expect(replies.map((reply) => reply.status).filter((status) => status >= 500)).toEqual([]);
      for (const reply of replies) expect(reply.text, user).not.toContain(canary());
    }
  });

  it("fs_acc_04 a hidden risk and a missing one give the same 404 body", async () => {
    const token = await system.tokenFor(users().engagerOwner);
    const requestId = randomUUID();
    const hidden = await riskDoors.get(system, token, laidRisk("RSK-CANARY").id, requestId);
    const missing = await riskDoors.get(system, token, randomUUID(), requestId);
    expect([hidden.status, missing.status]).toEqual([404, 404]);
    expect(hidden.text).toBe(missing.text);
  });

  it("fr_019 totals and cell counts hold only the risks the user may open", async () => {
    let checked = 0;
    for (const entry of entriesFor("RSK-1")) {
      const token = await system.tokenFor(entry.seededUser);
      const open = entry.register.find((view) => Object.keys(view.filter).length === 0);
      const cells = entry.matrix.find((view) => view.configurationId === "synthetic" && Object.keys(view.filter).length === 0);
      if (open === undefined || cells === undefined) continue;
      expect((await riskDoors.list(system, token, { pageSize: 100 })).body.total, entry.seededUser).toBe(open.total);
      const matrix = (await riskDoors.matrix(system, token)).body as { cells: Array<{ count: number }>; total: number };
      expect(matrix.cells.map((cell) => cell.count), entry.seededUser).toEqual(cells.counts);
      expect(matrix.total, entry.seededUser).toBe(open.total);
      checked += 1;
    }
    expect(checked).toBeGreaterThan(1);
  });

  it("fr_019 filtering by role never matches a risk through a link the user may not open (FR-017)", async () => {
    // The pack's "hidden person" case: the S&E lead cleared to Sensitive may open the risk but not the linked person.
    const risk = laidRisk("RSK-2-1");
    const link = risk.links.find((each) => each.linkCaseId === "hidden-person")!;
    const listedIds = async (user: string) => {
      const reply = await riskDoors.list(system, await system.tokenFor(user), { role: link.roleId, status: "all", pageSize: 100 });
      expect(reply.status, reply.text).toBe(200);
      return (reply.body as { rows: Array<{ id: string }> }).rows.map((row) => row.id);
    };
    const hidden = await system.tokenFor(users().leadSensitive);
    expect((await riskDoors.get(system, hidden, risk.id)).status, "the risk itself is open to them").toBe(200);
    expect(await listedIds(users().lead), "the link does match for a user who may open it").toContain(risk.id);
    expect(await listedIds(users().leadSensitive)).not.toContain(risk.id);
  });

  it("fr_019 filtering by the owner of hidden risks only gives an empty result", async () => {
    const token = await system.tokenFor(users().engagerOwner);
    const reply = await riskDoors.list(system, token, { owner: users().retailOwner, status: "all" });
    expect(reply.status).toBe(200);
    expect([reply.body.total, reply.body.rows]).toEqual([0, []]);
  });
});
