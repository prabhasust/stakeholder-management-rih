// F-051 T014 (TS-08; FR-041; ADR-F051-01; SC-019): the Home card registry and its one rule for what a read's outcome
// draws. A refused read draws nothing and no text; an unavailable one gives a general problem for that row only.
import { afterEach, describe, expect, it } from "vitest";
import { homeCardsOf, isCompleteRiskGrid, loadHomeRow, registerHomeCard, type HomeCardItem } from "./home-card-registry";
import { RecordsProblem, type ProblemKind, type TrustFacts } from "./records-client";

const trust: TrustFacts = { whoCanSee: "Your team", source: "hub", sourceLink: null, checked: "entered", unverified: false, aiSuggestedFields: [] };
const item = (title: string, href = "/stakeholders"): HomeCardItem => ({ title, href, trust });

const removers: Array<() => void> = [];
const register = (id: string, load: () => Promise<HomeCardItem[]>) => removers.push(registerHomeCard({ row: "due-soon", id, load }));
afterEach(() => removers.splice(0).forEach((remove) => remove()));

describe("registering", () => {
  it("refuses an unknown row or an id outside a-z, 0-9 and hyphen", () => {
    expect(() => registerHomeCard({ row: "elsewhere" as "due-soon", id: "a", load: async () => [] })).toThrow();
    expect(() => registerHomeCard({ row: "due-soon", id: "Not Allowed", load: async () => [] })).toThrow();
  });

  it("replaces an earlier registration with the same id", () => {
    register("one", async () => [item("first")]);
    register("one", async () => [item("second")]);
    expect(homeCardsOf("due-soon")).toHaveLength(1);
  });
});

describe("what a load draws", () => {
  const row = () => loadHomeRow(homeCardsOf("due-soon"));

  it.each<ProblemKind>(["not_allowed", "not_found"])("nothing and no problem for a refused read (%s)", async (kind) => {
    register("refused", async () => { throw new RecordsProblem(kind); });
    expect(await row()).toEqual({ items: [] });
  });

  it.each<ProblemKind>(["throttled", "unavailable", "no_answer"])("the general problem for an unavailable read (%s)", async (kind) => {
    register("down", async () => { throw new RecordsProblem(kind); });
    expect(await row()).toEqual({ items: [], problem: kind });
  });

  it("drops an item with no trust facts or a link that leaves the hub, and draws at most 5", async () => {
    register("mixed", async () => [
      item("web", "https://example.invalid/x"), item("script", "javascript:alert(1)"), item("host", "//example.invalid"),
      { title: "no trust", href: "/a" } as HomeCardItem,
      ...Array.from({ length: 8 }, (_, index) => item(`kept ${index + 1}`)),
    ]);
    const drawn = await row();
    expect(drawn.items.map((entry) => entry.title)).toEqual(["kept 1", "kept 2", "kept 3", "kept 4", "kept 5"]);
  });
});

describe("a risk grid", () => {
  const levels = ["low", "medium", "high"] as const;
  const cells = levels.flatMap((likelihood) => levels.map((consequence) => ({ likelihood, consequence, band: "low" as const, count: 1 })));

  it("needs all nine cells", () => {
    expect(isCompleteRiskGrid({ cells, trust })).toBe(true);
    expect(isCompleteRiskGrid({ cells: cells.slice(1), trust })).toBe(false);
    expect(isCompleteRiskGrid({ cells: [...cells.slice(1), cells[1]], trust })).toBe(false);
  });
});
