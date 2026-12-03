// T089 (F-010 FR-028, threat T-19, DG-15): the web app may be framed by Teams hosts only. Every page carries a
// Content-Security-Policy whose frame-ancestors lists exactly the DG-15 hosts and no wildcard on its own, and a page of
// another origin cannot show the shell in a frame. The Teams host list waits for the security lead (H6).
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { webOrigin } from "./support";

const TEAMS_HOSTS = [
  "teams.microsoft.com",
  "*.teams.microsoft.com",
  "teams.cloud.microsoft",
  "*.cloud.microsoft",
  "*.office.com",
  "*.microsoft365.com",
];

function frameAncestors(policy: string | undefined): string[] {
  const directive = (policy ?? "").split(";").map((part) => part.trim()).find((part) => part.startsWith("frame-ancestors"));
  return directive ? directive.split(/\s+/).slice(1) : [];
}

for (const path of ["/", "/stakeholders/ABC"]) {
  test(`GET ${path} carries frame-ancestors with only the Teams hosts and no bare wildcard`, async ({ request }) => {
    const reply = await request.get(path);
    expect(reply.status()).toBe(200);
    const sources = frameAncestors(reply.headers()["content-security-policy"]);
    expect([...sources].sort()).toEqual([...TEAMS_HOSTS].sort());
    expect(sources).not.toContain("*");
  });
}

test("a page from another origin cannot show the shell in a frame", async ({ page }) => {
  // A page that is not the web app's origin and not a Teams host.
  await page.route("https://framing.invalid/", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<iframe id="hub" src="${webOrigin}/" onload="window.hubFrameDone = true"></iframe>`,
    }),
  );
  await page.goto("https://framing.invalid/");
  await page.waitForFunction(() => (window as unknown as { hubFrameDone?: boolean }).hubFrameDone === true);
  // The browser refused the frame and put its own error page there: no frame holds the web app.
  const appFrames = page.frames().filter((frame) => frame !== page.mainFrame() && frame.url().startsWith(webOrigin));
  expect(appFrames).toEqual([]);
});

test("the Teams hosts constant says the security lead confirms it (H6)", () => {
  const config = readFileSync("apps/web/vite.config.ts", "utf8");
  expect(config).toMatch(/TEAMS_FRAME_ANCESTORS/);
  expect(config).toMatch(/security lead/i);
});
