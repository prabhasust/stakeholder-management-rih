// T064 (F-010 FR-010, FR-021, SIM-PRN-08, SC-003, threat T-10): the SIMULATED DATA marker on every page kind that exists
// after Phase 5, at 1280 and 1000 pixels, at 200% zoom and in print. The hub-unavailable page and 375 and 320 pixels are
// in T107. Screens only: document footers are F-003's (SIM-DAT-09).
//
// The web app's mode comes from the profile the dev server was started with (SRIH_PROFILE). Run this spec once per mode:
//   npm run test:e2e                     (simulated, the default profile)
//   npm run test:e2e:mode-sandbox        (sandbox)
//   npm run test:e2e:mode-missing        (no mode in the profile)
//   npm run test:e2e:mode-unrecognised   ("Live", not recognised)
// The marker must show in all four; only "live" on both sides hides it (unit test T063 and FR-011).
//
// Why the other modes check fewer pages (convergence feedback 2): F-004's sign-in client speaks plain OpenID Connect,
// which is what the identity mock serves, only when the web mode is exactly "simulated" (F-004 T060,
// msal-client.ts). In any other mode it speaks Entra ID's own protocol, which the mock does not, so the sign-in ends on
// F-004's "Something went wrong" message and the hub never opens. That is the app failing closed, not a fault. So in
// those modes this spec checks the marker on the pages a person can reach without signing in (the sign-in page and the
// sign-in message), and checks that the hub does not open. The hub-unavailable page needs a signed-in session, so its
// marker in those modes is checked by HubUnavailable.test.tsx.
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { expectSignedInAs, hubUser, hubUserName, noHubGroupUser, signInAs } from "./support";

const profilePath = process.env.SRIH_PROFILE ?? "tests/fixtures/environment-profiles/simulated.json";
const webMode: unknown = JSON.parse(readFileSync(profilePath, "utf8")).mode;
/** Only a simulated web app can sign in against the mocks; any other mode fails closed (see the note above). */
const signsInAgainstMocks = webMode === "simulated";
/** F-004's message when the sign-in client cannot use the identity service's reply. */
const SIGN_IN_WENT_WRONG = "Something went wrong while signing in. Please try again.";

type PageKind = "sign-in" | "sign-in message" | "home" | "not-ready-yet" | "refused" | "not-found";
const PAGE_KINDS: PageKind[] = signsInAgainstMocks
  ? ["sign-in", "sign-in message", "home", "not-ready-yet", "refused", "not-found"]
  : ["sign-in", "sign-in message"];
const SIGNED_IN_PATHS: Partial<Record<PageKind, string>> = {
  "not-ready-yet": "/issues", // F-014 built Stakeholders (CR-F014-03), F-025 Priority map (CR-F025-05)
  refused: "/admin",
  "not-found": "/no-such-page",
};

/** Opens one page kind as a seeded Engager (T042), or before sign-in for the sign-in pages. */
async function openPageKind(page: Page, kind: PageKind): Promise<void> {
  await page.goto("/");
  if (kind === "sign-in") return;
  if (kind === "sign-in message" && !signsInAgainstMocks) {
    // Any account: the sign-in fails closed before the backend is asked who it is.
    await signInAs(page, hubUser);
    await expect(page.getByRole("alert")).toHaveText(SIGN_IN_WENT_WRONG);
    return;
  }
  if (kind === "sign-in message") {
    await signInAs(page, noHubGroupUser);
    await expect(page.getByText("Your account does not have access to the hub.", { exact: false })).toBeVisible();
    return;
  }
  await signInAs(page, hubUser);
  await expectSignedInAs(page, hubUserName);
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

/** Home when the app can sign in; otherwise the sign-in message, the furthest page a person can reach. */
const furthestPage: PageKind = signsInAgainstMocks ? "home" : "sign-in message";
const PRINTED_PAGES: PageKind[] = signsInAgainstMocks ? ["sign-in", "home", "refused"] : ["sign-in", "sign-in message"];

test.describe("200% zoom", () => {
  // 200% zoom of a 1280-pixel window leaves 640 CSS pixels.
  test.use({ viewport: { width: 640, height: 450 } });

  test(`the marker stays visible on the ${furthestPage} page`, async ({ page }) => {
    await openPageKind(page, furthestPage);
    await expectMarkerShownAndUncovered(page);
  });
});

test.describe("print", () => {
  for (const kind of PRINTED_PAGES) {
    test(`the ${kind} page prints the marker as text and leaves out the navigation`, async ({ page }) => {
      await openPageKind(page, kind);
      await page.emulateMedia({ media: "print" });
      await expect(page.getByTestId("simulated-data-marker")).toBeVisible();
      await expect(page.getByTestId("simulated-data-marker")).toContainText("SIMULATED DATA");
      if (kind !== "sign-in" && kind !== "sign-in message") await expect(page.getByTestId("shell-navigation")).toBeHidden();
      const pdf = await page.pdf();
      expect(pdf.byteLength).toBeGreaterThan(0);
    });
  }
});

test("no key or control in the strip hides the marker", async ({ page }) => {
  await openPageKind(page, furthestPage);
  await page.keyboard.press("Escape");
  await page.getByTestId("status-strip").click();
  await page.keyboard.press("Escape");
  await expectMarkerShownAndUncovered(page);
  await expect(page.getByTestId("status-strip").locator("button, a, input")).toHaveCount(0);
});

test.describe("a web mode other than simulated, against the mocks", () => {
  test.skip(signsInAgainstMocks, "Simulated mode signs in; the tests above cover it.");

  test("fails closed: the sign-in ends on F-004's message, the marker stays and the hub never opens", async ({ page }) => {
    await openPageKind(page, "sign-in message");
    await expectMarkerShownAndUncovered(page);
    await expect(page.getByRole("button", { name: "Sign in with your organisation account" })).toBeVisible();
    await expect(page.getByTestId("hub-content")).toHaveCount(0);
    await expect(page.getByTestId("shell-navigation")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^User menu/ })).toHaveCount(0);
  });
});
