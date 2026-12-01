// TS-23 FR-022 SIM-MCK-14 SIM-ENV-05 SIM-TEN-08: local start needs no profile and no tenant.
// A guard test: this feature changes no local start code, so it passes from the start and fails only if a profile is ever required.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { startLocalPlaceholders } from "../../scripts/start-local";

describe("TS-23 FR-022 local start does not depend on the hosting feature", () => {
  it("there is no environments folder and no profile in this checkout", () => {
    expect(existsSync("environments")).toBe(false);
  });

  it("starts ready, within five minutes, with no profile and no tenant", () => {
    const started = Date.now();
    expect(startLocalPlaceholders([])).toBe(true);
    expect(Date.now() - started).toBeLessThan(5 * 60 * 1000);
  });

  // The local start may load the sign-in environment profile (F-004), which falls back to a fixture when a
  // person has placed none. What it must never need is the hosting feature: a hosting profile file, the
  // references file, or anything under infra/. The word "profile" alone is therefore no longer forbidden.
  it("scripts/start-local.ts reads no hosting profile, no references file and nothing under infra", () => {
    const text = readFileSync("scripts/start-local.ts", "utf8");
    expect(text).not.toMatch(/\.profile\.json|infra\/|references|hosting/i);
  });
});
