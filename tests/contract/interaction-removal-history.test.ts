// F-016 T034 (TS-37 removal part; FR-014, FR-035 "audited", NFR-DAT-01, BRU-10, ADR-F016-05): a removal and a restore are each
// in F-006's access log with who did them, what they did (the log word for the delete right is "archive") and when, and the row itself says which kind removed it
// and when, and says nothing once restored. The kind is the record of the acting role: no separate role field is stored.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "../support/register-doors";
import { creators, interactionWrites, newInteractionBody, storedInteraction, storedVersionOf } from "../support/interaction-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const logEntriesOf = (id: string) => system.records.accessLogRows().filter((row) => String(row.srih_recordids ?? "").includes(id));
const lead = () => seededUsers().find((user) => user.roles.includes("se_lead") && user.scopes.includes("network"))!.hubUserId;

describe("TS-37 who and when for a removal and a restore", () => {
  it("fr_035 a removal and a restore are each logged with the acting user, the right asked for and a time, and the kind is on the row", async () => {
    const owner = creators().find((candidate) => seededUsers().find((user) => user.hubUserId === candidate)!.scopes.includes("network"))!;
    const ownerToken = await system.tokenFor(owner);
    const created = await interactionWrites.create(system, ownerToken, newInteractionBody(owner));
    const id = String(created.body.id);
    expect((await interactionWrites.confirm(system, ownerToken, id, { version: String(created.body.version) })).status).toBe(200);

    const actor = lead();
    const token = await system.tokenFor(actor);
    const removed = await interactionWrites.remove(system, token, id, { removal: "soft-deleted" }, { version: storedVersionOf(system, id) });
    expect(removed.status, removed.text).toBe(200);
    const afterRemoval = storedInteraction(system, id)!;
    expect([afterRemoval.state, afterRemoval.removal]).toEqual(["archived", "soft-deleted"]);
    expect(Number.isNaN(Date.parse(String(afterRemoval.modifiedOn)))).toBe(false);

    // F-006's log words the `delete` right as "archive" (access-logging-steps.ts LOG_ACTION).
    const removals = logEntriesOf(id).filter((row) => row.srih_action === "archive");
    expect(removals.length).toBeGreaterThan(0);
    expect(removals[0].srih_actinguser).toBe(actor);
    expect(removals[0].srih_outcome).toBe("allowed");
    expect(Number.isNaN(Date.parse(String(removals[0].createdon ?? removals[0].srih_occurredat ?? "now")))).toBe(false);

    const restored = await interactionWrites.restore(system, token, id, { version: storedVersionOf(system, id) });
    expect(restored.status, restored.text).toBe(200);
    const afterRestore = storedInteraction(system, id)!;
    expect([afterRestore.state, afterRestore.removal ?? null]).toEqual(["active", null]);
    const deletes = logEntriesOf(id).filter((row) => row.srih_action === "archive" && row.srih_actinguser === actor);
    // One entry for the removal and one for the restore, each before its change.
    expect(deletes.length).toBeGreaterThanOrEqual(2);
  }, 120_000);

  it("fr_014 no F-016 door returns change history", async () => {
    const owner = creators()[0];
    const token = await system.tokenFor(owner);
    const created = await interactionWrites.create(system, token, newInteractionBody(owner));
    const page = await interactionWrites.get(system, token, String(created.body.id));
    expect(Object.keys(page.body)).not.toContain("history");
    expect(JSON.stringify(page.body)).not.toMatch(/changeHistory|modifiedBy|auditTrail/i);
  }, 60_000);
});
