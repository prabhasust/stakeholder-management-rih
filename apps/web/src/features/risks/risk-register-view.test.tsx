// Links into the risk register (owner, 15 Dec 2026): Home's risk grid opens the register on one cell or one band. Only
// values of the right shape are taken, so an address can narrow the list but never put anything else in it.
import { describe, expect, it } from "vitest";
import { linkedFilters } from "./risk-register-view";

describe("what a link to the register asks for", () => {
  it("takes a cell of the matrix with the view", () => {
    expect(linkedFilters("?view=matrix&likelihood=3&consequence=4")).toEqual({ view: "matrix", picked: { likelihood: "3", consequence: "4" } });
  });

  it("takes a band", () => {
    expect(linkedFilters("?band=band-high")).toEqual({ view: null, picked: { band: "band-high" } });
  });

  it("takes only the view when nothing is picked", () => {
    expect(linkedFilters("?view=matrix")).toEqual({ view: "matrix" });
  });

  it.each(["?likelihood=6&consequence=1", "?likelihood=3", "?likelihood=1&consequence=x", "?band=%3Cb%3E"])("ignores %s", (search) => {
    expect(linkedFilters(search).picked).toBeUndefined();
  });
});
