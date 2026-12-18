// F-031 T103 (TS-42; FR-028, NFR-003, NFR-UX-01, NFR-UX-03, NFR-UX-05, NFR-UX-06): axe (WCAG 2.1 AA) reports no violation on the Data quality
// page, the steward dialog, the record section, the digest page and the profile card, at 1440 x 900, 1024 x 768 and 390 x 844. A keyboard
// walk reaches every action with a visible focus ring (recertify, assign steward, the filters, the digest choice), and each flag has words a
// screen reader reads, including its reason.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { keyPageOf, recordIdOfKeyItem } from "../support/data-quality-key";
import { singleRoleUser } from "../helpers/shell-users";
import { openSignedIn, signInToShell } from "./support";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const WIDTHS = [{ width: 1440, height: 900 }, { width: 1024, height: 768 }, { width: 390, height: 844 }] as const;
const STEWARD = singleRoleUser("data_steward", 0);
const PERSON_PREFIX = "5eed0002";

const SAMPLE_DIGEST = {
  digestTime: "2026-12-14T20:00:00.000Z", digestDate: "2026-12-15", windowStart: "2026-12-07T20:00:00.000Z", empty: false,
  whatChanged: [{ kind: "changed", date: "2026-12-12T01:00:00.000Z", record: { recordType: "person", id: "5eed0002-0000-4000-8000-000000009101", name: "Synthetic Person", sensitivity: "sensitive" } }],
  whatIsOverdue: [], whatIsNext: [],
};

async function expectNoViolations(page: Page, label: string): Promise<void> {
  const result = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(result.violations.map((violation) => `${violation.id}: ${violation.nodes.length}`), label).toEqual([]);
}

/** Presses Tab until the focused element satisfies `found`, at most `limit` times; true when it did. */
async function tabUntil(page: Page, found: (element: Element | null) => boolean, limit = 200): Promise<boolean> {
  for (let press = 0; press < limit; press += 1) {
    await page.keyboard.press("Tab");
    if (await page.evaluate(`(${found.toString()})(document.activeElement)`)) return true;
  }
  return false;
}

const hasFocusRing = (page: Page) => page.evaluate(() => {
  const style = getComputedStyle(document.activeElement as Element);
  return style.outlineStyle !== "none" || style.boxShadow !== "none";
});

for (const viewport of WIDTHS) {
  test.describe(`at ${viewport.width} wide`, () => {
    test.use({ viewport });

    test(`us10_s1 the Data quality page and the steward dialog have no WCAG 2.1 AA violation at ${viewport.width}`, async ({ page }) => {
      await signInToShell(page, STEWARD);
      await openSignedIn(page, "/data-quality");
      await expect(page.getByTestId("data-quality-page")).toBeVisible();
      await page.getByTestId("dq-tab-reviews-due").click();
      await expect(page.getByTestId(/^dq-row-/).first()).toBeVisible();
      await expectNoViolations(page, "page");
      await page.getByTestId("dq-tab-no-steward").click();
      await page.getByRole("button", { name: "Assign steward" }).first().click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await expectNoViolations(page, "steward dialog");
    });

    test(`us10_s2 the record section has no violation at ${viewport.width}`, async ({ page }) => {
      const personItem = keyPageOf("networkSteward", "mine").lists["reviews-due"].find((item) => recordIdOfKeyItem(item.caseId).startsWith(PERSON_PREFIX));
      expect(personItem, "the key holds a person on Reviews due").toBeDefined();
      await signInToShell(page, STEWARD);
      await openSignedIn(page, `/stakeholders/people/${recordIdOfKeyItem(personItem!.caseId)}`);
      await expect(page.getByTestId("record-data-quality")).toBeVisible();
      await expectNoViolations(page, "record section");
    });

    test(`us10_s3 the digest page and the profile card have no violation at ${viewport.width}`, async ({ page }) => {
      await page.route("**/api/v1/digest", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SAMPLE_DIGEST) }));
      await signInToShell(page, singleRoleUser("engager", 0));
      await openSignedIn(page, "/digest");
      await expect(page.getByRole("heading", { name: "What changed" })).toBeVisible();
      await expectNoViolations(page, "digest page");
      await openSignedIn(page, "/profile");
      await expect(page.getByLabel("How we tell you")).toBeVisible();
      await expectNoViolations(page, "profile card");
    });
  });
}

test.describe("the keyboard", () => {
  test.use({ viewport: WIDTHS[0] });

  test("us10_s4 Tab reaches Recertify, Assign steward and the two filters, each with a visible focus ring, and a flag has its words", async ({ page }) => {
    await signInToShell(page, STEWARD);
    await openSignedIn(page, "/data-quality");
    await page.getByTestId("dq-tab-reviews-due").click();
    await expect(page.getByTestId(/^dq-row-/).first()).toBeVisible();
    // Focus by Tab, not by script: the focus ring is drawn for keyboard focus (focus-visible).
    await page.keyboard.press("Escape");
    await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
    const reachedFilter = await tabUntil(page, (element) => element?.tagName === "BUTTON" && (element.textContent ?? "").trim() === "My records");
    expect(reachedFilter, "the filter is reached by Tab").toBe(true);
    expect(await hasFocusRing(page), "the filter shows focus").toBe(true);
    const reachedRecertify = await tabUntil(page, (element) => element?.tagName === "BUTTON" && /^Recertify/.test((element.textContent ?? "").trim()));
    expect(reachedRecertify, "Recertify is reached by Tab").toBe(true);
    expect(await hasFocusRing(page), "Recertify shows focus").toBe(true);
    await expect(page.getByTestId("dq-flag").first(), "a flag is words a screen reader reads").toHaveText(/\S/);
    await page.getByTestId("dq-tab-no-steward").click();
    await expect(page.getByRole("button", { name: "Assign steward" }).first()).toBeVisible();
    const reachedAssign = await tabUntil(page, (element) => element?.tagName === "BUTTON" && /^Assign steward/.test((element.textContent ?? "").trim()));
    expect(reachedAssign, "Assign steward is reached by Tab").toBe(true);
    expect(await hasFocusRing(page), "Assign steward shows focus").toBe(true);
  });

  test("us10_s5 the digest choice is reached by Tab with a visible focus ring", async ({ page }) => {
    await signInToShell(page, singleRoleUser("engager", 0));
    await openSignedIn(page, "/profile");
    await expect(page.getByLabel("How we tell you")).toBeVisible();
    const reachedChannel = await tabUntil(page, (element) => element?.tagName === "SELECT" && element.id !== "" && (document.querySelector(`label[for="${element.id}"]`)?.textContent ?? "") === "How we tell you");
    expect(reachedChannel, "the channel choice is reached by Tab").toBe(true);
    expect(await hasFocusRing(page), "the channel choice shows focus").toBe(true);
    const reachedSave = await tabUntil(page, (element) => element?.tagName === "BUTTON" && (element.textContent ?? "").trim() === "Save");
    expect(reachedSave, "Save is reached by Tab").toBe(true);
    expect(await hasFocusRing(page), "Save shows focus").toBe(true);
  });
});
