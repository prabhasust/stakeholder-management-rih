// `npm run package:teams-app` (F-018 FR-026; ADR-F018-05): fills the Teams manifest template from an environment profile
// and writes it with its two icons to dist/teams-app/. It only writes files. A person zips and loads them in a sandbox.
//
// The profile has no field for the hub's web address, so it comes from SRIH_HUB_ADDRESS. Without it the package names a
// placeholder address that serves nothing.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DESIGN_TOKENS } from "../../packages/design-tokens";
import { colourIcon, outlineIcon } from "./make-icons";

const TEMPLATE_PATH = "apps/teams-app/manifest.template.json";
const DEFAULT_PROFILE_PATH = "tests/fixtures/environment-profiles/simulated.json";
const PLACEHOLDER_HUB_ADDRESS = "https://hub.hub-sim.example";
/** Teams allows this many characters in an app's short name. */
const MAX_SHORT_NAME = 30;

interface Profile {
  identity: { webClientId: string; backendAudience: string };
  shell: { appName: { value: string } };
}

export interface TeamsAppOptions {
  profilePath: string;
  hubAddress: string;
  outputFolder: string;
}

export function packageTeamsApp({ profilePath, hubAddress, outputFolder }: TeamsAppOptions): void {
  const hub = new URL(hubAddress);
  if (hub.protocol !== "https:") throw new Error("The hub address must start with https.");
  const profile = JSON.parse(readFileSync(profilePath, "utf8")) as Profile;
  const accentColour = DESIGN_TOKENS.sets.light["color.brand.primary"].value;

  const values: Record<string, string> = {
    clientId: profile.identity.webClientId,
    apiResource: profile.identity.backendAudience,
    appName: profile.shell.appName.value.slice(0, MAX_SHORT_NAME),
    hubAddress: hub.origin,
    hubHost: hub.host,
    accentColour,
  };
  // A name in braces that is not listed above, such as {theme}, is left for Teams to fill in.
  const manifest = readFileSync(TEMPLATE_PATH, "utf8").replace(
    /\{(\w+)\}/g,
    (placeholder, name: string) => (name in values ? JSON.stringify(values[name]).slice(1, -1) : placeholder),
  );

  mkdirSync(outputFolder, { recursive: true });
  writeFileSync(join(outputFolder, "manifest.json"), manifest);
  writeFileSync(join(outputFolder, "color.png"), colourIcon(accentColour));
  writeFileSync(join(outputFolder, "outline.png"), outlineIcon());
}

if (process.argv[1]?.endsWith("package-teams-app.ts")) {
  const outputFolder = "dist/teams-app";
  const hubAddress = process.env.SRIH_HUB_ADDRESS ?? PLACEHOLDER_HUB_ADDRESS;
  packageTeamsApp({ profilePath: process.env.SRIH_PROFILE ?? DEFAULT_PROFILE_PATH, hubAddress, outputFolder });
  console.log(`Wrote the Teams package for ${hubAddress} to ${outputFolder}/. Nothing was installed or deployed.`);
}
