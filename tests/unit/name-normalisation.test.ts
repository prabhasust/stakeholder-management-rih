// Name normalisation tests for FR-010 (data-model §2 rule 1).
import { describe, expect, it } from "vitest";
import { loadScreeningResources, normaliseName } from "../../data/synthetic/name-screening";

const { honorifics } = loadScreeningResources();

function tokensOf(name: string): string[] {
  return normaliseName(name, honorifics).tokens;
}

describe("FR-010 name normalisation", () => {
  it("treats an apostrophe as no character", () => {
    expect(tokensOf("Liam O'Brien")).toEqual(tokensOf("Liam OBrien"));
  });

  it("splits a hyphenated family name into two tokens and compares by the last", () => {
    const name = normaliseName("Ana Smith-Jones", honorifics);
    expect(name.tokens).toEqual(["ana", "smith", "jones"]);
    expect(name.family).toBe("jones");
  });

  it("folds accents and letters that do not decompose", () => {
    expect(tokensOf("José Arden")).toEqual(tokensOf("Jose Arden"));
    expect(tokensOf("Søren Arden")).toEqual(tokensOf("Soren Arden"));
  });

  it("drops honorifics from the closed list", () => {
    expect(tokensOf("Dr Ana Perez")).toEqual(["ana", "perez"]);
    expect(tokensOf("Hon Ana Perez")).toEqual(["ana", "perez"]);
  });

  it("gives a one-token name no given name", () => {
    const name = normaliseName("Madonna", honorifics);
    expect(name.given).toBeNull();
    expect(name.family).toBe("madonna");
  });

  it("treats upper and lower case as equal", () => {
    expect(tokensOf("ANA PEREZ")).toEqual(tokensOf("ana perez"));
  });

  it("separates given, middle and family names", () => {
    const name = normaliseName("Ana Maria Perez", honorifics);
    expect(name).toMatchObject({ given: "ana", middle: ["maria"], family: "perez" });
  });
});
