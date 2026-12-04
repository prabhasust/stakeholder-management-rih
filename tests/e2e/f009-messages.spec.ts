// T035, TS-F009-MSG-01 (FR-008, NFR-002, NFR-UX-01, NFR-UX-09): each refusal F-009 adds, as a person sees it, with no
// hub content and 0 axe violations (WCAG 2.1 AA). The backend's replies are set in the browser (Playwright routing), as
// F-010's shell-faults.spec.ts does: the real refusals are proved against the backend in tests/integration/f009-*.
// Runs with the reviewed identity seed (tests/e2e/global-setup.ts), so it waits for the GEN-010 review.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type Route } from "@playwright/test";
import { singleRoleUser } from "../helpers/shell-users";
import { signInAs, signInButtonName } from "./support";

const engager = singleRoleUser("engager");
const REQUEST_ID = "00000000-0000-4000-8000-0000000000f9";

const problem = (status: number, type: string, title: string, detail: string, header?: string) => (route: Route) => route.fulfill({
  status,
  contentType: "application/problem+json",
  headers: header === undefined ? {} : { "www-authenticate": header },
  body: JSON.stringify({ type: `urn:srih:problem:${type}`, title, status, detail, requestId: REQUEST_ID }),
});

const CASES = [
  {
    name: "401 not signed in (a disabled account)",
    reply: problem(401, "not_signed_in", "You are not signed in.", "Please sign in again.", 'Bearer error="invalid_token"'),
    words: "We could not confirm your sign-in. Please sign in again.",
  },
  {
    name: "403 not allowed (removed from every hub group)",
    reply: problem(403, "not_allowed", "Your account does not have access.", "Ask your administrator if you need access to the hub."),
    words: "Your account does not have access to the hub. Ask your administrator if you need access.",
  },
  {
    name: "503 identity unavailable (membership cannot be confirmed)",
    reply: problem(503, "identity_unavailable", "We can't confirm your access right now.", "Try again in a few minutes."),
    words: "We can't confirm your access right now. Try again in a few minutes.",
  },
];

async function expectNoViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(results.violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
}

for (const { name, reply, words } of CASES) {
  test(`TS-F009-MSG-01 ${name}: the plain-English message, no hub content, 0 axe violations`, async ({ page }) => {
    await page.route("**/api/me", reply);
    await page.goto("/");
    await signInAs(page, engager.userPrincipalName);
    await expect(page.getByText(words)).toBeVisible();
    await expect(page.getByRole("button", { name: signInButtonName })).toBeVisible();
    await expect(page.getByTestId("hub-content")).toHaveCount(0);
    await expect(page.getByTestId("shell-navigation")).toHaveCount(0);
    await expectNoViolations(page);
  });
}
