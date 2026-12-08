// F-023 T033 (TS-05, TS-07, TS-08; FR-001, FR-002, FR-003, FR-005, FS-RSK-01, FS-ACC-01, FS-ACC-02, NFR-DAT-06,
// NFR-SEC-D03, SIM-CON-04, BI-01): `createRisk` and `updateRisk` through the started system.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { entriesFor, laidRisk, riskContractErrors, riskDoors, riskLayout } from "../support/risk-doors";
import { newRiskBody, pageOf, storedState, users, versionOfRisk } from "../support/risk-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const create = async (user: string, body: unknown, key?: string) => riskDoors.change(system, await system.tokenFor(user), "POST", "", body, { key });
const update = async (user: string, riskId: string, body: unknown, version?: string) => {
  const token = await system.tokenFor(user);
  return riskDoors.change(system, token, "PATCH", `/${riskId}`, body, { version: version ?? await versionOfRisk(system, token, riskId) });
};
const riskCount = () => system.records.readRows("srih_risks").length;

/** The synthetic matrix's band id of a cell. */
const bandOfCell = (likelihood: number, consequence: number) =>
  riskLayout().matrices.synthetic.cells.find((cell) => cell.likelihood === likelihood && cell.consequence === consequence)!.band;

describe("T033 creating a risk (FR-001 to FR-003)", () => {
  it("fr_001 a new risk is open, owned, placed in the chosen team and level, and rated by the store", async () => {
    const reply = await create(users().lead, newRiskBody({ likelihood: 4, consequence: 5, scope: "retail-facing", sensitivity: "sensitive" }));
    expect(reply.status, reply.text).toBe(201);
    expect(riskContractErrors("RiskRecordView", reply.body)).toEqual([]);
    expect(reply.body).toMatchObject({
      title: newRiskBody().title, likelihood: 4, consequence: 5, rating: 20, status: "open", sensitivity: "sensitive",
      archived: false, escalation: null, description: null, actions: null,
    });
    expect((reply.body.owner as { id: string }).id).toBe(users().lead);
    expect((reply.body.band as { id: string }).id).toBe(bandOfCell(4, 5));
    // The team is never returned; who can open the risk shows where it was placed.
    expect(reply.text).not.toContain("retail-facing");
    const readers = [await system.tokenFor(users().retailOwner), await system.tokenFor(users().engagerOwner)];
    const statuses = await Promise.all(readers.map(async (token) => (await riskDoors.get(system, token, String(reply.body.id))).status));
    expect(statuses).toEqual([200, 404]);
  });

  it("fs_acc_02 who may create follows F-006: the key's outcomes, and a refusal writes nothing", async () => {
    const asked = [
      { user: users().lead, body: newRiskBody(), status: 201 },
      { user: users().steward, body: newRiskBody({ owner: users().steward }), status: 201 },
      { user: users().engagerOwner, body: newRiskBody({ owner: users().engagerOwner }), status: 201 },
      // An Engager may create only a risk they own.
      { user: users().engagerOwner, body: newRiskBody({ owner: users().lead }), status: 403 },
      { user: users().execFull, body: newRiskBody(), status: 403 },
      { user: users().approver, body: newRiskBody(), status: 403 },
      { user: users().admin, body: newRiskBody(), status: 403 },
      // A team the user is not in, and a level above their clearance.
      { user: users().engagerOwner, body: newRiskBody({ owner: users().engagerOwner, scope: "retail-facing" }), status: 403 },
      { user: users().engagerGeneral, body: newRiskBody({ owner: users().engagerGeneral, sensitivity: "restricted" }), status: 403 },
    ];
    for (const [index, { user, body, status }] of asked.entries()) {
      const before = storedState(system);
      const reply = await create(user, body);
      expect(reply.status, `case ${index}: ${reply.text}`).toBe(status);
      if (status === 403) expect(storedState(system), `case ${index} wrote`).toBe(before);
    }
  });

  it("fs_rsk_01 an invalid or missing value is refused naming the field, and nothing is saved", async () => {
    const retired = riskLayout().categories.find((category) => category.parentId !== null && !category.active)!.id;
    const without = (field: string) => Object.fromEntries(Object.entries(newRiskBody()).filter(([name]) => name !== field));
    const cases: Array<[unknown, string]> = [
      [newRiskBody({ likelihood: 0 }), "likelihood"], [newRiskBody({ likelihood: 6 }), "likelihood"],
      [newRiskBody({ consequence: 0 }), "consequence"], [newRiskBody({ consequence: 2.5 }), "consequence"],
      [newRiskBody({ title: "" }), "title"], [newRiskBody({ title: "   " }), "title"], [newRiskBody({ title: "x".repeat(201) }), "title"],
      [newRiskBody({ description: "x".repeat(4001) }), "description"], [newRiskBody({ actions: 7 }), "actions"],
      [newRiskBody({ category: randomUUID() }), "category"], [newRiskBody({ category: retired }), "category"],
      [newRiskBody({ scope: "everywhere" }), "scope"], [newRiskBody({ sensitivity: "secret" }), "sensitivity"],
      [newRiskBody({ owner: "me" }), "owner"], [newRiskBody({ rating: 4 }), "rating"], [newRiskBody({ status: "closed" }), "status"],
      ...["title", "category", "likelihood", "consequence", "owner", "scope", "sensitivity"].map((field): [unknown, string] => [without(field), field]),
    ];
    const before = riskCount();
    for (const [body, field] of cases) {
      const reply = await create(users().lead, body);
      expect([reply.status, reply.body.field], `${field}: ${reply.text}`).toEqual([400, field]);
    }
    expect(riskCount()).toBe(before);
  });

  it("sim_con_04 the same idempotency key makes one risk", async () => {
    const key = randomUUID();
    const before = riskCount();
    const first = await create(users().lead, newRiskBody(), key);
    const second = await create(users().lead, newRiskBody(), key);
    expect([first.status, second.status]).toEqual([201, 201]);
    expect(second.body.id).toBe(first.body.id);
    expect(riskCount()).toBe(before + 1);
  });
});

describe("T033 changing a risk (FR-003, FR-005)", () => {
  const ready = () => laidRisk("RSK-READY");

  it("fr_003 changing only likelihood, then only consequence, gives the new rating and band in the reply", async () => {
    const first = await update(users().engagerOwner, ready().id, { likelihood: 5 });
    expect(first.status, first.text).toBe(200);
    expect(riskContractErrors("RiskRecordView", first.body)).toEqual([]);
    expect([first.body.rating, (first.body.band as { id: string }).id]).toEqual([5 * ready().consequence, bandOfCell(5, ready().consequence)]);
    const second = await update(users().engagerOwner, ready().id, { consequence: 1 }, String(first.body.version));
    expect([second.body.rating, (second.body.band as { id: string }).id]).toEqual([5, bandOfCell(5, 1)]);
  });

  it("fr_005 the key's edit outcomes hold, and a refused edit writes nothing", async () => {
    let checked = 0;
    for (const entry of entriesFor("RSK-READY", "RSK-OWN", "RSK-ARCHIVED", "RSK-SOFTDEL")) {
      const riskId = (entry.page as { riskId?: string }).riskId;
      for (const outcome of entry.outcomes.filter((candidate) => candidate.attempt === "update")) {
        if (riskId === undefined) continue;
        system.records.reset();
        const token = await system.tokenFor(entry.seededUser);
        // A user who may not open the risk has no version of it; any value shows the door refuses before using it.
        const page = await riskDoors.get(system, token, riskId);
        const before = storedState(system);
        const reply = await riskDoors.change(system, token, "PATCH", `/${riskId}`, { actions: "Changed by a test." }, { version: String(page.body?.version ?? "1") });
        const expected = outcome.allowed ? 200 : outcome.refusal === "not_found" ? 404 : outcome.refusal === "risk_archived" ? 400 : 403;
        expect(reply.status, `${entry.caseId} ${entry.seededUser}: ${reply.text}`).toBe(expected);
        if (!outcome.allowed) expect(storedState(system)).toBe(before);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(20);
  }, 120_000);

  it("fr_001 only the six editable fields are accepted, at least one", async () => {
    for (const [body, field] of [[{}, "body"], [{ rating: 1 }, "rating"], [{ owner: users().lead }, "owner"], [{ status: "closed" }, "status"], [{ title: "" }, "title"], [{ likelihood: 9 }, "likelihood"]] as const) {
      const reply = await update(users().lead, ready().id, body);
      expect([reply.status, reply.body.field], `${field}: ${reply.text}`).toEqual([400, field]);
    }
  });

  it("fr_005 an old category stays on a risk that is edited, but cannot be chosen again", async () => {
    const old = laidRisk("RSK-RETIRED-CAT");
    const kept = await update(users().lead, old.id, { actions: "Still under the old program." });
    expect(kept.status, kept.text).toBe(200);
    expect((kept.body.category as { retired: boolean }).retired).toBe(true);
    const chosen = await update(users().lead, ready().id, { category: old.categoryId });
    expect([chosen.status, chosen.body.field]).toEqual([400, "category"]);
  });

  it("nfr_dat_06 a stale If-Match is 412 and the other change is kept", async () => {
    const token = await system.tokenFor(users().lead);
    const version = await versionOfRisk(system, token, ready().id);
    expect((await update(users().lead, ready().id, { actions: "First." }, version)).status).toBe(200);
    const late = await update(users().lead, ready().id, { actions: "Second." }, version);
    expect([late.status, late.body.type]).toEqual([412, "urn:srih:problem:conflict"]);
    expect((await pageOf(system, token, ready().id)).actions).toBe("First.");
  });

  it("nfr_sec_d03 a repeat by a user who has since lost the right is refused", async () => {
    const token = await system.tokenFor(users().engagerOwner);
    const version = await versionOfRisk(system, token, ready().id);
    const key = randomUUID();
    const send = () => riskDoors.change(system, token, "PATCH", `/${ready().id}`, { actions: "Once." }, { version, key });
    expect((await send()).status).toBe(200);
    system.records.changeUserAccess(users().engagerOwner, { scopes: [] });
    const repeat = await send();
    expect([403, 404], repeat.text).toContain(repeat.status);
  });
});
