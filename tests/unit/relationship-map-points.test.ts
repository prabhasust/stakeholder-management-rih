// F-025 T060 (TS-14 unit part; FR-012, SC-002): the points of the priority map. A point is one place at a power and an
// interest. Stakeholders at the same place share one point whose count says how many; its size step is the highest
// urgency among them; it lists at most 20 of them (in priority order) and the rest are reached through the filtered list.
import { describe, expect, it } from "vitest";
import { MAX_POINT_MEMBERS, mapPointsOf, type Placed } from "../../services/bff/src/relationships/map-points";

const placed = (id: string, power: number, interest: number, urgency: number, position: number): Placed => ({
  id, name: `Person ${id}`, relationshipStatus: "steady", power, interest, urgency, position,
});

describe("TS-14 map points", () => {
  it("fr_012 places each stakeholder by the power and interest of its latest assessment", () => {
    const points = mapPointsOf([placed("a", 5, 1, 2, 1), placed("b", 2, 4, 3, 2)]);
    expect(points.map((point) => [point.power, point.interest, point.count])).toEqual([[5, 1, 1], [2, 4, 1]]);
  });

  it("fr_012 two stakeholders at the same power and interest share one point whose count is 2", () => {
    const points = mapPointsOf([placed("a", 3, 3, 1, 1), placed("b", 3, 3, 2, 2)]);
    expect(points).toHaveLength(1);
    expect(points[0].count).toBe(2);
    expect(points[0].members.map((member) => member.id)).toEqual(["a", "b"]);
  });

  it("fr_012 the size step is the highest urgency among the members", () => {
    const [point] = mapPointsOf([placed("a", 3, 3, 1, 1), placed("b", 3, 3, 4, 2), placed("c", 3, 3, 2, 3)]);
    expect(point.urgencyStep).toBe(4);
  });

  it("fr_012 a point lists at most 20 members, the first in priority order, and counts them all", () => {
    const crowd = Array.from({ length: 23 }, (_, n) => placed(`p${n}`, 4, 4, 1 + (n % 5), 23 - n));
    const [point] = mapPointsOf(crowd);
    expect(MAX_POINT_MEMBERS).toBe(20);
    expect(point.count).toBe(23);
    expect(point.members).toHaveLength(20);
    expect(point.members.map((member) => member.position)).toEqual(Array.from({ length: 20 }, (_, n) => n + 1));
  });

  it("fr_012 points come in a fixed order: power high to low, then interest low to high", () => {
    const points = mapPointsOf([placed("a", 1, 5, 1, 1), placed("b", 5, 5, 1, 2), placed("c", 5, 1, 1, 3), placed("d", 3, 2, 1, 4)]);
    expect(points.map((point) => [point.power, point.interest])).toEqual([[5, 1], [5, 5], [3, 2], [1, 5]]);
  });

  it("fr_012 there are never more than 25 points, and an empty list has none", () => {
    const every = Array.from({ length: 125 }, (_, n) => placed(`p${n}`, 1 + (n % 5), 1 + (Math.floor(n / 5) % 5), 1, n + 1));
    expect(mapPointsOf(every)).toHaveLength(25);
    expect(mapPointsOf([])).toEqual([]);
  });
});
