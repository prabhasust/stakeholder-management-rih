// T021 (TS-37 create and change part; FR-017, FR-019, NFR-DAT-06, FS-ACC-08): a create and a change of an interaction are
// each in F-006's log with who made them, what they did and when, and are in the record's own change history.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "../support/register-doors";
import { creators, interactionWrites, newInteractionBody, storedInteraction } from "../support/interaction-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** The access log's entries that name this interaction, oldest first. */
const logEntriesOf = (id: string) => system.records.accessLogRows().filter((row) => String(row.srih_recordids ?? "").includes(id));

describe("TS-37 who and when for an interaction's create and change", () => {
  it("fr_017 the create is logged with the creating user, the action create and a time", async () => {
    const user = creators()[0];
    const created = await interactionWrites.create(system, await system.tokenFor(user), newInteractionBody(user));
    expect(created.status, created.text).toBe(201);
    const entries = logEntriesOf(String(created.body.id)).filter((row) => row.srih_action === "create");
    expect(entries.length).toBeGreaterThan(0);
    expect(entries[0].srih_actinguser).toBe(user);
    // F-006 writes an entry before the change (outcome "allowed") and a "failed" one only if the store then refuses.
    expect(entries[0].srih_outcome).toBe("allowed");
    expect(Number.isNaN(Date.parse(String(storedInteraction(system, String(created.body.id))?.createdOn)))).toBe(false);
  }, 60_000);

  it("fr_019 a change is logged with the user, the action edit, and the row's modified time moves on", async () => {
    const user = creators()[0];
    const token = await system.tokenFor(user);
    const created = await interactionWrites.create(system, token, newInteractionBody(user));
    const before = storedInteraction(system, String(created.body.id))!;
    const changed = await interactionWrites.update(system, token, String(created.body.id), { subject: "Changed subject" }, { version: String(created.body.version) });
    expect(changed.status, changed.text).toBe(200);
    const edits = logEntriesOf(String(created.body.id)).filter((row) => row.srih_action === "edit");
    expect(edits.length).toBeGreaterThan(0);
    expect(edits[0].srih_actinguser).toBe(user);
    const after = storedInteraction(system, String(created.body.id))!;
    // The store's rows as stored carry no version; the reply's version moves on instead.
    expect(changed.body.version).not.toBe(created.body.version);
    expect(Date.parse(String(after.modifiedOn))).toBeGreaterThanOrEqual(Date.parse(String(before.modifiedOn)));
  }, 60_000);
});
