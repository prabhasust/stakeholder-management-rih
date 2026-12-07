// T006 part B (F-050 TS-23; FR-005, FR-017, G3 condition 1; threat T-02): the backend-only trustStrip.whoCanSee setting.
// The loader accepts it only in a 1.4.0 profile, at most 12 rows, one per (ring fence, sensitivity) pair, each phrase
// at most 200 characters; it refuses a phrase that names a scope, in any case, or that holds a ring-fence code as a
// whole word or code token (not as part of a longer word); and a missing row gives the fixed fallback phrase.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ProfileError, parseEnvironmentProfile, whoCanSeeResolverOf } from "./environment-profile";

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- the test changes nested fixture fields

const FALLBACK = "Only people with access to these records can see this.";
const RING_FENCES = ["network", "retail-facing", "network-and-retail-facing", "hub-wide"] as const;
const SENSITIVITIES = ["general", "sensitive", "restricted"] as const;

const fixture = (): Json => JSON.parse(readFileSync("tests/fixtures/environment-profiles/simulated.json", "utf8")) as Json;
const row = (ringFence: string, sensitivity: string, value: string) => ({ ringFence, sensitivity, phrase: { value, status: "placeholder" } });

/** The simulated fixture as a 1.4.0 profile with the given rows. */
function profileWith(rows: unknown[], schemaVersion = "1.4.0"): Json {
  return { ...fixture(), schemaVersion, trustStrip: { whoCanSee: rows } };
}

const refusal = (profile: Json): string => {
  try {
    parseEnvironmentProfile(profile);
  } catch (error) {
    if (error instanceof ProfileError) return error.message;
    throw error;
  }
  return "";
};

describe("trustStrip in the profile loader (TS-23)", () => {
  it("accepts it in a 1.4.0 profile and refuses it in a 1.3.0 profile", () => {
    expect(refusal(profileWith([row("network", "general", "People who work on this area can see this.")]))).toBe("");
    expect(refusal(profileWith([row("network", "general", "People who work on this area can see this.")], "1.3.0"))).not.toBe("");
  });

  it("accepts the fixture profiles of this build: 12 rows, one per pair", () => {
    for (const file of ["simulated", "simulated-local", "second-brand"]) {
      const profile = JSON.parse(readFileSync(`tests/fixtures/environment-profiles/${file}.json`, "utf8")) as Json;
      expect(refusal(profile), file).toBe("");
      if (file !== "second-brand") expect(profile.trustStrip.whoCanSee, file).toHaveLength(12);
    }
  });

  it("refuses more than 12 rows", () => {
    const thirteen = Array.from({ length: 13 }, (_, index) => row(RING_FENCES[index % 4], SENSITIVITIES[index % 3], `Phrase number ${index}.`));
    expect(refusal(profileWith(thirteen))).not.toBe("");
  });

  it("refuses a repeated (ring fence, sensitivity) pair", () => {
    expect(refusal(profileWith([row("network", "general", "One."), row("network", "general", "Two.")]))).toContain("trustStrip.whoCanSee");
  });

  it.each(["scope", "Scope", "SCOPE", "Who can see: the scope of this record"])("refuses a phrase holding %s, with the fixed message", (phrase) => {
    expect(refusal(profileWith([row("network", "general", phrase.includes(" ") ? phrase : `Anyone in this ${phrase} can see this.`)]))).toBe("The setting trustStrip.whoCanSee must not name a scope.");
  });

  // The hyphenated codes are never ordinary words, so each is refused wherever it stands as a whole token, any case.
  it.each(["retail-facing", "network-and-retail-facing", "hub-wide", "HUB-WIDE", "Retail-Facing"])("refuses a phrase holding the ring-fence code %s as a whole token", (code) => {
    expect(refusal(profileWith([row("network", "general", `People in ${code} can see this.`)]))).toBe("The setting trustStrip.whoCanSee must not name a scope.");
  });

  // The bare code "network" is also an ordinary word, so it is refused only in code form: alone, quoted, or joined to
  // a code character. ASSUMPTION recorded in implementation-notes.md (the task text asks to refuse the word as a whole
  // word and also to accept "People who work on the network can see this."; both cannot hold for running text).
  it.each(["network", "Network.", '`network`', '"network"', "network:general", "scope=network"])("refuses the bare code network in code form: %s", (phrase) => {
    expect(refusal(profileWith([row("network", "general", phrase)]))).toBe("The setting trustStrip.whoCanSee must not name a scope.");
  });

  it("accepts an ordinary phrase that uses the word network, and one that holds networking as a substring", () => {
    expect(refusal(profileWith([row("network", "general", "People who work on the network can see this.")]))).toBe("");
    expect(refusal(profileWith([row("network", "general", "People who do networking work can see this.")]))).toBe("");
  });

  it("refuses a phrase over 200 characters", () => {
    expect(refusal(profileWith([row("network", "general", "x".repeat(201))]))).not.toBe("");
    expect(refusal(profileWith([row("network", "general", "x".repeat(200))]))).toBe("");
  });
});

describe("resolving the phrase (FR-017)", () => {
  it("gives the row's phrase for its pair and the fixed fallback for any other pair", () => {
    const profile = parseEnvironmentProfile(profileWith([row("network", "general", "People who work on this area can see this.")]));
    const resolve = whoCanSeeResolverOf(profile);
    expect(resolve("network", "general")).toBe("People who work on this area can see this.");
    expect(resolve("hub-wide", "restricted")).toBe(FALLBACK);
  });

  it("gives the fallback for every pair when the setting is missing", () => {
    const resolve = whoCanSeeResolverOf(parseEnvironmentProfile(fixtureAs130()));
    for (const ringFence of RING_FENCES) for (const sensitivity of SENSITIVITIES) expect(resolve(ringFence, sensitivity)).toBe(FALLBACK);
  });
});

function fixtureAs130(): Json {
  const profile = fixture();
  delete profile.trustStrip;
  return { ...profile, schemaVersion: "1.3.0" };
}
