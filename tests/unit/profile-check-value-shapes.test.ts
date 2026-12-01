// TS-04 FR-007 and TS-14 FR-025 (research R-10, normative): secret and identifier shapes, and the labels near them.
import { describe, expect, it } from "vitest";
import { checkProfile, formatText } from "../../scripts/profile-check/check-profile";
import { SECRET_MARKER, loadFixture, secretPropertyNames, secretShapes, setAt } from "../fixtures/f011/build-profile";

const OWNER = "/environments/0/tags/owner";
const reasonsOf = (profile: object) => checkProfile(profile, "p.json").reasons;

describe("TS-04 FR-007 secret shapes are refused and never echoed", () => {
  it.each(secretShapes())("$label in a free-text field gives secret-value", ({ value }) => {
    const result = checkProfile(setAt(loadFixture("ust-internal"), OWNER, value), "p.json");
    expect(result.result).toBe("refused");
    expect(result.reasons.some((reason) => reason.code === "secret-value" && reason.field === OWNER)).toBe(true);
  });

  it.each(secretShapes())("$label appears in neither the text nor the JSON output", ({ value }) => {
    const result = checkProfile(setAt(loadFixture("ust-internal"), OWNER, value), "p.json");
    for (const output of [formatText(result), JSON.stringify(result)]) {
      expect(output).not.toContain(SECRET_MARKER);
      expect(output).not.toContain(value);
    }
  });

  it.each(secretPropertyNames())("a property named %s gives secret-value naming the property", (name) => {
    const profile = setAt(loadFixture("ust-internal"), `/environments/0/${name}`, "x");
    const hit = reasonsOf(profile).find((reason) => reason.code === "secret-value");
    expect(hit?.field).toBe(`/environments/0/${name}`);
  });
});

describe("TS-14 FR-025 identifier shapes are refused and never echoed", () => {
  const shapes = [
    { label: "a GUID", value: ["11111111", "2222", "3333", "4444", "555555555555"].join("-") },
    { label: "a mailbox", value: ["someone", "@", "example", ".invalid"].join("") },
    { label: "a mail domain", value: ["mail", ".", "example", ".", "invalid"].join("") },
  ];

  it.each(shapes)("$label in tags.owner gives identifier-shaped-value without the value", ({ value }) => {
    const result = checkProfile(setAt(loadFixture("ust-internal"), OWNER, value), "p.json");
    expect(result.reasons.some((reason) => reason.code === "identifier-shaped-value" && reason.field === OWNER)).toBe(true);
    expect(formatText(result)).not.toContain(value);
    expect(JSON.stringify(result)).not.toContain(value);
  });

  it.each(["Platform Operations", "CC-1234", "Ops & Finance"])("the label %s is not refused", (label) => {
    const profile = setAt(setAt(loadFixture("ust-internal"), OWNER, label), "/environments/0/tags/costCentre", label);
    expect(checkProfile(profile, "p.json").result).toBe("accepted");
  });
});
