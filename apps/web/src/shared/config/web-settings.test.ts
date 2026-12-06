// T006 part B (F-050 TS-23; FR-017, threat T-02): trustStrip is backend-only. The settings copy the web app receives
// has no trustStrip, nor any of its phrases, and the web settings type has no such property.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pickWebSettings, type WebSettings } from "./web-settings";

type Profile = Parameters<typeof pickWebSettings>[0];

const PHRASE = "People who work on this area can see this.";

function profileWithTrustStrip(): Profile & { trustStrip: unknown } {
  const profile = JSON.parse(readFileSync("tests/fixtures/environment-profiles/simulated.json", "utf8")) as Profile;
  return { ...profile, trustStrip: { whoCanSee: [{ ringFence: "network", sensitivity: "general", phrase: { value: PHRASE, status: "placeholder" } }] } };
}

describe("web settings (TS-23)", () => {
  it("never carries trustStrip or a phrase of it", () => {
    const settings = pickWebSettings(profileWithTrustStrip());
    const text = JSON.stringify(settings);
    expect(text).not.toContain("trustStrip");
    expect(text).not.toContain("whoCanSee");
    expect(text).not.toContain(PHRASE);
  });

  it("has no trustStrip property on its type", () => {
    // @ts-expect-error trustStrip is not a property of WebSettings: it stays on the server.
    const missing: WebSettings["trustStrip"] = undefined;
    expect(missing).toBeUndefined();
  });
});
