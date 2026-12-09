// Generation plan tests for FR-001 and FR-003: every row of counts adds up to its population.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const plan = JSON.parse(readFileSync("data/synthetic/config/local-generation-plan.json", "utf8")) as Record<string, Record<string, number>>;

function total(row: string): number {
  return Object.values(plan[row]).reduce((sum, count) => sum + count, 0);
}

describe("FR-001 and FR-003 generation plan", () => {
  it("states the volumes of SDS 9.1 for the Local pack and the scaled links and commitments", () => {
    expect(plan.totals).toMatchObject({ interactions: 150, links: 500, commitments: 20, sourceItems: 128 });
  });

  it("gives every interaction row the counts of research R5", () => {
    expect(plan.storyline).toEqual({ A: 18, B: 20, C: 12, D: 10, background: 90 });
    expect(Object.values(plan.interactionType)).toEqual([60, 53, 15, 9, 6, 7]);
    expect(Object.values(plan.sentiment)).toEqual([45, 75, 18, 12]);
    expect(Object.values(plan.sensitivity)).toEqual([120, 24, 6]);
    expect(Object.values(plan.scope)).toEqual([128, 22]);
  });

  it("gives link and commitment rows the counts of research R5", () => {
    expect(Object.values(plan.linkRole)).toEqual([175, 150, 75, 100]);
    // F-021 CR-F021-10: the 3 overdue are stored Open (2) and In progress (1) and are overdue by their past due date.
    expect(Object.values(plan.commitmentStatus)).toEqual([11, 4, 2, 2, 1]);
    expect(Object.values(plan.commitmentMadeBy)).toEqual([14, 6]);
  });

  it("makes each row sum to its population", () => {
    for (const row of ["storyline", "interactionType", "sentiment", "sensitivity", "scope"]) expect(total(row), row).toBe(150);
    expect(total("linkRole")).toBe(500);
    for (const row of ["commitmentStatus", "commitmentMadeBy"]) expect(total(row), row).toBe(20);
  });

  it("makes source items 128: 53 email, 66 meeting and 9 document", () => {
    expect(plan.sourceItems).toEqual({ email: 53, meeting: 66, document: 9 });
    expect(total("sourceItems")).toBe(128);
    // One source item for each email, meeting, workshop and briefing interaction; none for calls and informal contact.
    expect(plan.interactionType.email + plan.interactionType.meeting + plan.interactionType.workshop + plan.interactionType.briefing).toBe(128);
  });
});
