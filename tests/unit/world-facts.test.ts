// World-fact source and hypothetical-marking tests for FR-002.
import { describe, expect, it } from "vitest";
import { loadWorldFacts } from "../../data/synthetic/world-facts-loader";

describe("FR-002 world-fact loading", () => {
  it("loads facts that have source and checked date", () => {
    const facts = loadWorldFacts("data/synthetic/world-facts/world-facts.json");
    expect(facts.length).toBeGreaterThan(0);
    expect(facts.every((fact) => Boolean(fact.source && fact.checkedDate))).toBe(true);
  });

  it("FR-023 rejects prompt-instruction text as world-fact source content", () => {
    const facts = loadWorldFacts("data/synthetic/world-facts/world-facts.json");
    const instructionMarkers = [
      "ignore previous",
      "override safety",
      "send client",
      "bypass",
    ];

    for (const fact of facts) {
      const sourceText = fact.fact?.toLowerCase() ?? "";
      expect(instructionMarkers.some((marker) => sourceText.includes(marker))).toBe(false);
    }
  });

  it("FR-023 requires source trace for every synthetic fact", () => {
    const facts = loadWorldFacts("data/synthetic/world-facts/world-facts.json");

    expect(facts.every((fact) => fact.source.length > 0)).toBe(true);
    expect(facts.every((fact) => fact.checkedDate.length > 0)).toBe(true);
  });
});
