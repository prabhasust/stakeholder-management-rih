// F-031 T139 (FR-010, NFR-UX-10; owner ruling at convergence): the Data quality list takes F-015's role lens. A caller sees:
// - a role of the wrong side, or an id that is no role, is 400 naming the parameter, with no record read first;
// - a lens keeps the issues and positions that hold the role through a link, and leaves people and organisations as listed;
// - a cursor of one lens is refused (400 cursor) with another;
// - the steward role step is first: anyone who may not edit any is refused 403 even with a lens.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { keyUser } from "../support/data-quality-key";
import { lensOfChoice } from "../support/role-lens-ids";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const list = async (alias: string, query: string): Promise<DoorReply> =>
  callBackend(system, await system.tokenFor(keyUser(alias)), "GET", `/api/v1/data-quality/lists/no-steward${query}`);

describe("TS-04 the Data quality list takes the role lens (FR-010)", () => {
  it("fr_010 a role of the wrong side is 400 naming internalRole, and an id that is no role is 400 naming externalRole", async () => {
    const owner = lensOfChoice({ externalRole: "Owner" }).externalRole!;
    const wrongSide = await list("networkSteward", `?internalRole=${owner}`);
    expect([wrongSide.status, wrongSide.body.field]).toEqual([400, "internalRole"]);
    const noRole = await list("networkSteward", "?externalRole=7b1e0f0e-0000-4000-8000-000000000000");
    expect([noRole.status, noRole.body.field]).toEqual([400, "externalRole"]);
  });

  it("fr_010 a lens keeps issues and positions that hold the role, and leaves every person and organisation as the list gave them", async () => {
    const owner = lensOfChoice({ externalRole: "Owner" });
    const plain = await list("leadA", "?pageSize=100");
    const lensed = await list("leadA", `?pageSize=100&externalRole=${owner.externalRole}`);
    expect(plain.status).toBe(200);
    expect(lensed.status, lensed.text).toBe(200);
    const typeOf = (item: Record<string, unknown>) => String(item.recordType);
    const kept = (reply: DoorReply, type: string) => (reply.body.items as Array<Record<string, unknown>>).filter((item) => typeOf(item) === type).length;
    for (const type of ["person", "organisation"]) expect(kept(lensed, type), type).toBe(kept(plain, type));
    for (const type of ["issue", "position"]) expect(kept(lensed, type), type).toBeLessThanOrEqual(kept(plain, type));
  });

  it("fr_010 a cursor of one lens is 400 with another", async () => {
    const owner = lensOfChoice({ externalRole: "Owner" });
    const first = await list("leadA", `?pageSize=1&externalRole=${owner.externalRole}`);
    const cursor = first.body.nextCursor as string | undefined;
    expect(cursor, "more than one item on the list").toBeTruthy();
    const other = await list("leadA", `?pageSize=1&cursor=${encodeURIComponent(cursor!)}`);
    expect([other.status, other.body.field]).toEqual([400, "cursor"]);
  });

  it("fr_010 the role step is first: the hub administrator is 403 even with a lens", async () => {
    const owner = lensOfChoice({ externalRole: "Owner" });
    const reply = await list("hubAdministrator", `?externalRole=${owner.externalRole}`);
    expect(reply.status).toBe(403);
  });
});
