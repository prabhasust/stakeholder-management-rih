// F-016 T034 (TS-37 removal part; FR-014, FR-035 "audited", SC-013, NFR-DAT-01, BRU-10, ADR-F016-05): after a soft
// delete or an archive and its restore made through the hub's doors, the change history itself (CON-08
// `readChangeHistory` as the audit call context) holds who did each step, when, and the state and removal kind before
// and after. The removed interaction stays in the history. No door gives that history out.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { creators, interactionWrites, newInteractionBody, storedVersionOf } from "../support/interaction-writes";
import { sweepProfilePath } from "../support/register-doors";
import { auditedHistoryOf } from "../support/register-owners";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const networkUserWith = (role: string) => seededUsers().find((user) => user.roles.includes(role) && user.scopes.includes("network"))!.hubUserId;
const networkCreator = () => creators().find((candidate) => seededUsers().find((user) => user.hubUserId === candidate)!.scopes.includes("network"))!;

describe("TS-37 who, when and what for a removal and a restore", () => {
  it.each([
    { kind: "soft-deleted", role: "se_lead" },
    { kind: "archived", role: "data_steward" },
  ])("fr_035 a $kind interaction keeps its history, with the removal and the restore by their actor", async ({ kind, role }) => {
    const owner = networkCreator();
    const ownerToken = await system.tokenFor(owner);
    const created = await interactionWrites.create(system, ownerToken, newInteractionBody(owner));
    const id = String(created.body.id);
    expect((await interactionWrites.confirm(system, ownerToken, id, { version: String(created.body.version) })).status).toBe(200);

    const actor = networkUserWith(role);
    const token = await system.tokenFor(actor);
    const removed = await interactionWrites.remove(system, token, id, { removal: kind }, { version: storedVersionOf(system, id) });
    expect(removed.status, removed.text).toBe(200);

    const whileRemoved = await auditedHistoryOf(system, "interaction", id);
    expect(whileRemoved.map((entry) => entry.action)).toEqual(["create", "change", "archive"]);
    const removal = whileRemoved[2];
    expect(removal.by).toBe(actor);
    expect(Number.isNaN(Date.parse(removal.at))).toBe(false);
    expect(removal.changes).toEqual(expect.arrayContaining([
      { field: "state", earlier: "active", new: "archived" },
      { field: "removal", earlier: null, new: kind },
    ]));

    const restored = await interactionWrites.restore(system, token, id, { version: storedVersionOf(system, id) });
    expect(restored.status, restored.text).toBe(200);
    const history = await auditedHistoryOf(system, "interaction", id);
    expect(history.length).toBe(4);
    const restore = history[3];
    expect(restore.by).toBe(actor);
    expect(Date.parse(restore.at)).toBeGreaterThanOrEqual(Date.parse(removal.at));
    expect(restore.changes).toEqual(expect.arrayContaining([
      { field: "state", earlier: "archived", new: "active" },
      { field: "removal", earlier: kind, new: null },
    ]));
  }, 120_000);

  it("fr_014 no F-016 door returns change history", async () => {
    const owner = creators()[0];
    const token = await system.tokenFor(owner);
    const created = await interactionWrites.create(system, token, newInteractionBody(owner));
    const page = await interactionWrites.get(system, token, String(created.body.id));
    expect(page.status, page.text).toBe(200);
    expect(Object.keys(page.body)).not.toContain("history");
    expect(JSON.stringify(page.body)).not.toMatch(/changeHistory|modifiedBy|auditTrail/i);
  }, 60_000);
});
