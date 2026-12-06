// T003 part E (FR-020, FR-024; CR-F014-01 E, OI-F014-01): CON-08 `listAbove` and `listUnder` walk the organisation
// hierarchy with the store's own `Above` and `Under` operators, as the signed-in user. A level the user may not see
// is left out; nothing says how many were left out; and outside simulated mode both answer `unavailable` without
// calling the store, until OI-F014-01 confirms the real operators. The chain with a hidden middle level is FR-030's
// item (pack 2.6.0), found in the seed by who may see each record, so this part passes from T014.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { API } from "../support/records-mock-client";
import { expectedViewers } from "../support/records-fixtures";
import { seedRowsOf, startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";
import type { SeedRecord } from "../support/records-fixtures";

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

interface HiddenMiddle { viewer: string; top: SeedRecord; middle: SeedRecord; unit: SeedRecord }

function parentOf(record: SeedRecord): string | undefined {
  const parent = record.mockSeedForm._parentaccountid_value;
  return typeof parent === "string" ? parent : undefined;
}

/** A top → middle → unit chain and a seeded user who may see the top and the unit but not the middle. */
function hiddenMiddleChain(): HiddenMiddle {
  const accounts = seedRowsOf("accounts");
  const byId = new Map(accounts.map((record) => [record.mockSeedForm.accountid as string, record]));
  for (const unit of accounts) {
    const middle = byId.get(parentOf(unit) ?? "");
    const top = middle ? byId.get(parentOf(middle) ?? "") : undefined;
    if (!middle || !top) continue;
    const middleViewers = new Set(expectedViewers(middle));
    const topViewers = new Set(expectedViewers(top));
    const viewer = expectedViewers(unit).find((user) => topViewers.has(user) && !middleViewers.has(user));
    if (viewer) return { viewer, top, middle, unit };
  }
  throw new Error("The records seed holds no organisation chain with a hidden middle level (FR-030 item, pack 2.6.0).");
}

const idOf = (record: SeedRecord): string => record.mockSeedForm.accountid as string;

describe("CR-F014-01 E listAbove and listUnder leave out what the user may not see", () => {
  it("fr_020 listAbove from the unit returns the visible top and not the hidden middle", async () => {
    const chain = hiddenMiddleChain();
    const above = await harness.connector.listAbove(harness.as(chain.viewer), "organisation", idOf(chain.unit), ["name", "parentOrganisation"]);
    expect(above.status).toBe("success");
    if (above.status !== "success") return;
    const ids = above.value.records.map((record) => record.id);
    expect(ids).toContain(idOf(chain.top));
    expect(ids).not.toContain(idOf(chain.middle));
    expect(Object.keys(above.value)).toEqual(["records"]);
  });

  it("fr_024 listUnder from the top returns visible descendants only", async () => {
    const chain = hiddenMiddleChain();
    const under = await harness.connector.listUnder(harness.as(chain.viewer), "organisation", idOf(chain.top), { fields: ["name", "parentOrganisation"], pageSize: 100 });
    expect(under.status).toBe("success");
    if (under.status !== "success") return;
    const ids = under.value.records.map((record) => record.id);
    expect(ids).toContain(idOf(chain.unit));
    expect(ids).not.toContain(idOf(chain.middle));
    for (const id of ids) expect(expectedViewers(seedRowsOf("accounts").find((record) => idOf(record) === id) as SeedRecord)).toContain(chain.viewer);
    // Only the records and a cursor: no count, and nothing about what was left out.
    for (const key of Object.keys(under.value)) expect(["records", "nextCursor"]).toContain(key);
  });

  it("fr_020 the records mock's Above and Under replies carry no count", async () => {
    const chain = hiddenMiddleChain();
    for (const operator of ["Above", "Under"]) {
      const start = operator === "Above" ? idOf(chain.unit) : idOf(chain.top);
      const reply = await harness.running.call(chain.viewer, "GET",
        `${API}/accounts?$filter=Microsoft.Dynamics.CRM.${operator}(PropertyName='accountid',PropertyValue='${start}')&$select=accountid,name`);
      expect(reply.status, operator).toBe(200);
      expect(reply.body["@odata.count"], operator).toBeUndefined();
      expect(reply.body.value.map((row: { accountid: string }) => row.accountid), operator).not.toContain(idOf(chain.middle));
    }
  });
});

describe("CR-F014-01 E outside simulated mode the hierarchy queries make no store call", () => {
  it("fr_028 listAbove and listUnder answer unavailable in sandbox and send nothing", async () => {
    const sandbox = await startRegisterStoreHarness({}, { mode: "sandbox" });
    try {
      const anyOrganisation = idOf(seedRowsOf("accounts")[0]);
      const above = await sandbox.connector.listAbove(sandbox.as("SEED-USER-004"), "organisation", anyOrganisation, ["name"]);
      const under = await sandbox.connector.listUnder(sandbox.as("SEED-USER-004"), "organisation", anyOrganisation, { fields: ["name"], pageSize: 10 });
      for (const result of [above, under]) expect(result.status === "failure" && result.error.category).toBe("unavailable");
      expect(sandbox.running.manager.status(sandbox.running.run.runId)?.requestLog ?? []).toHaveLength(0);
    } finally {
      await sandbox.close();
    }
  });
});
