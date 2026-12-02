// T005: settings for the background service (FR-002, D-Q2, D-A09, T-01).
import { describe, expect, it } from "vitest";
import { loadSettings, parseSchedule } from "../../services/background/src/settings";

describe("background settings", () => {
  it("reads the client trigger rule when no environment profile is set", () => {
    const settings = loadSettings({});
    expect(settings.triggerRule).toBe("client");
    expect(settings.isClientEnvironment).toBe(true);
  });

  it("keeps the client rule when no profile is set, even if the simulation rule is requested", () => {
    const settings = loadSettings({ JOB_TRIGGER_RULE: "simulation" });
    expect(settings.triggerRule).toBe("client");
    expect(settings.requestedTriggerRule).toBe("simulation");
  });

  it("reads the simulation rule under the simulation profile and the UST pilot profile", () => {
    for (const profile of ["simulation", "ust-pilot"]) {
      const settings = loadSettings({ ENVIRONMENT_PROFILE: profile, JOB_TRIGGER_RULE: "simulation" });
      expect(settings.triggerRule).toBe("simulation");
      expect(settings.isClientEnvironment).toBe(false);
    }
  });

  it("defaults to the client rule when a simulation profile names no rule", () => {
    expect(loadSettings({ ENVIRONMENT_PROFILE: "simulation" }).triggerRule).toBe("client");
  });

  it("refuses an unknown profile or an unknown rule with an explicit error", () => {
    expect(() => loadSettings({ ENVIRONMENT_PROFILE: "staging" })).toThrow(/ENVIRONMENT_PROFILE/);
    expect(() => loadSettings({ ENVIRONMENT_PROFILE: "simulation", JOB_TRIGGER_RULE: "open" })).toThrow(/JOB_TRIGGER_RULE/);
  });

  it("reads the control port and the per-minute rate limit from settings", () => {
    const settings = loadSettings({ JOB_CONTROL_PORT: "3555", JOB_CONTROL_RATE_LIMIT_PER_MINUTE: "3" });
    expect(settings.controlPort).toBe(3555);
    expect(settings.rateLimitPerMinute).toBe(3);
    expect(loadSettings({}).rateLimitPerMinute).toBe(60);
  });

  it("rejects a schedule whose interval is outside 1 to 10080 minutes", () => {
    for (const everyMinutes of [0, -5, 10081, 1.5]) {
      expect(() => parseSchedule("2026-12-01T00:00:00Z", everyMinutes)).toThrow(/everyMinutes/);
    }
    expect(parseSchedule("2026-12-01T00:00:00Z", 10080).everyMinutes).toBe(10080);
  });

  it("rejects a schedule anchor that is not a date-time", () => {
    expect(() => parseSchedule("tomorrow", 60)).toThrow(/anchor/);
  });
});
