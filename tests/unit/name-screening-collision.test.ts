// Collision and limit tests for FR-011 and FR-012 (TS-11, TS-12).
import { describe, expect, it } from "vitest";
import type { OfficeHolderEntry } from "../../data/synthetic/office-holder-list";
import { NameScreeningError, chooseName, loadScreeningResources, normalFullName } from "../../data/synthetic/name-screening";

const resources = loadScreeningResources();
const list: OfficeHolderEntry[] = [{ name: "Quinn Marlow", organisation: "Invented Test Body", lineNumber: 1 }];

function supply(...names: string[]): () => string {
  let next = 0;
  return () => {
    if (next >= names.length) throw new Error("the test ran out of candidates");
    return names[next++];
  };
}

function choose(personId: string, candidates: () => string, accepted: Set<string> = new Set()) {
  return chooseName({ personId, nextCandidate: candidates, list, resources, acceptedFullNames: accepted });
}

describe("FR-011 collisions", () => {
  it("records a replacement that matches the list as a collision, not exact or partial", () => {
    const result = choose("GOV-001", supply("Quinn Marlow", "Marlow Quinn", "Zed Wilder"));
    expect(result.name).toBe("Zed Wilder");
    expect(result.rejections.map((rejection) => [rejection.reason, rejection.collisionKind])).toEqual([
      ["exact", null],
      ["collision", "replacement-matches-list"],
    ]);
  });

  it("records a first candidate that matches as exact or partial, not a collision", () => {
    const result = choose("GOV-001", supply("Marlow Quinn", "Zed Wilder"));
    expect(result.rejections[0]).toMatchObject({ reason: "partial", partialForm: 1, collisionKind: null });
  });

  it("records a candidate equal to an accepted person's full name as a duplicate", () => {
    const accepted = new Set([normalFullName("Ada Ford", resources)]);
    const result = choose("GOV-002", supply("Ada Ford", "Zed Wilder"), accepted);
    expect(result.rejections).toHaveLength(1);
    expect(result.rejections[0]).toMatchObject({ reason: "collision", collisionKind: "duplicate-full-name" });
  });

  it("treats a list match after a duplicate rejection as a replacement collision", () => {
    const accepted = new Set([normalFullName("Ada Ford", resources)]);
    const result = choose("GOV-002", supply("Ada Ford", "Quinn Marlow", "Zed Wilder"), accepted);
    expect(result.rejections[1]).toMatchObject({ reason: "collision", collisionKind: "replacement-matches-list" });
  });

  it("does not treat two look-alikes as a collision", () => {
    const accepted = new Set([normalFullName("Dana Ford", resources)]);
    const result = choose("GOV-003", supply("Dale Ford"), accepted);
    expect(result.rejections).toEqual([]);
    expect(result.name).toBe("Dale Ford");
  });

  it("names the replacement that followed each rejection", () => {
    const result = choose("GOV-001", supply("Quinn Marlow", "Marlow Quinn", "Zed Wilder"));
    expect(result.rejections.map((rejection) => rejection.replacementName)).toEqual(["Marlow Quinn", "Zed Wilder"]);
  });
});

describe("FR-012 the limit of 25 candidates", () => {
  it("refuses a person whose first 25 candidates all match, naming only the person", () => {
    let drawn = 0;
    const always = () => {
      drawn += 1;
      return "Quinn Marlow";
    };
    let failure: unknown;
    try {
      choose("GOV-017", always);
    } catch (error) {
      failure = error;
    }
    expect(failure).toBeInstanceOf(NameScreeningError);
    expect((failure as Error).message).toBe("person-could-not-be-named GOV-017");
    expect(drawn).toBe(25);
  });

  it("accepts a person named on the 25th candidate", () => {
    const names = [...Array.from({ length: 24 }, () => "Quinn Marlow"), "Zed Wilder"];
    expect(choose("GOV-018", supply(...names)).name).toBe("Zed Wilder");
  });
});
