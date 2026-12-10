// F-025 T030 (TS-05; FR-007, FR-015, FR-018, SC-006, FS-ACC-05): a user without the column profile gets `assessmentAccess: false`
// and nothing derived from an assessment on every surface. The names of the fields kept from them are given, needs-attention
// reasons are no-contact only, the stakeholder list's `relationshipStatus` filter is a 400, and the store is asked for no
// opinion field for any of these requests.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { allPages, getAs, nonHolders, startRelationshipSystem } from "../support/relationship-key";

let system: StartedSystem;
beforeAll(async () => { system = await startRelationshipSystem(); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const OPINION_FIELDS_MASKED = ["relationshipStatus", "sentiment", "power", "proximity", "interest", "urgency", "comment", "priorityScore"];

/** The store calls that asked for an opinion field for one request. */
const opinionReadsOf = (requestId: string) => system.records.requestLog().filter((entry) => entry.requestIdentifier === requestId && entry.dataClasses.includes("opinion"));

describe("TS-05 a user without the column profile (FR-007)", () => {
  it("fr_007 every derived surface says assessmentAccess false and holds no opinion value, total, point or cell", async () => {
    expect(nonHolders().length).toBeGreaterThan(0);
    for (const user of nonHolders()) {
      const priority = await getAs(system, user, "/priority");
      expect(priority.body, user).toMatchObject({ assessmentAccess: false, rows: [] });
      expect(priority.body.total, user).toBeUndefined();
      const map = await getAs(system, user, "/priority/map");
      expect(map.body, user).toMatchObject({ assessmentAccess: false, points: [] });
      expect(map.body.total, user).toBeUndefined();
      const heat = await getAs(system, user, "/heat-map");
      expect(heat.body, user).toMatchObject({ assessmentAccess: false, rows: [] });
      const cell = await getAs(system, user, "/heat-map/cell?organisation=00000000-0000-4000-8000-000000000000&column=strong");
      expect(cell.body, user).toMatchObject({ assessmentAccess: false, people: [] });
      for (const reply of [priority, map, heat, cell]) expect(reply.text, user).not.toMatch(/priorityScore|sentiment/);
    }
  }, 120_000);

  it("fr_007 no opinion field is asked of the store for any of those requests", async () => {
    for (const user of nonHolders()) {
      for (const path of ["/priority", "/priority/map", "/heat-map", "/needs-attention"]) {
        const reply = await getAs(system, user, path);
        expect(opinionReadsOf(reply.requestId), `${user} ${path}`).toEqual([]);
      }
    }
  }, 120_000);

  it("fr_015 needs-attention gives no-contact reasons only, in name order", async () => {
    for (const user of nonHolders().slice(0, 3)) {
      const { items } = await allPages(system, user, "/needs-attention?pageSize=100", (body) => body.items);
      const listed = items as Array<{ stakeholder: { name: string }; reasons: Array<{ kind: string }> }>;
      expect(listed.length, user).toBeGreaterThan(0);
      expect(listed.every((item) => item.reasons.every((reason) => reason.kind === "no-contact")), user).toBe(true);
      const names = listed.map((item) => item.stakeholder.name);
      expect(names, user).toEqual([...names].sort((left, right) => left.localeCompare(right)));
    }
  }, 120_000);

  it("fr_018 the stakeholder list refuses the relationshipStatus filter with 400 naming it, and cards name the masked field", async () => {
    const user = nonHolders()[0];
    const token = await system.tokenFor(user);
    const refused = await callBackend(system, token, "GET", "/api/v1/register/stakeholders?relationshipStatus=strong");
    expect([refused.status, refused.body.field]).toEqual([400, "relationshipStatus"]);
    const listed = await callBackend(system, token, "GET", "/api/v1/register/stakeholders?pageSize=20");
    expect(listed.status).toBe(200);
    expect(listed.body.cards.length).toBeGreaterThan(0);
    for (const card of listed.body.cards) expect(card, user).toMatchObject({ relationshipStatus: null, maskedFields: ["relationshipStatus"] });
  });

  it("fr_007 the assessments page of a stakeholder they may open names the masked fields and holds none", async () => {
    const user = nonHolders()[0];
    const token = await system.tokenFor(user);
    const listed = await callBackend(system, token, "GET", "/api/v1/register/stakeholders?kind=person&pageSize=5");
    const person = listed.body.cards[0];
    const reply = await getAs(system, user, `/people/${person.id}/assessments`);
    expect(reply.status).toBe(200);
    expect(reply.body).toMatchObject({ assessmentAccess: false, latest: null, history: [], maskedFields: OPINION_FIELDS_MASKED });
    expect(opinionReadsOf(reply.requestId)).toEqual([]);
  });
});
