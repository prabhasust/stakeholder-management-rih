// TS-10 TS-43 TS-45 FR-003 FR-015 FR-016 FR-021 D-08 D-17: the mock hub's own fields and its links to the environments.
import { describe, expect, it } from "vitest";
import { checkProfile } from "../../scripts/profile-check/check-profile";
import { JsonObject, loadFixture, removeAt, setAt } from "../fixtures/f011/build-profile";

const reasonsOf = (profile: JsonObject) => checkProfile(profile, "p.json").reasons;

// Every field of the mock hub that FR-003 makes required, and the code a missing one gives.
const HUB_FIELDS = [
  "name", "subscription", "networkPosture", "addressSpace", "resourceNames", "recoveryResourceNames", "resourceSizes",
  "budget", "tags", "accessGroups", "securityEventDestination", "deployingIdentity", "workingHours", "mockKeyName",
  "servedEnvironments", "accessGroups/securityReaders", "recoveryResourceNames/keyVault",
];

describe("TS-10 FR-003 a mock hub missing a required field names it", () => {
  it.each(HUB_FIELDS)("without %s: one field-missing for that field", (field) => {
    const pointer = `/mockHub/${field}`;
    const hits = reasonsOf(removeAt(loadFixture("ust-internal"), pointer)).filter((reason) => reason.code === "field-missing" && reason.field === pointer);
    expect(hits).toHaveLength(1);
  });

  it("without all of them at once: one field-missing per field, and region-missing for the two regions", () => {
    let profile = loadFixture("ust-internal");
    const top = HUB_FIELDS.filter((field) => !field.includes("/"));
    for (const field of top) profile = removeAt(profile, `/mockHub/${field}`);
    profile = removeAt(removeAt(profile, "/mockHub/primaryRegion"), "/mockHub/recoveryRegion");
    const reasons = reasonsOf(profile);
    for (const field of top) {
      expect(reasons.filter((reason) => reason.code === "field-missing" && reason.field === `/mockHub/${field}`), field).toHaveLength(1);
    }
    expect(reasons.filter((reason) => reason.code === "region-missing")).toHaveLength(2);
  });
});

describe("TS-10 FR-021 the hub serves only environments of the profile", () => {
  it("a served environment that is not in the profile gives served-environment-unknown", () => {
    const hit = reasonsOf(setAt(loadFixture("ust-internal"), "/mockHub/servedEnvironments", ["SIM-DEV", "SIM-NOPE"])).find((reason) => reason.code === "served-environment-unknown");
    expect(hit?.field).toBe("/mockHub/servedEnvironments/1");
  });
});

describe("TS-43 FR-016 D-08 a UST environment sends security events to its own log store", () => {
  it("naming another environment's log store gives log-store-mismatch", () => {
    const profile = setAt(loadFixture("ust-internal"), "/environments/0/securityEventDestination", "log-srih-sim-int");
    expect(reasonsOf(profile).some((reason) => reason.code === "log-store-mismatch" && reason.field === "/environments/0/securityEventDestination")).toBe(true);
  });

  it("the hub's destination must be its own log store too", () => {
    const profile = setAt(loadFixture("ust-internal"), "/mockHub/securityEventDestination", "log-srih-sim-dev");
    expect(reasonsOf(profile).some((reason) => reason.code === "log-store-mismatch" && reason.field === "/mockHub/securityEventDestination")).toBe(true);
  });

  it("a client profile's reference destination is not tested against a log store", () => {
    expect(reasonsOf(loadFixture("client")).some((reason) => reason.code === "log-store-mismatch")).toBe(false);
  });
});

describe("TS-45 FR-015 D-17 the hub's working hours cover every served environment", () => {
  const hubHours = (change: object) => setAt(loadFixture("ust-internal"), "/mockHub/workingHours", { days: ["Mon", "Tue", "Wed", "Thu", "Fri"], start: "07:00", end: "19:00", timeZone: "Australia/Sydney", ...change });

  it.each([
    ["a day the environment works is missing", { days: ["Mon", "Tue", "Wed", "Thu"] }],
    ["the hub starts later", { start: "08:00" }],
    ["the hub ends earlier", { end: "18:00" }],
    ["the time zone differs", { timeZone: "Australia/Perth" }],
  ])("%s", (_name, change) => {
    const reasons = reasonsOf(hubHours(change)).filter((reason) => reason.code === "hub-hours-not-covering");
    expect(reasons).toHaveLength(3);
    expect(reasons.map((reason) => reason.field)).toEqual(Array(3).fill("/mockHub/workingHours"));
    expect(reasons.map((reason) => reason.otherField)).toEqual([0, 1, 2].map((index) => `/environments/${index}/workingHours`));
  });

  it("equal hours are accepted, and wider hub hours are accepted", () => {
    expect(reasonsOf(hubHours({})).some((reason) => reason.code === "hub-hours-not-covering")).toBe(false);
    expect(reasonsOf(hubHours({ days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], start: "06:00", end: "20:00" })).some((reason) => reason.code === "hub-hours-not-covering")).toBe(false);
  });
});
