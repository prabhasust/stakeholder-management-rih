// T107 (F-010 FR-010, FR-020, FR-021, FR-023, NFR-UX-01, NFR-UX-06, SIM-PRN-08, SC-003, SC-004): the closing verification
// of what earlier phases could not reach. The marker on the hub-unavailable page at every width, and on every page kind
// at 375 and 320 pixels; axe (wcag2a, wcag2aa, wcag21a, wcag21aa) with no violation on the hub-unavailable page, on every
// page kind at 375 and 320 pixels, and in the dark and contrast themes at 1280, 1000, 375 and 320 pixels.
// A verification written after the code (P10 gap, implementation-notes.md); the failing-first tests are T063, T064 and
// T068. Like shell-marker.spec.ts, the web mode comes from SRIH_PROFILE; run it once per mode with `npm run test:e2e`
// and `npm run test:e2e:mode-sandbox`, `:mode-missing` and `:mode-unrecognised`.
//
// In a web mode other than "simulated" the sign-in fails closed against the mocks (see shell-marker.spec.ts), so in
// those modes this spec checks only the pages reachable without signing in: the sign-in page and the sign-in message at
// 375 and 320 pixels. The hub-unavailable page and the themes need a signed-in session; they run in simulated mode, and
// the hub-unavailable marker in the other modes is checked by HubUnavailable.test.tsx.
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { noHubGroupUser, singleRoleUser } from "../helpers/shell-users";
import { expectSignedInAs, openSignedIn, signInAs, signInToShell } from "./support";

const engager = singleRoleUser("engager");
const profilePath = process.env.SRIH_PROFILE ?? "tests/fixtures/environment-profiles/simulated.json";
const webMode: unknown = JSON.parse(readFileSync(profilePath, "utf8")).mode;
/** Only a simulated web app can sign in against the mocks; any other mode fails closed. */
const signsInAgainstMocks = webMode === "simulated";
const NEEDS_SIGN_IN = "Needs a signed-in session, which only simulated mode has against the mocks.";
const SIGN_IN_WENT_WRONG = "Something went wrong while signing in. Please try again.";
const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

type PageKind = "sign-in" | "sign-in message" | "home" | "not-ready-yet" | "refused" | "not-found";
const PAGE_KINDS: PageKind[] = signsInAgainstMocks
  ? ["sign-in", "sign-in message", "home", "not-ready-yet", "refused", "not-found"]
  : ["sign-in", "sign-in message"];
const SHELL_PATHS: Record<"home" | "not-ready-yet" | "refused" | "not-found", string> = {
  home: "/",
  "not-ready-yet": "/issues", // F-014 built Stakeholders (CR-F014-03), F-025 Priority map (CR-F025-05)
  refused: "/admin",
  "not-found": "/no-such-page",
};

async function openPageKind(page: Page, kind: PageKind): Promise<void> {
  await page.goto("/");
  if (kind === "sign-in") return;
  if (kind === "sign-in message" && !signsInAgainstMocks) {
    await signInAs(page, engager.userPrincipalName);
    await expect(page.getByRole("alert")).toHaveText(SIGN_IN_WENT_WRONG);
    return;
  }
  if (kind === "sign-in message") {
    await signInAs(page, noHubGroupUser().userPrincipalName);
    await expect(page.getByText("Your account does not have access to the hub.", { exact: false })).toBeVisible();
    return;
  }
  await signInAs(page, engager.userPrincipalName);
  await expectSignedInAs(page, engager.displayName);
  if (kind !== "home") await openSignedIn(page, SHELL_PATHS[kind]);
}

/** Signs in, then the backend stops answering; a focus a minute later replaces the shell with the hub-unavailable page. */
async function openHubUnavailable(page: Page): Promise<void> {
  await page.clock.install();
  await signInToShell(page, engager);
  await page.route("**/api/me", (route) => route.fulfill({ status: 503, contentType: "application/problem+json", body: "{}" }));
  await page.clock.fastForward(61_000);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByTestId("hub-unavailable")).toBeVisible();
}

async function expectMarkerShownReadableAndUncovered(page: Page): Promise<void> {
  const marker = page.getByTestId("simulated-data-marker");
  await expect(marker).toBeVisible();
  await expect(marker).toContainText("SIMULATED DATA");
  const onTop = await marker.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    return top !== null && element.contains(top);
  });
  expect(onTop, "nothing covers the marker").toBe(true);
  const contrast = await new AxeBuilder({ page }).include("[data-testid='simulated-data-marker']").withRules(["color-contrast"]).analyze();
  expect(contrast.violations).toEqual([]);
}

async function expectNoViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  const findings = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id} at ${node.target.join(" ")}: ${node.failureSummary ?? violation.help}`));
  expect(findings).toEqual([]);
}

for (const width of [1280, 1000, 375, 320]) {
  test.describe(`the hub-unavailable page at ${width} pixels, web mode ${JSON.stringify(webMode)}`, () => {
    test.use({ viewport: { width, height: 800 } });
    test.skip(!signsInAgainstMocks, NEEDS_SIGN_IN);

    test("shows the marker, readable and uncovered, and axe reports no violation", async ({ page }) => {
      await openHubUnavailable(page);
      await expectMarkerShownReadableAndUncovered(page);
      await expectNoViolations(page);
    });
  });
}

for (const width of [375, 320]) {
  test.describe(`every page kind at ${width} pixels, web mode ${JSON.stringify(webMode)}`, () => {
    test.use({ viewport: { width, height: 800 } });

    for (const kind of PAGE_KINDS) {
      test(`the ${kind} page shows the marker, readable and uncovered, and axe reports no violation`, async ({ page }) => {
        await openPageKind(page, kind);
        await expectMarkerShownReadableAndUncovered(page);
        await expectNoViolations(page);
      });
    }
  });
}

for (const theme of ["dark", "contrast"] as const) {
  for (const width of [1280, 1000, 375, 320]) {
    test.describe(`the ${theme} theme at ${width} pixels`, () => {
      test.use({ viewport: { width, height: 800 } });
      test.skip(!signsInAgainstMocks, NEEDS_SIGN_IN);

      test("every shell page kind has no axe violation", async ({ page }) => {
        await page.goto(`/?host=teams&theme=${theme}`);
        await signInAs(page, engager.userPrincipalName);
        await expectSignedInAs(page, engager.displayName);
        for (const [kind, path] of Object.entries(SHELL_PATHS)) {
          await openSignedIn(page, path);
          await test.step(kind, async () => expectNoViolations(page));
        }
      });
    });
  }
}
