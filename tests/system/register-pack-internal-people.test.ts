// T013 (TS-38; FR-029, DEC-F014-15; data-model section 2): through the started system, one run of the internal-people
// sync on the regenerated identity seed gives exactly one internal person record per hub user account of F-009's
// membership record, matched by `hubUser`, and a second run adds none. The mailbox-only and no-hub-group accounts get
// none, and the disabled leaver has one only if the register answer key says it is in the membership record at pick-up
// (F-031 handles leaving). Passes at T031, when the sync and its `internal-people-sync` job trigger exist.
import { request } from "node:https";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import { sharedJobTriggers } from "../../mocks/scenario-engine/target-map";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { identitySeed, PATHS, readJsonIfThere } from "../support/register-pack";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/**
 * One GET on the records mock as the seeded S&E lead, who may read every scope and level (the store refuses the service
 * identity any record read, constitution P6). Internal people are hub-wide and general, so the lead sees each one.
 */
function getAsService(url: string): Promise<{ value: Array<Record<string, unknown>>; "@odata.nextLink"?: string }> {
  const leadToken = system.recordsMock.run.tokens[resolveSeededUserId("SEED-USER-004")!];
  return new Promise((resolve, reject) => {
    const call = request(url, { ca: system.recordsMock.certificatePem, headers: { authorization: `Bearer ${leadToken}`, accept: "application/json" } }, (reply) => {
      let body = "";
      reply.on("data", (chunk) => { body += chunk; });
      reply.on("end", () => (reply.statusCode === 200 ? resolve(JSON.parse(body)) : reject(new Error(`records mock replied ${reply.statusCode}`))));
    });
    call.on("error", reject);
    call.end();
  });
}

/** The hub user id of every internal person record the store holds. */
async function internalPeopleHubUsers(): Promise<string[]> {
  const found: string[] = [];
  let next: string | undefined = `${system.recordsMock.baseUrl}/api/data/v9.2/contacts?$select=contactid,srih_persontype,_srih_hubuser_value`;
  while (next) {
    const page = await getAsService(next);
    for (const row of page.value) if (row.srih_persontype === "internal") found.push(String(row._srih_hubuser_value));
    next = page["@odata.nextLink"];
  }
  return found;
}

/** Runs the sync once through its job trigger and waits until the store's count stops changing. */
async function runSyncOnce(): Promise<string[]> {
  expect(sharedJobTriggers.trigger("internal-people-sync"), "the internal-people-sync job is registered").toBe(true);
  let last = -1;
  for (let attempt = 0; attempt < 50; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 200));
    const now = await internalPeopleHubUsers();
    if (now.length === last) return now;
    last = now.length;
  }
  return internalPeopleHubUsers();
}

const accountsOf = (kind: string) => identitySeed().records.filter((record) => record.itemKind === "user" && record.accountKind === kind).map((record) => String(record.mockSeedForm.id));

/** Whether the register answer key says the disabled leaver is in the membership record at pick-up (it has an internal-person entry). */
function leaverInMembership(leaverId: string): boolean {
  const key = readJsonIfThere<{ entries: Array<{ internalPerson?: { hubUser: string } }> }>(PATHS.registerKey);
  return (key?.entries ?? []).some((entry) => entry.internalPerson?.hubUser === leaverId);
}

describe("TS-38 the sync gives one internal person per hub user account (FR-029, DEC-F014-15)", () => {
  it("dec_f014_15 one run gives exactly the hub user accounts, one each by hubUser; a second run changes nothing", async () => {
    const first = await runSyncOnce();
    const hubAccounts = accountsOf("hub_user_active");
    const leavers = accountsOf("disabled_leaver").filter(leaverInMembership);
    expect(new Set(first)).toEqual(new Set([...hubAccounts, ...leavers]));
    expect(first).toHaveLength(new Set(first).size);

    const second = await runSyncOnce();
    expect(second).toHaveLength(first.length);
  }, 120_000);

  it("dec_f014_15 the mailbox-only and no-hub-group accounts get no internal person", async () => {
    const people = new Set(await internalPeopleHubUsers());
    for (const id of [...accountsOf("gov_sim_mailbox"), ...accountsOf("no_hub_group")]) expect(people.has(id), id).toBe(false);
  });

  it("dec_f014_15 the disabled leaver has an internal person only if the answer key puts it in the membership record", async () => {
    const people = new Set(await internalPeopleHubUsers());
    for (const id of accountsOf("disabled_leaver")) expect(people.has(id), id).toBe(leaverInMembership(id));
  });
});
