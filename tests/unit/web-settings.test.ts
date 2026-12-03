// F-010 FR-002, FR-006, FR-010, FR-022, threat T-09: what the build copies from the profile into the browser.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pickWebSettings } from "../../apps/web/src/shared/config/web-settings";

type Profile = Parameters<typeof pickWebSettings>[0];
// Profile keeps each call type-checked; the Record part lets the test change nested fixture fields.
type Json = Profile & Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const profile = (name = "simulated"): Json =>
  JSON.parse(readFileSync(`tests/fixtures/environment-profiles/${name}.json`, "utf8")) as Json;

/** Every property name anywhere in a value, so a hidden group id or mapping cannot slip through. */
function allKeysAndStrings(value: unknown, found: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((item) => allKeysAndStrings(item, found));
  else if (value && typeof value === "object") {
    for (const [key, inner] of Object.entries(value)) {
      found.push(key);
      allKeysAndStrings(inner, found);
    }
  } else if (typeof value === "string") found.push(value);
  return found;
}

describe("pickWebSettings: environment mode (R-06)", () => {
  it("copies the mode unchecked, so a wrong value reaches the marker rule as it is", () => {
    expect(pickWebSettings(profile()).environmentMode).toBe("simulated");
    expect(pickWebSettings(profile("web-mode-sandbox")).environmentMode).toBe("sandbox");
    expect(pickWebSettings(profile("web-mode-unrecognised")).environmentMode).toBe("Live");
    const forty = { ...profile(), mode: 42 };
    expect(pickWebSettings(forty).environmentMode).toBe(42);
  });

  it("turns a missing mode into null", () => {
    expect(pickWebSettings(profile("web-mode-missing")).environmentMode).toBeNull();
  });
});

describe("pickWebSettings: shell settings", () => {
  it("copies the shell values the browser needs", () => {
    const settings = pickWebSettings(profile());
    const shell = profile().shell;
    expect(settings.shell.appName).toEqual(shell.appName);
    expect(settings.shell.logo).toEqual(shell.logo);
    expect(settings.shell.help).toEqual(shell.help);
    expect(settings.shell.supportContact).toEqual(shell.supportContact);
    expect(settings.shell.privacyNotice).toEqual(shell.privacyNotice);
    expect(settings.shell.acknowledgementOfCountry).toEqual(shell.acknowledgementOfCountry);
    expect(settings.shell.navigation).toEqual(shell.navigation);
  });

  it("copies the theme overrides of a second brand, and gives none when the profile has none", () => {
    expect(pickWebSettings(profile("second-brand")).shell.theme).toEqual(profile("second-brand").shell.theme);
    expect(pickWebSettings(profile()).shell.theme).toEqual({});
  });

  it("takes the build version from the argument and defaults it to local", () => {
    expect(pickWebSettings(profile(), "2026.12.3").buildVersion).toBe("2026.12.3");
    expect(pickWebSettings(profile()).buildVersion).toBe("local");
  });

  it("keeps F-004's settings", () => {
    const settings = pickWebSettings(profile());
    expect(settings.authority).toBe(profile().identity.trustedIssuer);
    expect(settings.clientId).toBe(profile().identity.webClientId);
    expect(settings.sessionTimeoutMinutes).toBe(30);
  });
});

describe("pickWebSettings: nothing about groups reaches the browser (T-09)", () => {
  it("holds no hubGroupIds, no hubGroupRoles and no group id anywhere", () => {
    const text = allKeysAndStrings(pickWebSettings(profile()));
    expect(text).not.toContain("hubGroupIds");
    expect(text).not.toContain("hubGroupRoles");
    for (const entry of (profile().identity as Record<string, unknown>).hubGroupIds as string[]) expect(text).not.toContain(entry);
  });
});

describe("pickWebSettings: refusals that stop the build with a plain message", () => {
  it("stops when the navigation rows are not the 15 catalogue items in order", () => {
    const missing = profile();
    missing.shell.navigation.pop();
    expect(() => pickWebSettings(missing)).toThrow(/shell\.navigation/);
    const swapped = profile();
    [swapped.shell.navigation[1], swapped.shell.navigation[2]] = [swapped.shell.navigation[2], swapped.shell.navigation[1]];
    expect(() => pickWebSettings(swapped)).toThrow(/shell\.navigation/);
  });

  it("stops when the logo path is not a same-origin /assets/ path", () => {
    for (const path of ["https://cdn.example/logo.svg", "//cdn.example/logo.svg", "/other/logo.svg", "/assets/../secret.svg"]) {
      const changed = profile();
      changed.shell.logo.path = path;
      expect(() => pickWebSettings(changed), path).toThrow(/shell\.logo\.path/);
    }
  });
});
