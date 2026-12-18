// F-025 T066 (FR-012): the points of the priority map. Stakeholders with the same power and interest share one point.
// A point's size step is the highest urgency among them; it lists the first 20 in priority order and counts them all.
// The rest are reached through the priority list filtered by that power and interest, so the reply stays small.
import type { AssessedStatus } from "./relationship-settings";

/** The most members a point lists. */
export const MAX_POINT_MEMBERS = 20;

/** A stakeholder placed on the map, with its place in the priority order. */
export interface Placed {
  id: string;
  name: string;
  relationshipStatus: AssessedStatus;
  power: number;
  interest: number;
  urgency: number;
  position: number;
}

export interface MapPointOf<Member extends Placed> {
  power: number;
  interest: number;
  urgencyStep: number;
  count: number;
  members: Member[];
}

/** Points in a fixed order: power high to low, then interest low to high. */
export function mapPointsOf<Member extends Placed>(placed: readonly Member[]): Array<MapPointOf<Member>> {
  const places = new Map<string, Member[]>();
  for (const one of placed) {
    const place = `${one.power}:${one.interest}`;
    places.set(place, [...(places.get(place) ?? []), one]);
  }
  return [...places.values()]
    .map((group) => {
      const inOrder = [...group].sort((a, b) => a.position - b.position);
      return {
        power: inOrder[0].power,
        interest: inOrder[0].interest,
        urgencyStep: Math.max(...inOrder.map((member) => member.urgency)),
        count: inOrder.length,
        members: inOrder.slice(0, MAX_POINT_MEMBERS),
      };
    })
    .sort((a, b) => b.power - a.power || a.interest - b.interest);
}
