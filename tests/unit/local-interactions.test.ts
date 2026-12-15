// Interactions builder tests for FR-001, FR-003 (TS-01, TS-21): counts equal the plan and bad copies fail by name.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkPackIntegrity } from "../../data/synthetic/local-interactions";
import type { PackItem } from "../../data/synthetic/types";
import { builtLocalPack } from "../helpers/built-local-pack";

const plan = JSON.parse(readFileSync("data/synthetic/config/local-generation-plan.json", "utf8")) as Record<string, Record<string, number>>;
const { pack } = builtLocalPack();
const interactions = pack.items.filter((item) => item.kind === "interaction");
const commitments = pack.items.filter((item) => item.kind === "commitment");
const links = interactions.flatMap((item) => item.interaction?.links ?? []);
const sourceItems = pack.items.filter((item) => item.itemId.startsWith("SRC-"));

function countBy<T>(values: T[], key: (value: T) => string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const value of values) counts[key(value)] = (counts[key(value)] ?? 0) + 1;
  return counts;
}

describe("FR-001 volumes equal the generation plan", () => {
  it("builds 150 interactions, 500 links, 20 commitments and 128 source items", () => {
    expect(interactions).toHaveLength(plan.totals.interactions);
    expect(links).toHaveLength(plan.totals.links);
    expect(commitments).toHaveLength(plan.totals.commitments);
    expect(sourceItems).toHaveLength(plan.totals.sourceItems);
  });

  it("builds every row of shares as counted in the plan", () => {
    expect(countBy(interactions, (item) => item.interaction?.storyline ?? "")).toEqual(plan.storyline);
    expect(countBy(interactions, (item) => item.interaction?.interactionType ?? "")).toEqual(plan.interactionType);
    expect(countBy(interactions, (item) => item.sentiment ?? "none")).toEqual(plan.sentiment);
    expect(countBy(interactions, (item) => item.sensitivity)).toEqual(plan.sensitivity);
    expect(countBy(interactions, (item) => item.scope)).toEqual(plan.scope);
    expect(countBy(links, (link) => link.role)).toEqual(plan.linkRole);
    // F-021 CR-F021-10: the plan's two "past due" rows are stored as Open and In progress, due before T.
    expect(countBy(commitments, (item) => {
      const detail = item.commitment!;
      return detail.status !== "done" && detail.dueOffsetDays < 0 ? `${detail.status}-past-due` : detail.status;
    })).toEqual(plan.commitmentStatus);
    expect(countBy(commitments, (item) => item.commitment?.madeBy ?? "")).toEqual(plan.commitmentMadeBy);
    expect(countBy(sourceItems, (item) => item.kind)).toEqual(plan.sourceItems);
  });
});

describe("FR-003 integrity of the built pack", () => {
  const governmentIds = new Set(pack.syntheticPersons.filter((person) => person.personKind === "government").map((person) => person.personId));
  const engagerIds = new Set(pack.syntheticPersons.filter((person) => person.isEngager).map((person) => person.personId));

  it("links only government people and names only engagers", () => {
    expect(links.every((link) => governmentIds.has(link.personId))).toBe(true);
    expect(interactions.every((item) => engagerIds.has(item.interaction?.engagerId ?? ""))).toBe(true);
  });

  it("matches each source item's kind to its interaction's type", () => {
    const kindFor: Record<string, string | null> = { email: "email", meeting: "meeting", workshop: "meeting", briefing: "document", call: null, informal: null };
    for (const item of interactions) {
      const source = sourceItems.find((candidate) => candidate.itemId === item.interaction?.sourceItemId);
      expect(source?.kind ?? null, item.itemId).toBe(kindFor[item.interaction?.interactionType ?? ""]);
    }
  });

  it("gives every interaction a sentiment and every item at least one seed", () => {
    expect(interactions.every((item) => item.sentiment)).toBe(true);
    expect(pack.items.every((item) => item.seedTargets.length > 0)).toBe(true);
  });

  it("passes its own integrity check", () => {
    expect(() => checkPackIntegrity(pack.items, pack.syntheticPersons)).not.toThrow();
  });
});

describe("FR-002 integrity check on broken copies fails by name (TS-21)", () => {
  function brokenCopy(change: (items: PackItem[]) => void): PackItem[] {
    const items = structuredClone(pack.items);
    change(items);
    return items;
  }
  function checkOf(items: PackItem[]): string {
    try {
      checkPackIntegrity(items, pack.syntheticPersons);
    } catch (error) {
      return (error as Error).message;
    }
    return "no failure";
  }
  const firstInteraction = (items: PackItem[]) => items.find((item) => item.kind === "interaction") as PackItem;

  it("unknown link person", () => {
    expect(checkOf(brokenCopy((items) => { firstInteraction(items).interaction!.links[0].personId = "GOV-999"; }))).toBe("pack-check-failed link-person");
  });

  it("non-engager engagerId", () => {
    expect(checkOf(brokenCopy((items) => { firstInteraction(items).interaction!.engagerId = "EVO-012"; }))).toBe("pack-check-failed engager");
  });

  it("commitment with an unknown interaction", () => {
    expect(checkOf(brokenCopy((items) => { (items.find((item) => item.kind === "commitment") as PackItem).commitment!.interactionId = "INT-999"; }))).toBe("pack-check-failed commitment-interaction");
  });

  it("source item of the wrong kind", () => {
    expect(checkOf(brokenCopy((items) => {
      const withSource = items.find((item) => item.kind === "interaction" && item.interaction?.interactionType === "email") as PackItem;
      (items.find((item) => item.itemId === withSource.interaction?.sourceItemId) as PackItem).kind = "document";
    }))).toBe("pack-check-failed source-item-kind");
  });

  it("interaction with no sentiment", () => {
    expect(checkOf(brokenCopy((items) => { firstInteraction(items).sentiment = null; }))).toBe("pack-check-failed sentiment");
  });

  it("item routed to no seed", () => {
    expect(checkOf(brokenCopy((items) => { firstInteraction(items).seedTargets = []; }))).toBe("pack-check-failed item-routing");
  });
});
