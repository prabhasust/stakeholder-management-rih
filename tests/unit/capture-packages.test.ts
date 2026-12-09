// F-018 T063 (TS-34; FR-026, FR-039, NFR-SEC-A07): what the Teams package holds, and what no build output may hold. The
// Outlook add-in is not built until DEC-F018-13 is approved, so no file of it and no office.js address may appear.
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { packageTeamsApp } from "../../scripts/teams-app/package-teams-app";
import { buildWebApp, readBuiltFiles } from "../helpers/web-build";

const PROFILE_PATH = "tests/fixtures/environment-profiles/simulated.json";
const HUB_ADDRESS = "https://hub.hub-sim.example";
const OUTLOOK_TRACES = /appsforoffice\.microsoft\.com|office\.js|<OfficeApp|MailApp/i;
// A secret or an application permission would be named by one of these.
const SECRET_OR_APPLICATION_PERMISSION = /client_?secret|password|private[ _-]?key|api[ _-]?key|\.default|graph\.microsoft|"authorization"|resourceSpecific/i;

const profile = JSON.parse(readFileSync(PROFILE_PATH, "utf8")) as { identity: { webClientId: string; backendAudience: string } };
let folder: string;
let manifest: Record<string, unknown>;
let manifestText: string;

beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), "srih-teams-app-"));
  packageTeamsApp({ profilePath: PROFILE_PATH, hubAddress: HUB_ADDRESS, outputFolder: folder });
  manifestText = readFileSync(join(folder, "manifest.json"), "utf8");
  manifest = JSON.parse(manifestText) as Record<string, unknown>;
});

afterAll(() => rmSync(folder, { recursive: true, force: true }));

/** Width and height of a PNG, from its header. */
function sizeOf(file: string): [number, number] {
  const bytes = readFileSync(join(folder, file));
  expect(bytes.subarray(1, 4).toString()).toBe("PNG");
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
}

describe("fr_026 the Teams app package", () => {
  it("has one personal tab on the hub's address, with F-010's host values", () => {
    expect(manifest.staticTabs).toEqual([
      expect.objectContaining({ contentUrl: `${HUB_ADDRESS}/?host=teams&theme={theme}&page=home`, scopes: ["personal"] }),
    ]);
    expect(manifest.validDomains).toEqual(["hub.hub-sim.example"]);
  });

  it("asks for single sign-on to the hub's own API only, with no bot, message extension or permission", () => {
    expect(manifest.webApplicationInfo).toEqual({ id: profile.identity.webClientId, resource: profile.identity.backendAudience });
    for (const part of ["bots", "composeExtensions", "permissions", "devicePermissions", "authorization", "connectors"]) {
      expect(manifest).not.toHaveProperty(part);
    }
    expect(manifestText).not.toMatch(SECRET_OR_APPLICATION_PERMISSION);
    // Every address in the manifest is the hub's own, apart from the manifest format's published address.
    const addresses = manifestText.match(/https:\/\/[^"/]+/g) ?? [];
    expect([...new Set(addresses)].sort()).toEqual(["https://developer.microsoft.com", HUB_ADDRESS]);
  });

  it("carries the two icons Teams asks for", () => {
    expect(manifest.icons).toEqual({ color: "color.png", outline: "outline.png" });
    expect(sizeOf("color.png")).toEqual([192, 192]);
    expect(sizeOf("outline.png")).toEqual([32, 32]);
  });

  it("refuses a hub address that is not https", () => {
    expect(() => packageTeamsApp({ profilePath: PROFILE_PATH, hubAddress: "http://hub.hub-sim.example", outputFolder: folder }))
      .toThrow(/https/);
  });

  it("only writes files: the script installs and deploys nothing", () => {
    const script = readFileSync("scripts/teams-app/package-teams-app.ts", "utf8");
    expect(script).not.toMatch(/child_process|fetch\(|node:https|node:http/);
  });
});

describe("fr_039 no Outlook add-in until DEC-F018-13 is approved", () => {
  it("has no add-in folder and no add-in package command", () => {
    expect(existsSync("apps/outlook-add-in")).toBe(false);
    const { scripts } = JSON.parse(readFileSync("package.json", "utf8")) as { scripts: Record<string, string> };
    expect(Object.keys(scripts)).not.toContain("package:outlook-add-in");
  });

  it("puts no add-in file and no office.js address in the web build or the Teams package", async () => {
    const webBuild = await buildWebApp();
    try {
      const files = [...readBuiltFiles(webBuild), ...readBuiltFiles(folder)];
      expect(files.length).toBeGreaterThan(3);
      for (const file of files) {
        expect(file.path).not.toMatch(/add-?in|manifest\.xml/i);
        expect(file.text, file.path).not.toMatch(OUTLOOK_TRACES);
      }
    } finally {
      rmSync(webBuild, { recursive: true, force: true });
    }
  }, 120_000);
});
