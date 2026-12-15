// Vite configuration for the web app (FR-002, NFR-002, NFR-ARC-11).
// - Serves HTTPS with the local certificate, TLS 1.2 or higher.
// - Copies only the allow-listed public settings out of the environment profile into the build.
// - Proxies /api to the backend over HTTPS, so the browser only ever talks to this origin and the issuer.
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { Agent } from "node:https";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import { pickWebSettings } from "./src/shared/config/web-settings";

const repositoryRoot = resolve(import.meta.dirname, "../..");
const certificate = readFileSync(resolve(repositoryRoot, ".local/tls/cert.pem"));
const key = readFileSync(resolve(repositoryRoot, ".local/tls/key.pem"));

const profilePath = resolve(repositoryRoot, process.env.SRIH_PROFILE ?? "tests/fixtures/environment-profiles/simulated.json");
// The profile is not checked here: the mode is copied as it is, so a wrong value shows the marker (F-010 R-06).
const settings = pickWebSettings(JSON.parse(readFileSync(profilePath, "utf8")), process.env.SRIH_BUILD_VERSION ?? "local");
const backendUrl = process.env.SRIH_WEB_BACKEND_URL ?? "https://127.0.0.1:4443";

// The only pages allowed to show the web app in a frame: Teams hosts (F-010 FR-028, threat T-19, DG-15).
// To be confirmed by the security lead against Microsoft's Teams tab guidance in sandbox mode (H6). This sets the header
// for the local dev and preview servers only; F-011 owns the value on the hosted site.
const TEAMS_FRAME_ANCESTORS = [
  "teams.microsoft.com",
  "*.teams.microsoft.com",
  "teams.cloud.microsoft",
  "*.cloud.microsoft",
  "*.office.com",
  "*.microsoft365.com",
];
const securityHeaders = { "Content-Security-Policy": `frame-ancestors ${TEAMS_FRAME_ANCESTORS.join(" ")}` };

// The address and proxy the dev server and the preview server share. The identity mock has this address registered as
// the app's redirect address, so both use it (never at the same time).
const localServer = {
  host: "127.0.0.1",
  port: 5173,
  strictPort: true,
  https: { key, cert: certificate, minVersion: "TLSv1.2" as const },
  headers: securityHeaders,
  proxy: {
    "/api": {
      target: backendUrl,
      secure: true,
      // Trust only the local certificate on this leg.
      agent: new Agent({ ca: certificate }),
    },
    // F-008's routes (the access report, F-034 CR-07) are under /bff and go to the same backend.
    "/bff": {
      target: backendUrl,
      secure: true,
      agent: new Agent({ ca: certificate }),
    },
  },
};

export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
  define: { __SRIH_WEB_SETTINGS__: JSON.stringify(settings) },
  // Edge, Teams and the other supported browsers preload modules themselves, so no script for that is added to the
  // first load (F-010's budget).
  build: { modulePreload: { polyfill: false } },
  server: localServer,
  // `vite preview` serves the production build (F-010 performance run, T054).
  preview: localServer,
});
