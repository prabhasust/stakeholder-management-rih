// F-023 T047 (TS-11, TS-20, TS-21; FR-006, FR-017, FR-019, FR-020, FS-DM-05, FS-ROL-01, FS-RSK-04): `listRisks` and
// `getRiskMatrix` through the started system, compared with the risk answer key for each seeded user and filter.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { RiskMatrixView, RiskPage } from "../../apps/web/src/features/risks/risk-client";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { riskContractErrors, riskDoors, riskKey, riskLayout } from "../support/risk-doors";
import { removeRoleLensRows } from "../support/f015-role-lens-rows";

let system: StartedSystem;
// The key's filters are several hundred requests from one address, more than the local limit allows (it has its own tests).
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(5_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => system.records.reset());

type Parameters = Record<string, string | number | boolean | undefined>;

async function wholeList(token: string, filter: Parameters): Promise<{ ids: string[]; total: number }> {
  const ids: string[] = [];
  let cursor: string | undefined;
  let total = 0;
  do {
    const reply = await riskDoors.list(system, token, { ...filter, pageSize: 100, cursor });
    expect(reply.status, reply.text).toBe(200);
    expect(riskContractErrors("RiskPage", reply.body)).toEqual([]);
    const page = reply.body as unknown as RiskPage;
    ids.push(...page.rows.map((row) => row.id));
    total = page.total;
    cursor = page.nextCursor;
  } while (cursor !== undefined);
  return { ids, total };
}

async function matrixOf(token: string, filter: Parameters = {}): Promise<RiskMatrixView> {
  const reply = await riskDoors.matrix(system, token, filter);
  expect(reply.status, reply.text).toBe(200);
  expect(riskContractErrors("RiskMatrixView", reply.body)).toEqual([]);
  return reply.body as unknown as RiskMatrixView;
}

/** The counts of a matrix reply in the order the key lists cells. */
const countsInKeyOrder = (view: RiskMatrixView) => riskLayout().matrices.synthetic.cells.map(
  (cell) => view.cells.find((found) => found.likelihood === cell.likelihood && found.consequence === cell.consequence)!.count,
);

async function putMatrix(configurationId: "cell-moved" | "colour-changed" | "cell-unset") {
  const admin = await system.tokenFor(riskLayout().userIds.admin);
  const settings = (await riskDoors.settings(system, admin)).body as { matrixVersion: string };
  const reply = await riskDoors.change(system, admin, "PUT", "/settings/matrix", riskLayout().matrices[configurationId], { version: settings.matrixVersion, key: randomUUID() });
  expect(reply.status, reply.text).toBe(200);
}

describe("T047 the register against the answer key (FR-017, FR-019, FR-020)", () => {
  it("fr_020 every filter of the named, cell and link cases gives the key's ids in order and its total, per user", async () => {
    // F-015 (FR-018) puts role links on two risks this key lists (RL-ROLES-ON-TYPES, RL-SCOPE-SPREAD), so a role filter finds
    // them. The key is of F-023's own links: F-015's rows are taken out of the run first (tests/support/f015-role-lens-rows.ts).
    removeRoleLensRows(system.records);
    const done = new Set<string>();
    for (const entry of riskKey().entries.filter((each) => !each.caseId.startsWith("RSK-1-"))) {
      for (const expected of entry.register) {
        const filter = JSON.stringify([entry.seededUser, expected.filter]);
        if (done.has(filter)) continue;
        done.add(filter);
        const got = await wholeList(await system.tokenFor(entry.seededUser), expected.filter as Parameters);
        expect(got, `${entry.caseId} ${filter}`).toEqual({ ids: expected.ids, total: expected.total });
      }
    }
    expect(done.size).toBeGreaterThan(30);
  }, 120_000);

  it("fr_020 under each matrix setting the 25 counts, bands, colour levels and row bands equal the key", async () => {
    const cases = riskKey().entries.filter((entry) => entry.caseId.startsWith("RSK-1-"));
    for (const configurationId of ["synthetic", "cell-moved", "colour-changed", "cell-unset"] as const) {
      system.records.reset();
      if (configurationId !== "synthetic") await putMatrix(configurationId);
      const configuration = riskKey().matrixConfigurations.find((each) => each.configurationId === configurationId)!;
      const entries = cases.filter((entry) => entry.matrix[0]?.configurationId === configurationId);
      expect(entries.length, configurationId).toBeGreaterThan(0);
      for (const entry of entries) {
        const token = await system.tokenFor(entry.seededUser);
        const view = await matrixOf(token);
        expect(view.cells).toHaveLength(25);
        expect(countsInKeyOrder(view), `${entry.caseId} ${entry.seededUser}`).toEqual(entry.matrix[0].counts);
        for (const cell of configuration.cells) {
          const found = view.cells.find((each) => each.likelihood === cell.likelihood && each.consequence === cell.consequence)!;
          expect([found.band?.id ?? null, found.band?.colourLevel ?? null]).toEqual([cell.bandId, cell.colourLevel]);
        }
        for (const expected of entry.register) {
          expect(await wholeList(token, expected.filter as Parameters), `${entry.caseId} ${JSON.stringify(expected.filter)}`)
            .toEqual({ ids: expected.ids, total: expected.total });
        }
        const rows = (await riskDoors.list(system, token, { pageSize: 100 })).body as unknown as RiskPage;
        for (const row of rows.rows) {
          const cell = configuration.cells.find((each) => each.likelihood === row.likelihood && each.consequence === row.consequence)!;
          expect(row.band?.id ?? null, row.title).toBe(cell.bandId);
        }
      }
    }
  }, 120_000);

  it("fr_006 closed risks are listed only when asked for", async () => {
    const token = await system.tokenFor(riskLayout().userIds.lead);
    const closed = riskLayout().risks.find((each) => each.status === "closed" && !each.archived)!;
    expect((await wholeList(token, {})).ids).not.toContain(closed.id);
    expect((await wholeList(token, { status: "closed" })).ids).toContain(closed.id);
    expect((await wholeList(token, { status: "all" })).ids).toContain(closed.id);
  });

  it("fr_019 a user with no visible open risk gets 25 zeros, and a hidden owner as filter gives an empty page", async () => {
    const token = await system.tokenFor(riskLayout().userIds.lead);
    const none = await matrixOf(token, { owner: randomUUID() });
    expect(none.total).toBe(0);
    expect(none.cells.map((cell) => cell.count)).toEqual(Array(25).fill(0));
    expect(await wholeList(token, { owner: randomUUID() })).toEqual({ ids: [], total: 0 });
  });

  it("fr_020 a parameter outside the contract is refused by name", async () => {
    const token = await system.tokenFor(riskLayout().userIds.lead);
    for (const [parameters, field] of [
      [{ likelihood: 2 }, "consequence"], [{ consequence: 2 }, "likelihood"], [{ q: "a" }, "q"], [{ status: "gone" }, "status"],
      [{ owner: "me" }, "owner"], [{ sort: "title" }, "sort"], [{ pageSize: 101 }, "pageSize"], [{ cursor: "bm90LWEtY3Vyc29y" }, "cursor"],
    ] as Array<[Parameters, string]>) {
      const reply = await riskDoors.list(system, token, parameters);
      expect([reply.status, (reply.body as { field?: string }).field], field).toEqual([400, field]);
    }
    expect((await riskDoors.matrix(system, token, { likelihood: 2 })).status).toBe(400);
  });

  it("fr_020 a page cursor works only with the query it came from", async () => {
    const token = await system.tokenFor(riskLayout().userIds.lead);
    const first = (await riskDoors.list(system, token, { pageSize: 2 })).body as unknown as RiskPage;
    expect(first.rows).toHaveLength(2);
    expect(first.total).toBeGreaterThan(2);
    const second = (await riskDoors.list(system, token, { pageSize: 2, cursor: first.nextCursor })).body as unknown as RiskPage;
    expect(second.rows.map((row) => row.id)).not.toContain(first.rows[0].id);
    expect((await riskDoors.list(system, token, { pageSize: 2, status: "all", cursor: first.nextCursor })).status).toBe(400);
  });
});
