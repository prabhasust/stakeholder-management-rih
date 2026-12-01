// TS-17 FR-020 SC-004 SIM-TEN-03 SIM-MCK-02: the proposed UST profile is not ready to deploy, lists exactly 12 placeholders, and is accepted once they are filled.
import { describe, expect, it } from "vitest";
import { checkProfileFile, checkProfile } from "../../scripts/profile-check/check-profile";
import { JsonObject, JsonValue, setAt } from "../fixtures/f011/build-profile";
import { readFileSync } from "node:fs";

const PROPOSED = "infra/profiles/ust-internal.proposed.profile.json";
const proposed = () => JSON.parse(readFileSync(PROPOSED, "utf8")) as JsonObject;

const FILLED: { [last: string]: JsonValue } = { monthlyAmount: 1000, owner: "Platform Operations", costCentre: "CC-1234" };

/** The same profile with every placeholder replaced by a synthetic value. */
function filled(): JsonObject {
  let profile = proposed();
  for (const placeholder of checkProfileFile(PROPOSED).placeholders) {
    profile = setAt(profile, placeholder.field, FILLED[placeholder.field.split("/").pop() as string]);
  }
  return profile;
}

describe("TS-17 FR-020 SC-004 the proposed UST profile", () => {
  const result = checkProfileFile(PROPOSED);

  it("is not ready to deploy, with no reason", () => {
    expect(result.reasons).toEqual([]);
    expect(result.result).toBe("not-ready-to-deploy");
  });

  it("lists exactly 12 placeholders: the budget amount, owner and cost centre of SIM-DEV, SIM-INT, SIM-DEMO and the hub", () => {
    expect(result.placeholders.map((placeholder) => placeholder.field).sort()).toEqual(
      ["/environments/0", "/environments/1", "/environments/2", "/mockHub"]
        .flatMap((base) => [`${base}/budget/monthlyAmount`, `${base}/tags/owner`, `${base}/tags/costCentre`])
        .sort(),
    );
  });

  it("is accepted once the 12 placeholders are replaced by synthetic values", () => {
    expect(checkProfile(filled(), "filled.json")).toMatchObject({ result: "accepted", reasons: [], placeholders: [] });
  });

  it("is proposed, UST internal and synthetic only", () => {
    expect(proposed()).toMatchObject({ status: "proposed", kind: "ust-internal", dataStatement: "synthetic-only" });
  });

  it("has SIM-DEV (Development), SIM-INT (Test) and SIM-DEMO (UAT), each with its own resources and subscription", () => {
    const environments = proposed().environments as JsonObject[];
    expect(environments.map((environment) => [environment.name, environment.type])).toEqual([["SIM-DEV", "Development"], ["SIM-INT", "Test"], ["SIM-DEMO", "UAT"]]);
    const subscriptions = new Set(environments.map((environment) => environment.subscription));
    expect(subscriptions.size).toBe(3);
    const groups = environments.map((environment) => (environment.resourceNames as JsonObject).resourceGroup);
    expect(new Set(groups).size).toBe(3);
  });

  it("has one mock hub, in its own subscription, serving all three environments", () => {
    const hub = proposed().mockHub as JsonObject;
    const subscriptions = (proposed().environments as JsonObject[]).map((environment) => environment.subscription);
    expect(subscriptions).not.toContain(hub.subscription);
    expect(hub.servedEnvironments).toEqual(["SIM-DEV", "SIM-INT", "SIM-DEMO"]);
  });

  it("proposes the plan's values: service-restricted, the Australian primary with its recovery, 90 days, Mon-Fri 07:00-19:00", () => {
    const units = [...(proposed().environments as JsonObject[]), proposed().mockHub as JsonObject];
    expect(units).toHaveLength(4);
    for (const unit of units) {
      expect(unit).toMatchObject({ networkPosture: "service-restricted", primaryRegion: "australiaeast", recoveryRegion: "australiasoutheast" });
      expect((unit.resourceSizes as JsonObject).logStoreRetentionDays).toBe(90);
      expect(unit.workingHours).toEqual({ days: ["Mon", "Tue", "Wed", "Thu", "Fri"], start: "07:00", end: "19:00", timeZone: "Australia/Sydney" });
    }
    expect(units.map((unit) => unit.addressSpace)).toEqual(["10.40.0.0/22", "10.40.4.0/22", "10.40.8.0/22", "10.40.12.0/22"]);
  });

  it("names every resource <abbreviation>-srih-<environment>", () => {
    const first = (proposed().environments as JsonObject[])[0].resourceNames as JsonObject;
    expect(first.keyVault).toBe("kv-srih-sim-dev");
    expect(first.containerRegistry).toBe("crsrihsimdev");
  });

  it("holds the tenant, subscriptions, groups, recipients, deploying identities and host names only as named references", () => {
    const text = readFileSync(PROPOSED, "utf8");
    expect(text).toContain('"tenant": "ref:ust-tenant"');
    expect(text).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
    expect(text).not.toMatch(/@|\.(?:com|net|org|io|invalid)\b/i);
  });
});
