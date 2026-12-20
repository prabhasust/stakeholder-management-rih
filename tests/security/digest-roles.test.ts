// F-031 T077 (FR-016, FS-ACC-10): who gets the weekly digest. A user who holds a business role gets it. The hub administrator, the compliance
// reviewer and the support administrator, alone in their roles, get 403 from the door, with one body that names no record, name or count.
// (The `/digest` page's own refusal in plain words is checked in the browser, tests/e2e/digest-page.spec.ts.)
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import type { StartedSystem } from "../helpers/started-system";
import { expectProblem } from "../support/data-quality-faults";
import { digestOf, startDigestSystem } from "../support/digest-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startDigestSystem(); }, 180_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const BUSINESS_ROLES = ["engager", "relationship_owner", "data_steward", "se_lead", "approver", "executive"];
const ADMIN_ROLES = ["hub_administrator", "compliance_reviewer", "support_admin"];
const holdsBusinessRole = (roles: readonly string[]) => roles.some((role) => BUSINESS_ROLES.includes(role));
const withoutId = (body: Record<string, unknown>) => ({ ...body, requestId: undefined, instance: undefined });

describe("FS-ACC-10 the roles that get the digest (FR-016)", () => {
  it("fs_acc_10 a user with a business role gets the digest, including one who also holds an administrator role", async () => {
    const allowed = seededUsers().filter((user) => holdsBusinessRole(user.roles));
    expect(allowed.length, "the seed holds users with a business role").toBeGreaterThan(3);
    for (const user of allowed) {
      const reply = await digestOf(system, await system.tokenFor(user.hubUserId));
      expect(reply.status, `${user.roles.join("+")}: ${reply.text}`).toBe(200);
    }
  }, 300_000);

  it("fs_acc_10 the hub administrator, compliance reviewer and support administrator, alone in their roles, get one 403 that names nothing", async () => {
    const alone = seededUsers().filter((user) => user.roles.length > 0 && user.roles.every((role) => ADMIN_ROLES.includes(role)));
    for (const role of ADMIN_ROLES) expect(alone.some((user) => user.roles.includes(role)), `the seed holds ${role} alone`).toBe(true);
    const bodies = new Set<string>();
    for (const user of alone) {
      const reply = await digestOf(system, await system.tokenFor(user.hubUserId));
      expectProblem(reply, 403, ["not_allowed", "action_not_allowed"], user.roles.join("+"));
      expect(reply.text).not.toMatch(/"(whatChanged|whatIsOverdue|whatIsNext|total|items|empty)"/);
      bodies.add(JSON.stringify(withoutId(reply.body)));
    }
    expect(bodies.size, "one 403 body for every one of them").toBe(1);
  }, 300_000);

  it("fs_acc_10 a user with no role at all is refused the same way", async () => {
    const none = seededUsers().filter((user) => user.roles.length === 0);
    for (const user of none) expectProblem(await digestOf(system, await system.tokenFor(user.hubUserId)), 403, ["not_allowed", "action_not_allowed"], "no role");
  }, 120_000);
});
