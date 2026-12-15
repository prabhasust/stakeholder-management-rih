// F-023 T039 (FR-004, FR-022, NFR-UX-04): the one mapping from a band's colour level to a tone of the design tokens.
// A band is always said in words as well, and no band is said as "No band set".
import { describe, expect, it } from "vitest";
import { bandToneOf, bandWordsOf } from "./band-colours";

describe("T039 band colours (FR-004)", () => {
  it("fr_004 green, amber, red and none take the good, cooling, risk and card tones", () => {
    const toneOf = (colourLevel: "green" | "amber" | "red") => bandToneOf({ id: "b", name: "Any name", colourLevel });
    expect([toneOf("green"), toneOf("amber"), toneOf("red"), bandToneOf(null)]).toEqual(["good", "cooling", "risk", "card"]);
  });

  it("nfr_ux_04 the band is named in words", () => {
    expect(bandWordsOf({ id: "b", name: "High", colourLevel: "red" })).toBe("High");
    expect(bandWordsOf(null)).toBe("No band set");
  });
});
