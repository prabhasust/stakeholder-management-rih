// F-033 T036 (TS-08; FR-005, FS-ACC-03, FS-ACC-04, US1-s11): a duplicate match never reveals a record the steward may not open.
// A person row whose only match in the hub is a record the steward may not open is `new`, with no id of that record in any row,
// conflict line or batch reply (raw scan). A control row that names a record the steward may open shows the same path does match,
// so the secrecy result cannot be a test that never matches. Each test counts its cases and fails when the count is 0.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { maySee, rowsOf } from "../support/register-pack";
import { callMigration, checkUntilDone, conflictsOfBatch, networkSteward, rowsOfBatch, stageCsv } from "../helpers/migration-batches";
import { sweepProfilePath } from "../support/register-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const steward = networkSteward();
// The steward is held to the network scope for these tests, so a retail-facing person is a record they may not open.
const NETWORK_ONLY = { ...steward, scopes: ["network"] };
const GENERAL_ONLY = { ...NETWORK_ONLY, clearance: { network: "general" as const } };
const hubContacts = rowsOf("contacts");
const hiddenPeople = hubContacts.filter((contact) => contact.srih_persontype === "external" && !maySee(NETWORK_ONLY, contact));
const openPeople = hubContacts.filter((contact) => contact.srih_persontype === "external" && maySee(NETWORK_ONLY, contact) && String(contact.emailaddress1).includes("gov-sim"));

let system: StartedSystem;
// The loop below makes many calls from one test address, one batch per hidden person; the pack now holds more hidden people
// (F-031 adds some), so the default per-address limit would throttle it. The raised-limit profile is the one the sweeps use.
beforeAll(async () => { system = await startSystem({ outputFolder: undefined, write: () => undefined, profilePath: sweepProfilePath() }); }, 320_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => {
  system.records.reset();
  system.records.changeUserAccess(steward.hubUserId, { scopes: ["network"] });
});

const header = "ContactId,FirstName,LastName,Organisation,Email\n";
const csvRowOf = (key: string, contact: Record<string, unknown>) => {
  const [first, ...rest] = String(contact.fullname).split(" ");
  // The organisation is one the steward may open, so the only thing that can match is the person.
  return `${key},${first},${rest.join(" ")},City and Environment Directorate,${contact.emailaddress1}`;
};

describe("TS-08 a match is never a record the steward may not open", () => {
  it("fs_acc_03 the pack has a person the steward may not open and one they may", () => {
    expect(hiddenPeople.length).toBeGreaterThan(0);
    expect(openPeople.length).toBeGreaterThan(0);
  });

  it("fs_acc_03 a duplicate whose only match is hidden is new, and no reply names, counts or points at the hidden record", async () => {
    let cases = 0;
    for (const hidden of hiddenPeople) {
      system.records.reset();
      system.records.changeUserAccess(steward.hubUserId, { scopes: ["network"] });
      const batchId = await stageCsv(system, steward, "aria-people", "aria-people.csv", `${header}${csvRowOf("ARIA-S-1", hidden)}\n`);
      const progress = await checkUntilDone(system, steward, batchId);
      const { rows, texts } = await rowsOfBatch(system, steward, batchId);
      const conflicts = await conflictsOfBatch(system, steward, batchId);
      const batch = await callMigration(system, steward, "GET", `/batches/${batchId}`);
      expect(rows[0].checkResult).toBe("passed");
      expect(rows[0].matchResult).toEqual({ kind: "new" });
      expect(conflicts.lines).toEqual([]);
      const everything = [...progress.map((reply) => reply.text), ...texts, ...conflicts.texts, batch.text].join("\n");
      expect(everything).not.toContain(String(hidden.contactid));
      expect(everything).not.toMatch(/matches-record|duplicate-ambiguous/);
      cases += 1;
    }
    expect(cases).toBeGreaterThan(0);
  }, 300_000);

  it("fs_acc_03 the same row naming a record the steward may open does match it (control)", async () => {
    const open = openPeople[0];
    const batchId = await stageCsv(system, steward, "aria-people", "aria-people.csv", `${header}${csvRowOf("ARIA-S-2", open)}\n`);
    await checkUntilDone(system, steward, batchId);
    const { rows } = await rowsOfBatch(system, steward, batchId);
    expect(rows[0].matchResult).toMatchObject({ kind: "matches-record", target: open.contactid, reason: "same-work-email" });
  }, 120_000);

  it("fs_acc_04 a match that was open when the row was checked is not shown once the steward's access no longer opens it", async () => {
    // The check ran when the record was open to the steward; their clearance is then lowered and the batch is read again.
    const narrowedOut = hubContacts.find((contact) => contact.srih_persontype === "external" && maySee(NETWORK_ONLY, contact) && !maySee(GENERAL_ONLY, contact));
    expect(narrowedOut, "the pack has a person only a cleared steward may open").toBeDefined();
    const batchId = await stageCsv(system, steward, "aria-people", "aria-people.csv", `${header}${csvRowOf("ARIA-S-3", narrowedOut!)}\n`);
    await checkUntilDone(system, steward, batchId);
    expect((await rowsOfBatch(system, steward, batchId)).rows[0].matchResult?.target).toBe(narrowedOut!.contactid);
    system.records.changeUserAccess(steward.hubUserId, { scopes: ["network"], clearance: { network: "general" } });
    const after = await rowsOfBatch(system, steward, batchId);
    expect(after.rows[0].matchResult).toEqual({ kind: "new" });
    expect(after.texts.join("")).not.toContain(String(narrowedOut!.contactid));
  }, 120_000);
});
