// TS-05 TS-06 TS-07 FR-008 FR-027 SC-006 NFR-ARC-01 NFR-ARC-04 NFR-INT-10 SIM-MCK-18: the rules that depend on the kind of profile.
import { describe, expect, it } from "vitest";
import { checkProfile } from "../../scripts/profile-check/check-profile";
import { JsonObject, JsonValue, loadFixture, removeAt, setAt } from "../fixtures/f011/build-profile";

const codesOf = (profile: JsonObject) => checkProfile(profile, "p.json").reasons.map((reason) => reason.code);

describe("TS-05 FR-008 a client profile holds no mock hub", () => {
  it("kind client with a mockHub is refused as simulation-in-client-profile", () => {
    const hub = loadFixture("ust-internal").mockHub as JsonValue;
    const reasons = checkProfile(setAt(loadFixture("client"), "/mockHub", hub), "p.json").reasons;
    expect(reasons.some((reason) => reason.code === "simulation-in-client-profile" && reason.field === "/mockHub")).toBe(true);
  });
});

describe("TS-06 FR-008 a UST internal profile is synthetic and has no production environment", () => {
  it("kind ust-internal without synthetic-only is refused as synthetic-statement-missing", () => {
    const profile = setAt(loadFixture("ust-internal"), "/dataStatement", "client-tenant-subscriptions");
    expect(codesOf(profile)).toContain("synthetic-statement-missing");
  });

  it.each(["LIVE-1", "SIM-DEV"])("an environment of type Production named %s is refused, naming its type", (name) => {
    let profile = setAt(loadFixture("ust-internal"), "/environments/0/type", "Production");
    profile = setAt(profile, "/environments/0/name", name);
    const reasons = checkProfile(profile, "p.json").reasons.filter((reason) => reason.code === "production-in-ust-internal");
    expect(reasons.map((reason) => reason.field)).toEqual(["/environments/0/type"]);
  });

  it("the refusal follows the type, not the name: a Development environment named LIVE-1 is not refused for production", () => {
    const profile = setAt(setAt(loadFixture("ust-internal"), "/environments/0/name", "LIVE-1"), "/environments/0/tags/environment", "LIVE-1");
    expect(codesOf(profile)).not.toContain("production-in-ust-internal");
  });

  it("a UST internal profile with no Production type is accepted", () => {
    expect(checkProfile(loadFixture("ust-internal"), "p.json").result).toBe("accepted");
  });
});

describe("TS-07 FR-027 a client profile has each of the four environment types", () => {
  it("a client profile without UAT and Production names both missing types", () => {
    const profile = removeAt(removeAt(loadFixture("client"), "/environments/3"), "/environments/2");
    const reasons = checkProfile(profile, "p.json").reasons.filter((reason) => reason.code === "environment-type-missing");
    expect(reasons).toHaveLength(2);
    expect(reasons.map((reason) => reason.message).join(" ")).toMatch(/UAT/);
    expect(reasons.map((reason) => reason.message).join(" ")).toMatch(/Production/);
  });

  it("a client profile without the client-tenant-subscriptions statement is refused", () => {
    expect(codesOf(setAt(loadFixture("client"), "/dataStatement", "synthetic-only"))).toContain("client-statement-missing");
  });

  it("a valid client profile with one environment of each type is accepted", () => {
    expect(checkProfile(loadFixture("client"), "p.json").result).toBe("accepted");
  });
});
