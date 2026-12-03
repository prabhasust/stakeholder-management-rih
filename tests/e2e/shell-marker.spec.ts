// T064 (F-010 FR-010, FR-021, SIM-PRN-08, SC-003, threat T-10): the SIMULATED DATA marker on every page kind that exists
// after Phase 5, at 1280 and 1000 pixels, at 200% zoom and in print. The hub-unavailable page and 375 and 320 pixels are
// in T107. Screens only: document footers are F-003's (SIM-DAT-09).
//
// The web app's mode comes from the profile the dev server was started with (SRIH_PROFILE). Run this spec once per mode:
//   SRIH_PROFILE=tests/fixtures/environment-profiles/simulated.json              (simulated)
//   SRIH_PROFILE=tests/fixtures/environment-profiles/web-mode-sandbox.json       (sandbox)
//   SRIH_PROFILE=tests/fixtures/environment-profiles/web-mode-missing.json       (missing)
//   SRIH_PROFILE=tests/fixtures/environment-profiles/web-mode-unrecognised.json  ("Live", not recognised)
// The marker must show in all four; only "live" on both sides hides it (unit test T063 and FR-011).
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { expectSignedInAs, hubUser, noHubGroupUser, signInAs } from "./support";

const profilePath = process.env.SRIH_PROFILE ?? "tests/fixtures/environment-profiles/simulated.json";
const webMode: unknown = JSON.parse(readFileSync(profilePath, "utf8")).mode;

type PageKind = "sign-in" | "sign-in message" | "home" | "not-ready-yet" | "refused" | "not-found";
const PAGE_KINDS: PageKind[] = ["sign-in", "sign-in message", "home", "not-ready-yet", "refused", "not-found"];
const SIGNED_IN_PATHS: Partial<Record<PageKind, string>> = {
  "not-ready-yet": "/stakeholders",
  refused: "/admin",
  "not-found": "/no-such-page",
};

/** Opens one page kind as the fixture's Engager (Test User 01), or before sign-in for the sign-in pages. */
async function openPageKind(page: Page, kind: PageKind): Promise<void> {
  await page.goto("/");
  if (kind === "sign-in") return;
  if (kind === "sign-in message") {
    await signInAs(page, noHubGroupUser);
    await expect(page.getByText("Your account does not have access to the hub.", { exact: false })).toBeVisible();
    return;
  }
  await signInAs(page, hubUser);
  await expectSignedInAs(page, "Test User 01");
  const path = SIGNED_IN_PATHS[kind];
  if (path) {
    // A full load of the address: the cached account signs the page in again.
    await page.goto(path);
    await expect(page.getByTestId("page-title")).toBeVisible();
  }
}

/** The marker is there, says SIMULATED DATA, and nothing covers its middle. */
async function expectMarkerShownAndUncovered(page: Page): Promise<void> {
  const marker = page.getByTestId("simulated-data-marker");
  await expect(marker).toBeVisible();
  await expect(marker).toContainText("SIMULATED DATA");
  const onTop = await marker.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    return top !== null && element.contains(top);
  });
  expect(onTop).toBe(true);
}

for (const width of [1280, 1000]) {
  test.describe(`at ${width} pixels, web mode ${JSON.stringify(webMode)}`, () => {
    test.use({ viewport: { width, height: 900 } });

    for (const kind of PAGE_KINDS) {
      test(`the ${kind} page shows the marker, readable and uncovered`, async ({ page }) => {
        await openPageKind(page, kind);
        await expectMarkerShownAndUncovered(page);
        const contrast = await new AxeBuilder({ page })
          .include("[data-testid='simulated-data-marker']")
          .withRules(["color-contrast"])
          .analyze();
        expect(contrast.violations).toEqual([]);
      });
    }
  });
}

test.describe("200% zoom", () => {
  // 200% zoom of a 1280-pixel window leaves 640 CSS pixels.
  test.use({ viewport: { width: 640, height: 450 } });

  test("the marker stays visible on Home", async ({ page }) => {
    await openPageKind(page, "home");
    await expectMarkerShownAndUncovered(page);
  });
});

test.describe("print", () => {
  for (const kind of ["sign-in", "home", "refused"] as const) {
    test(`the ${kind} page prints the marker as text and leaves out the navigation`, async ({ page }) => {
      await openPageKind(page, kind);
      await page.emulateMedia({ media: "print" });
      await expect(page.getByTestId("simulated-data-marker")).toBeVisible();
      await expect(page.getByTestId("simulated-data-marker")).toContainText("SIMULATED DATA");
      if (kind !== "sign-in") await expect(page.getByTestId("shell-navigation")).toBeHidden();
      const pdf = await page.pdf();
      expect(pdf.byteLength).toBeGreaterThan(0);
    });
  }
});

test("no key or control in the strip hides the marker", async ({ page }) => {
  await openPageKind(page, "home");
  await page.keyboard.press("Escape");
  await page.getByTestId("status-strip").click();
  await page.keyboard.press("Escape");
  await expectMarkerShownAndUncovered(page);
  await expect(page.getByTestId("status-strip").locator("button, a, input")).toHaveCount(0);
});
