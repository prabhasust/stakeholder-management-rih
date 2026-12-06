// F-050 T013 part A (FR-017, FR-018, FS 9.6; data-model.md section 3): what the backend tells the trust strip about a
// record. The words are the answer key's; here only the derivation rules are checked, one rule at a time.
import { describe, expect, it } from "vitest";
import { buildTrustFacts } from "./trust-facts";

const phraseFor = (ringFence: string, sensitivity: string) => `phrase for ${ringFence} and ${sensitivity}`;
const facts = (row: Record<string, unknown>) => buildTrustFacts({ scope: "network", sensitivity: "general", ...row }, phraseFor);

describe("source (data-model 3.2, first match wins)", () => {
  it("fr_017 an internal person comes from the directory, even when other fields say email", () => {
    expect(facts({ personType: "internal", sourceType: "email" }).source).toBe("directory");
  });
  it("fr_017 an email or calendar record says so", () => {
    expect(facts({ sourceType: "email" }).source).toBe("email");
    expect(facts({ sourceType: "calendar" }).source).toBe("calendar");
  });
  it("fr_017 a record written by a migration batch is imported", () => {
    expect(facts({ migrationBatch: "5eed0000-0000-4000-8000-000000000001" }).source).toBe("imported");
  });
  it("fr_017 anything else is hub, and the free-text source field is never used", () => {
    expect(facts({}).source).toBe("hub");
    expect(facts({ source: "email" }).source).toBe("hub");
    expect(facts({ source: "From the directory" }).source).toBe("hub");
  });
});

describe("checked (data-model 3.3, first match wins)", () => {
  it("fr_018 AI-suggested fields come first", () => {
    expect(buildTrustFacts({ scope: "network", sensitivity: "general", verified: false, sourceType: "email" }, phraseFor, ["summary"]).checked).toBe("ai-suggested");
  });
  it("fr_017 an unverified record, or one from the directory, is not checked by a person", () => {
    expect(facts({ verified: false }).checked).toBe("not-checked");
    expect(facts({ personType: "internal" }).checked).toBe("not-checked");
  });
  it("fr_017 email, calendar and imported records are confirmed; any other is entered", () => {
    expect(facts({ sourceType: "email" }).checked).toBe("confirmed");
    expect(facts({ sourceType: "calendar" }).checked).toBe("confirmed");
    expect(facts({ migrationBatch: "5eed0000-0000-4000-8000-000000000001" }).checked).toBe("confirmed");
    expect(facts({}).checked).toBe("entered");
  });
});

describe("the other fields", () => {
  it("fr_017 unverified is true only for a stored false; a table with no verified field gives false", () => {
    expect(facts({ verified: false }).unverified).toBe(true);
    expect(facts({ verified: true }).unverified).toBe(false);
    expect(facts({}).unverified).toBe(false);
  });
  it("fr_017 sourceLink is null and aiSuggestedFields is empty on a merged door", () => {
    const result = facts({ sourceType: "email" });
    expect(result.sourceLink).toBeNull();
    expect(result.aiSuggestedFields).toEqual([]);
  });
  it("fr_017 whoCanSee is the resolver's phrase for the ring fence and sensitivity, and only that phrase leaves", () => {
    const asked: string[] = [];
    const result = buildTrustFacts({ scope: "retail-facing", sensitivity: "restricted" }, (ringFence, sensitivity) => {
      asked.push(`${ringFence}/${sensitivity}`);
      return "Words only.";
    });
    expect(asked).toEqual(["retail-facing/restricted"]);
    expect(result.whoCanSee).toBe("Words only.");
    expect(JSON.stringify(result)).not.toMatch(/retail-facing/);
  });
  it("fr_017 a record with no readable ring fence or sensitivity asks the resolver with an unknown ring fence and the most restrictive sensitivity", () => {
    expect(buildTrustFacts({}, phraseFor).whoCanSee).toBe("phrase for unknown and restricted");
  });
  it("fr_017 the reply holds exactly the six contract fields", () => {
    expect(Object.keys(facts({})).sort()).toEqual(["aiSuggestedFields", "checked", "source", "sourceLink", "unverified", "whoCanSee"]);
  });
});
