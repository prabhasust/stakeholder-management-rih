// Web settings for tests: what the build would copy from a fixture profile (F-010). Used by tests that
// need a full `WebSettings` object and have no reason to build one by hand.
import { readFileSync } from "node:fs";
import { pickWebSettings, type WebSettings } from "../../apps/web/src/shared/config/web-settings";

/** The settings the build makes from one fixture profile, with any field changed by `overrides`. */
export function webSettingsFixture(profileName = "simulated", overrides: Partial<WebSettings> = {}): WebSettings {
  const profile = JSON.parse(readFileSync(`tests/fixtures/environment-profiles/${profileName}.json`, "utf8"));
  return { ...pickWebSettings(profile), ...overrides };
}
