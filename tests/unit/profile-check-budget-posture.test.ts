// TS-12 TS-13 FR-010 FR-013 FR-015 D-05: budget, network posture and working hours rules.
import { describe, expect, it } from "vitest";
import { checkProfile } from "../../scripts/profile-check/check-profile";
import { JsonObject, loadFixture, removeAt, setAt } from "../fixtures/f011/build-profile";

const reasonsOf = (profile: JsonObject) => checkProfile(profile, "p.json").reasons;
const has = (profile: JsonObject, code: string, field: string) => reasonsOf(profile).some((reason) => reason.code === code && reason.field === field);

describe("TS-12 FR-010 every environment and the hub has a budget with recipients", () => {
  it.each(["/environments/0", "/mockHub"])("no monthlyAmount at %s gives budget-missing", (base) => {
    expect(has(removeAt(loadFixture("ust-internal"), `${base}/budget/monthlyAmount`), "budget-missing", `${base}/budget/monthlyAmount`)).toBe(true);
  });

  it.each(["/environments/0", "/mockHub"])("empty alertRecipients at %s gives alert-recipient-missing", (base) => {
    expect(has(setAt(loadFixture("ust-internal"), `${base}/budget/alertRecipients`, []), "alert-recipient-missing", `${base}/budget/alertRecipients`)).toBe(true);
  });

  it("a budget with an amount and a recipient is not refused", () => {
    expect(checkProfile(loadFixture("ust-internal"), "p.json").result).toBe("accepted");
  });
});

describe("TS-13 FR-013 D-05 a client profile is private; a UST profile may be service-restricted", () => {
  it("kind client with service-restricted gives posture-not-private naming the environment field", () => {
    expect(has(setAt(loadFixture("client"), "/environments/2/networkPosture", "service-restricted"), "posture-not-private", "/environments/2/networkPosture")).toBe(true);
  });

  it("kind ust-internal with service-restricted is accepted", () => {
    expect(checkProfile(loadFixture("ust-internal"), "p.json").result).toBe("accepted");
  });
});

describe("TS-13 FR-003 FR-015 working hours depend on the environment type", () => {
  const hours = { days: ["Mon"], start: "07:00", end: "19:00", timeZone: "Australia/Sydney" };

  it("working hours on a Production environment give working-hours-not-allowed", () => {
    expect(has(setAt(loadFixture("client"), "/environments/3/workingHours", hours), "working-hours-not-allowed", "/environments/3/workingHours")).toBe(true);
  });

  it("no working hours on a non-Production environment give working-hours-not-allowed", () => {
    expect(has(removeAt(loadFixture("client"), "/environments/0/workingHours"), "working-hours-not-allowed", "/environments/0/workingHours")).toBe(true);
  });

  it("no working hours on the mock hub give working-hours-not-allowed", () => {
    expect(has(removeAt(loadFixture("ust-internal"), "/mockHub/workingHours"), "working-hours-not-allowed", "/mockHub/workingHours")).toBe(true);
  });

  it("a Production environment without working hours is fine", () => {
    expect(checkProfile(loadFixture("client"), "p.json").result).toBe("accepted");
  });
});
