// F-034 T025 (T-AREF-08, and the hidden-link case of threat I-34-09; FR-008 last sentence, CR-13, D-13): only the hub
// administrator may ask for the retired values of a list, on every list; everyone else is refused and the refusal is logged.
// The register filter's retired roles come from the page's own people and links, never from the role list, so a retired role
// that sits only on a link the user may not open is not offered (the hidden link). Written before the doors change (T026),
// so it fails first. Users and the planted link come from the administration answer key.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { adminKey } from "../support/admin-doors";
import { registerDoors } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const LISTS = ["role", "stakeholder-group", "topic", "category", "organisation-type", "organisation-status", "interaction-type", "status-rating", "sentiment"];

/** One seeded user for each distinct set of roles: the rule depends on the role, and the rate limit on the calls. */
function oneUserPerRoleSet(): Array<{ hubUserId: string; roles: string[] }> {
  const seen = new Map<string, { hubUserId: string; roles: string[] }>();
  for (const user of adminKey().seededUsers) if (!seen.has([...user.roles].sort().join("+"))) seen.set([...user.roles].sort().join("+"), user);
  return [...seen.values()];
}

describe("T-AREF-08 includeRetired=true is for the hub administrator only", () => {
  it("fr_008 the administrator gets 200 and the retired values on every list", async () => {
    const administrator = oneUserPerRoleSet().find((user) => user.roles.includes("hub_administrator"))!;
    const token = await system.tokenFor(administrator.hubUserId);
    for (const list of LISTS) {
      const reply = await registerDoors.listReferenceValues(system, token, list, { includeRetired: true, pageSize: 100 });
      expect(reply.status, `${list}: ${reply.text.slice(0, 120)}`).toBe(200);
    }
  });

  for (const user of oneUserPerRoleSet().filter((candidate) => !candidate.roles.includes("hub_administrator"))) {
    it(`fr_008 ${user.roles.join("+") || "no role"}: 403 not_allowed on every list, logged, and no retired name in the reply`, async () => {
      const token = await system.tokenFor(user.hubUserId);
      const requestIds: string[] = [];
      for (const list of LISTS) {
        const requestId = randomUUID();
        requestIds.push(requestId);
        const reply = await registerDoors.listReferenceValues(system, token, list, { includeRetired: true, pageSize: 100 }, requestId);
        expect([reply.status, reply.body?.type], list).toEqual([403, "urn:srih:problem:not_allowed"]);
        expect(reply.text, list).not.toMatch(/Former Liaison|Former Precinct/);
      }
      // Logged: F-006 wrote one refused entry for each call, under that call's request id. (The started system delivers no
      // events to the hub's queue for a refusal, so the entry is what is checked; F-006's own tests cover access.denied.)
      const refused = system.records.accessLogRows().filter((row) => row.srih_outcome === "refused");
      for (const requestId of requestIds) expect(refused.some((row) => row.srih_requestid === requestId), `a refused entry for ${requestId}`).toBe(true);
      // Without includeRetired the same user still gets the pick list (F-005 DEC-F005-01).
      const pick = await registerDoors.listReferenceValues(system, token, "role", { pageSize: 100 });
      if (user.roles.length > 0) expect(pick.status).toBe(200);
    });
  }
});

describe("I-34-09 the hidden link: a retired role on a link the user may not open is not offered", () => {
  interface Filter { personId: string; roleId: string; outcomes: Array<{ hubUserId: string; expected: "absent" | "offered" }> }
  const filter = () => (adminKey().retiredRoleFilter as Filter[])[0];

  /** The page of the person list that holds the person, with its `retiredRolesSeen`. */
  async function pageHolding(token: string, personId: string): Promise<{ listed: boolean; retiredRolesSeen: Array<{ id: string; name: string; retired: boolean }> }> {
    let cursor: string | undefined;
    for (let page = 0; page < 40; page += 1) {
      const reply = await registerDoors.listStakeholders(system, token, { kind: "person", pageSize: 100, cursor });
      expect(reply.status, reply.text.slice(0, 120)).toBe(200);
      if ((reply.body.cards as Array<{ id: string }>).some((card) => card.id === personId)) return { listed: true, retiredRolesSeen: reply.body.retiredRolesSeen ?? [] };
      cursor = reply.body.nextCursor;
      if (cursor === undefined) break;
    }
    return { listed: false, retiredRolesSeen: [] };
  }

  for (const outcome of filter().outcomes) {
    it(`us2_hidden_link ${outcome.expected}: both users list the person; the retired role is ${outcome.expected} for ${outcome.hubUserId}`, async () => {
      const { personId, roleId } = filter();
      const { listed, retiredRolesSeen } = await pageHolding(await system.tokenFor(outcome.hubUserId), personId);
      expect(listed, "the person is on the list for both users").toBe(true);
      const offered = retiredRolesSeen.some((role) => role.id === roleId);
      expect(offered ? "offered" : "absent").toBe(outcome.expected);
      for (const role of retiredRolesSeen) expect(role.retired).toBe(true);
    });
  }

  it("us2_hidden_link the filter's own role list never carries a retired role for an engager", async () => {
    const engager = filter().outcomes[0].hubUserId;
    const roles = await registerDoors.listReferenceValues(system, await system.tokenFor(engager), "role", { pageSize: 100 });
    expect((roles.body.values as Array<{ active: boolean }>).every((role) => role.active)).toBe(true);
  });
});
