// T051 (FR-026; TS-F009-ELV-07): a UST support administrator's access follows the elevation, not the hour. The rule
// asks F-008's active-elevation check once, with the request's time, and fails closed when the check cannot answer.
import { describe, expect, it, vi } from "vitest";
import type { RoleId } from "../../packages/access-model";
import { supportAccessFor } from "../../services/bff/src/directory-access/support-access";

const ADMIN_ID = "5d0c1a00-0000-4000-8000-00000000e001";
const NOW = new Date("2026-12-04T02:00:00.000Z");
type Check = Parameters<typeof supportAccessFor>[3];

const answering = (answer: Awaited<ReturnType<Check>>) => vi.fn<Check>(async () => answer);

describe("supportAccessFor (port §6)", () => {
  it("FR-026 roles without support_admin: not_support_admin, and the check is never asked", async () => {
    const check = answering({ active: true, scopes: ["network"], levels: ["general"] });
    const roles: RoleId[] = ["engager", "hub_administrator"];
    expect(await supportAccessFor(roles, ADMIN_ID, NOW, check)).toEqual({ kind: "not_support_admin" });
    expect(check).not.toHaveBeenCalled();
  });

  it("FR-026 an active elevation: elevated with exactly its scopes and levels", async () => {
    const check = answering({ active: true, scopes: ["network", "retail-facing"], levels: ["general", "sensitive"] });
    expect(await supportAccessFor(["support_admin"], ADMIN_ID, NOW, check))
      .toEqual({ kind: "elevated", scopes: ["network", "retail-facing"], clearance: ["general", "sensitive"] });
  });

  it("FR-026 no active elevation: refused, elevation_not_active", async () => {
    const check = answering({ active: false, scopes: [], levels: [] });
    expect(await supportAccessFor(["support_admin"], ADMIN_ID, NOW, check)).toEqual({ kind: "refused", reason: "elevation_not_active" });
  });

  it("TS-F009-ELV-07 the check throws: refused, elevation_check_failed (fail closed)", async () => {
    const check = vi.fn<Check>(async () => { throw new Error("store unreachable"); });
    expect(await supportAccessFor(["support_admin"], ADMIN_ID, NOW, check)).toEqual({ kind: "refused", reason: "elevation_check_failed" });
  });

  it("FR-026 the check is asked once per call, for this user, with the given time", async () => {
    const check = answering({ active: true, scopes: ["network"], levels: ["general"] });
    await supportAccessFor(["support_admin", "engager"], ADMIN_ID, NOW, check);
    expect(check).toHaveBeenCalledTimes(1);
    expect(check).toHaveBeenCalledWith(ADMIN_ID, NOW);
  });
});
