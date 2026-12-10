// F-021 T077 (CR-F021-05; F-051 FR-041): the Home hero part registry. A feature gives a short line for Home's hero; Home draws only
// what the read returns. A part with nothing to say (null), a refused read and a failed read all draw nothing, and one part's
// failure never hides another's line.
import { afterEach, describe, expect, it } from "vitest";
import { homeHeroPartsOf, loadHomeHeroLines, registerHomeHeroPart } from "./home-hero-registry";
import { RecordsProblem } from "./records-client";

const removers: Array<() => void> = [];
const register = (id: string, load: () => Promise<string | null>) => removers.push(registerHomeHeroPart({ id, load }));
afterEach(() => removers.splice(0).forEach((remove) => remove()));

describe("registering", () => {
  it("refuses an id outside a-z, 0-9 and hyphen", () => {
    expect(() => registerHomeHeroPart({ id: "Not Allowed", load: async () => null })).toThrow();
  });

  it("replaces an earlier part with the same id, and the way back takes only its own part away", () => {
    register("one", async () => "first");
    const removeSecond = registerHomeHeroPart({ id: "one", load: async () => "second" });
    expect(homeHeroPartsOf()).toHaveLength(1);
    removers[0]();
    expect(homeHeroPartsOf()).toHaveLength(1);
    removeSecond();
    expect(homeHeroPartsOf()).toHaveLength(0);
  });
});

describe("what a load draws", () => {
  it("the lines of the parts in the order they were registered, leaving out a part with nothing to say", async () => {
    register("a", async () => "6 commitments due this week");
    register("b", async () => null);
    register("c", async () => "2 risks to review");
    expect(await loadHomeHeroLines(homeHeroPartsOf())).toEqual(["6 commitments due this week", "2 risks to review"]);
  });

  it.each(["not_allowed", "not_found", "unavailable"] as const)("a %s read draws no line and does not hide the others", async (kind) => {
    register("a", async () => { throw new RecordsProblem(kind); });
    register("b", async () => "still here");
    expect(await loadHomeHeroLines(homeHeroPartsOf())).toEqual(["still here"]);
  });

  it("a line that is empty text is not drawn", async () => {
    register("a", async () => "");
    expect(await loadHomeHeroLines(homeHeroPartsOf())).toEqual([]);
  });
});
