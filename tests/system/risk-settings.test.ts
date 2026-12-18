// F-023 T035 (TS-06, TS-13 settings part; FR-004, FR-023, FS-ADM-01): the matrix and the escalation contact lists.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { laidRisk, riskContractErrors, riskDoors, riskLayout } from "../support/risk-doors";
import { pageOf, storedState, users } from "../support/risk-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const matrixVersion = async (token: string) => String((await riskDoors.settings(system, token)).body.matrixVersion);
const putMatrix = async (user: string, matrix: unknown, version?: string) => {
  const token = await system.tokenFor(user);
  return riskDoors.change(system, token, "PUT", "/settings/matrix", matrix, { version: version ?? await matrixVersion(token) });
};
const putContacts = async (user: string, level: string, contacts: unknown, version: string) =>
  riskDoors.change(system, await system.tokenFor(user), "PUT", `/settings/escalation-contacts/${level}`, { contacts }, { version });
const contactsOf = async (level: string) => (await riskDoors.contacts(system, await system.tokenFor(users().admin), level)).body as {
  level: string; contacts: Array<{ id: string }>; version: string | null;
};
/** RSK-2-n sits in one cell of the matrix, so its band shows what the matrix says of that cell. */
const readAsLead = async (riskId: string) => pageOf(system, await system.tokenFor(users().lead), riskId);
const riskIn = (likelihood: number, consequence: number) =>
  riskLayout().risks.find((risk) => risk.likelihood === likelihood && risk.consequence === consequence && risk.scope === "network" && !risk.archived)!;
const ratings = () => system.records.readRows("srih_risks").map((row) => [row.srih_riskid, row.srih_rating]);

describe("T035 the risk matrix (FR-004)", () => {
  it("fr_004 a changed matrix shows on the next read, and no rating changes", async () => {
    const { synthetic, "cell-moved": moved } = riskLayout().matrices;
    const changed = moved.cells.find((cell, index) => cell.band !== synthetic.cells[index].band)!;
    const risk = riskIn(changed.likelihood, changed.consequence);
    const before = ratings();
    const reply = await putMatrix(users().admin, moved);
    expect(reply.status, reply.text).toBe(200);
    expect(riskContractErrors("RiskSettingsView", reply.body)).toEqual([]);
    expect(reply.body.matrix).toEqual(moved);
    expect((await readAsLead(risk.id)).band?.id).toBe(changed.band);
    expect(ratings()).toEqual(before);
  });

  it("fr_004 a band without a colour level is refused and the old matrix kept", async () => {
    const before = storedState(system);
    const reply = await putMatrix(users().admin, riskLayout().matrices["band-without-level"]);
    expect([reply.status, reply.body.field], reply.text).toEqual([400, "bands"]);
    expect(storedState(system)).toBe(before);
  });

  it("fr_004 an unset cell gives no band", async () => {
    const unset = riskLayout().matrices["cell-unset"];
    const cell = unset.cells.find((candidate) => candidate.band === null)!;
    expect((await putMatrix(users().admin, unset)).status).toBe(200);
    expect((await readAsLead(riskIn(cell.likelihood, cell.consequence).id)).band).toBeNull();
  });

  it("fr_004 with no matrix row every band is empty, and the first write uses If-Match: new", async () => {
    const row = system.records.readRows("srih_settings").find((setting) => setting.srih_key === "risks.matrix")!;
    // No door deletes a setting, so the test removes the row from the mock, as in a new environment.
    system.records.removeRow("srih_settings", String(row.srih_settingid));
    const admin = await system.tokenFor(users().admin);
    expect((await riskDoors.settings(system, admin)).body).toMatchObject({ matrix: null, matrixVersion: null });
    expect((await readAsLead(laidRisk("RSK-READY").id)).band).toBeNull();
    const created = await putMatrix(users().admin, riskLayout().matrices.synthetic, "new");
    expect(created.status, created.text).toBe(200);
    expect(created.body.matrix).toEqual(riskLayout().matrices.synthetic);
    const again = await putMatrix(users().admin, riskLayout().matrices.synthetic, "new");
    expect([again.status, again.body.type]).toEqual([412, "urn:srih:problem:conflict"]);
  });

  it("fs_adm_01 only the hub administrator changes the matrix", async () => {
    for (const profile of ["lead", "steward", "execFull", "engagerOwner"]) {
      const token = await system.tokenFor(users()[profile]);
      const before = storedState(system);
      const reply = await riskDoors.change(system, token, "PUT", "/settings/matrix", riskLayout().matrices["cell-moved"], { version: await matrixVersion(token) });
      expect(reply.status, `${profile}: ${reply.text}`).toBe(403);
      expect(storedState(system)).toBe(before);
    }
  });
});

describe("T035 the escalation contact lists (FR-023)", () => {
  it("fr_023 the administrator reads each list as hub users with its version", async () => {
    for (const level of ["elt", "board"] as const) {
      const list = await contactsOf(level);
      expect(riskContractErrors("EscalationContactsView", list)).toEqual([]);
      expect(list.contacts.map((contact) => contact.id)).toEqual(riskLayout().contacts[level]);
      expect(typeof list.version).toBe("string");
    }
  });

  it("fr_023 a changed list is stored; a non-hub user is refused and nothing changes", async () => {
    const { version } = await contactsOf("elt");
    const changed = await putContacts(users().admin, "elt", [users().lead], version!);
    expect(changed.status, changed.text).toBe(200);
    expect((changed.body.contacts as Array<{ id: string }>).map((contact) => contact.id)).toEqual([users().lead]);
    const before = storedState(system);
    const refused = await putContacts(users().admin, "elt", ["1f0f0000-0000-4000-8000-000000000035"], String(changed.body.version));
    expect([refused.status, refused.body.field], refused.text).toEqual([400, "contacts"]);
    const stale = await putContacts(users().admin, "elt", [], version!);
    expect(stale.status).toBe(412);
    expect(storedState(system)).toBe(before);
  });

  it("fr_023 only the hub administrator reads or changes the lists", async () => {
    const { version } = await contactsOf("board");
    for (const profile of ["lead", "steward", "execFull"]) {
      const token = await system.tokenFor(users()[profile]);
      const read = await riskDoors.contacts(system, token, "board");
      expect(read.status, profile).toBe(403);
      expect(read.text).not.toContain(riskLayout().contacts.board[0]);
      expect((await putContacts(users()[profile], "board", [], version!)).status, profile).toBe(403);
    }
  });

  it("fr_023 a level other than elt and board is refused", async () => {
    const reply = await riskDoors.contacts(system, await system.tokenFor(users().admin), "minister");
    expect([reply.status, reply.body.field]).toEqual([400, "level"]);
  });
});
