// F-025 T059 (TS-18 part; FR-009, FR-011, FS-PRI-02, SC-002): the priority order. The weighted sum is an integer: the sum
// of each weight times the matching score of the latest assessment. It orders the same as the weighted average, one
// non-zero weight orders by that score alone, ties break by name then id, positions run 1, 2, 3 with no gap, and no
// score is returned.
import { describe, expect, it } from "vitest";
import { inPriorityOrder, weightedSumOf, type PriorityWeights, type Scored } from "../../services/bff/src/relationships/priority-order";

const EQUAL: PriorityWeights = { power: 1, proximity: 1, interest: 1, urgency: 1 };
const scored = (id: string, name: string, power: number, proximity: number, interest: number, urgency: number): Scored => ({ id, name, power, proximity, interest, urgency });

const people = [
  scored("a", "Alma Reed", 5, 1, 1, 1),
  scored("b", "Bram Oakes", 1, 5, 1, 1),
  scored("c", "Cora Lane", 1, 1, 5, 1),
  scored("d", "Dane Cole", 1, 1, 1, 5),
  scored("e", "Edda Marsh", 3, 3, 3, 3),
];

const WEIGHT_CONFIGURATIONS: PriorityWeights[] = [
  EQUAL, { power: 3, proximity: 1, interest: 2, urgency: 1 }, { power: 10, proximity: 0, interest: 0, urgency: 0 },
  { power: 1, proximity: 2, interest: 3, urgency: 4 }, { power: 0, proximity: 0, interest: 0, urgency: 7 },
];

describe("TS-18 the weighted sum", () => {
  it("fr_009 is the sum of each weight times its score, a whole number", () => {
    expect(weightedSumOf({ power: 3, proximity: 1, interest: 2, urgency: 1 }, scored("x", "X", 5, 4, 3, 2))).toBe(3 * 5 + 4 + 2 * 3 + 2);
    expect(Number.isInteger(weightedSumOf(EQUAL, scored("x", "X", 2, 2, 2, 2)))).toBe(true);
  });

  it.each(WEIGHT_CONFIGURATIONS)("fr_009 orders the same as the weighted average for %j", (weights) => {
    const total = Object.values(weights).reduce((sum, weight) => sum + weight, 0);
    const average = (one: Scored) => weightedSumOf(weights, one) / total;
    const byAverage = [...people].sort((a, b) => average(b) - average(a) || a.name.localeCompare(b.name, "en-AU") || a.id.localeCompare(b.id)).map((one) => one.id);
    expect(inPriorityOrder(weights, people).map((one) => one.id)).toEqual(byAverage);
  });

  it("fr_009 one non-zero weight orders by that score alone", () => {
    const interestOnly: PriorityWeights = { power: 0, proximity: 0, interest: 1, urgency: 0 };
    expect(inPriorityOrder(interestOnly, people).map((one) => one.id)).toEqual(["c", "e", "a", "b", "d"]);
  });
});

describe("TS-18 ties and positions", () => {
  it("fr_011 a tie breaks by name, then by id", () => {
    const tied = [scored("2", "Sam Ford", 3, 3, 3, 3), scored("1", "Sam Ford", 3, 3, 3, 3), scored("3", "Abe Ford", 3, 3, 3, 3)];
    expect(inPriorityOrder(EQUAL, tied).map((one) => one.id)).toEqual(["3", "1", "2"]);
  });

  it("fr_011 the name order is en-AU, not code-point order", () => {
    const tied = [scored("1", "émile Roy", 2, 2, 2, 2), scored("2", "Zed Roy", 2, 2, 2, 2), scored("3", "Eve Roy", 2, 2, 2, 2)];
    expect(inPriorityOrder(EQUAL, tied).map((one) => one.name)).toEqual(["émile Roy", "Eve Roy", "Zed Roy"]);
  });

  it("fr_011 positions run 1, 2, 3 with no gap, even through a tie", () => {
    const ordered = inPriorityOrder(EQUAL, [...people, scored("f", "Fay Dunn", 3, 3, 3, 3)]);
    expect(ordered.map((one) => one.position)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("fr_011 does not change the list it is given", () => {
    const before = people.map((one) => one.id);
    inPriorityOrder(EQUAL, people);
    expect(people.map((one) => one.id)).toEqual(before);
  });

  it("fs_pri_02 no score is returned: only the item and its position", () => {
    const [first] = inPriorityOrder(EQUAL, people);
    expect(Object.keys(first).sort()).toEqual(["id", "interest", "name", "position", "power", "proximity", "urgency"]);
    expect(JSON.stringify(first)).not.toMatch(/score|rating|sum/i);
  });

  it("fr_011 an empty list gives an empty list", () => {
    expect(inPriorityOrder(EQUAL, [])).toEqual([]);
  });
});
