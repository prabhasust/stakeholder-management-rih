// F-025 T062 (TS-14; FR-012, FS-PRI-03, SC-002, Story 3 sc. 4, 5): getPriorityMap for each key user and key filter.
// - Points (power, interest, urgency step, count) equal the key; the two shared stakeholders sit on one point.
// - A point lists at most 20 members and the list filtered by its power and interest lists all of them; `total` is the
//   number placed. ASM-ARCHIVED is on no point.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "../support/register-doors";
import { RELATIONSHIP_BASE } from "../support/relationship-doors";
import { entriesOf, expectedOf, getAs, holders, queryOf, relationshipKey, stakeholderOf } from "../support/relationship-key";

interface Point { power: number; interest: number; urgencyStep: number; count: number; members: Array<{ stakeholder: { id: string } }> }
type Place = Pick<Point, "power" | "interest" | "urgencyStep" | "count">;

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const placeOf = ({ power, interest, urgencyStep, count }: Place): Place => ({ power, interest, urgencyStep, count });
const inFixedOrder = (places: Place[]) => [...places].sort((a, b) => a.power - b.power || a.interest - b.interest);
const isWholeMap = (caseId: string) => caseId.startsWith("ASM-VOLUME");

describe("TS-14 the priority map (FR-012)", () => {
  it("fr_012 points equal the key for each user and filter; a case's own point is among them", async () => {
    let compared = 0;
    for (const entry of relationshipKey().entries.filter((candidate) => expectedOf(candidate).mapPoints !== undefined)) {
      const expected = expectedOf(entry);
      const filter = expected.priorityOrder?.[0]?.filter ?? {};
      const reply = await getAs(system, entry.seededUser, `/priority/map?${queryOf(isWholeMap(entry.caseId) ? filter : {})}`);
      const label = `${entry.caseId} ${entry.seededUser}`;
      expect(reply.status, label).toBe(200);
      const points = (reply.body.points as Point[]).map(placeOf);
      if (isWholeMap(entry.caseId) || expected.mapPoints!.length === 0) {
        if (expected.assessmentAccess === false) expect(reply.body, label).toMatchObject({ assessmentAccess: false, points: [] });
        else expect(inFixedOrder(points), label).toEqual(inFixedOrder(expected.mapPoints!));
      } else {
        for (const point of expected.mapPoints!) expect(points, label).toContainEqual(point);
      }
      compared += 1;
    }
    expect(compared).toBeGreaterThan(0);
  }, 300_000);

  it("fr_012 ASM-SHARED-A and ASM-SHARED-B share one point that counts both", async () => {
    const entry = entriesOf("ASM-SHARED-A").find((candidate) => expectedOf(candidate).assessmentAccess && expectedOf(candidate).historyIds.length > 0)!;
    const reply = await getAs(system, entry.seededUser, "/priority/map");
    const ids = [stakeholderOf("ASM-SHARED-A").id, stakeholderOf("ASM-SHARED-B").id];
    const shared = (reply.body.points as Point[]).filter((point) => ids.every((id) => point.members.some((member) => member.stakeholder.id === id)));
    expect(shared).toHaveLength(1);
    expect(shared[0].count).toBeGreaterThanOrEqual(2);
  });

  it("fr_012 a point lists at most 20 and the list filtered by its power and interest holds all it counts; total is the number placed", async () => {
    const user = holders()[0];
    const reply = await getAs(system, user, "/priority/map");
    const points = reply.body.points as Point[];
    expect(points.length).toBeGreaterThan(0);
    expect(reply.body.total).toBe(points.reduce((sum, point) => sum + point.count, 0));
    const token = await system.tokenFor(user);
    for (const point of points.slice(0, 5)) {
      expect(point.members.length).toBe(Math.min(point.count, 20));
      const list = await callBackend(system, token, "GET", `${RELATIONSHIP_BASE}/priority?power=${point.power}&interest=${point.interest}&pageSize=100`);
      expect(list.body.total, `${point.power}/${point.interest}`).toBe(point.count);
    }
  }, 60_000);

  it("fr_025 an archived stakeholder is on no point (ASM-ARCHIVED)", async () => {
    const entry = entriesOf("ASM-ARCHIVED").find((candidate) => expectedOf(candidate).assessmentAccess && expectedOf(candidate).historyIds.length > 0)!;
    const reply = await getAs(system, entry.seededUser, "/priority/map");
    const members = (reply.body.points as Point[]).flatMap((point) => point.members.map((member) => member.stakeholder.id));
    expect(members).not.toContain(stakeholderOf("ASM-ARCHIVED").id);
  });
});
