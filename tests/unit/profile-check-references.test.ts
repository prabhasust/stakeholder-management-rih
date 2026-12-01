// TS-09 TS-15 FR-025 D-04 D-11: a field that must be a named reference refuses anything else, and never echoes it.
import { describe, expect, it } from "vitest";
import { checkProfile, formatText } from "../../scripts/profile-check/check-profile";
import { loadFixture, setAt } from "../fixtures/f011/build-profile";

const LITERAL = "plain-literal-value";

const UST_REFERENCE_FIELDS = [
  "/tenant",
  "/environments/0/subscription",
  "/environments/0/accessGroups/readers/0",
  "/environments/0/accessGroups/securityReaders/0",
  "/environments/0/accessGroups/elevation/0",
  "/environments/0/budget/alertRecipients/0",
  "/environments/0/deployingIdentity",
  "/environments/0/entryPoint/hostName",
  "/mockHub/subscription",
  "/mockHub/accessGroups/readers/0",
  "/mockHub/budget/alertRecipients/0",
  "/mockHub/deployingIdentity",
];

describe("TS-09 FR-025 a literal where a reference belongs is refused", () => {
  it.each(UST_REFERENCE_FIELDS)("%s", (field) => {
    const result = checkProfile(setAt(loadFixture("ust-internal"), field, LITERAL), "p.json");
    const hits = result.reasons.filter((reason) => reason.field === field);
    expect(hits.map((reason) => reason.code)).toEqual(["literal-in-reference-field"]);
    expect(formatText(result)).not.toContain(LITERAL);
    expect(JSON.stringify(result)).not.toContain(LITERAL);
  });

  it("a named reference is accepted in each of those fields (the fixture itself)", () => {
    expect(checkProfile(loadFixture("ust-internal"), "p.json").result).toBe("accepted");
  });
});

describe("TS-15 FR-025 D-11 a client security-event destination is a named reference", () => {
  it("a literal destination in a client profile is refused and not printed", () => {
    const field = "/environments/0/securityEventDestination";
    const result = checkProfile(setAt(loadFixture("client"), field, LITERAL), "p.json");
    expect(result.reasons.filter((reason) => reason.field === field).map((reason) => reason.code)).toEqual(["literal-in-reference-field"]);
    expect(formatText(result)).not.toContain(LITERAL);
  });

  it("a UST internal destination is the environment's own log store name, not a reference", () => {
    expect(checkProfile(loadFixture("ust-internal"), "p.json").result).toBe("accepted");
  });
});
