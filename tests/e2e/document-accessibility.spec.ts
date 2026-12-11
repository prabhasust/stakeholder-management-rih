// F-024 T094 (TS-25, TS-28; NFR-002, FR-023, FR-024, SC-012, NFR-UX-01, NFR-UX-03, NFR-UX-04, NFR-UX-05, NFR-UX-06): every
// document screen and dialog in the browser.
// - The automated checks (axe, WCAG 2.1 AA) find nothing on UI-01 to UI-07 at 1440 × 900, 1024 × 768 and 390 × 844, and
//   no part of a screen is wider than the window.
// - Contrast holds in the light, dark and contrast value sets (axe's colour-contrast rule: 4.5:1, 3:1 for large text).
// - A keyboard walk reaches every control of the page, and of the upload form with its file picker, each with a visible
//   focus.
// - The upload form is one column under 768 px.
// - Sensitivity, label state and document type each show an icon and a word; dates read "27 Nov 2026"; the word "scope"
//   is in no text a person reads or hears.
// - A refusal other than a 400 shows F-013's words, never the backend's detail (contracts/document-screens-ui.md,
//   Messages), shown on an End link conflict.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { applyTokens } from "../../apps/web/src/shared/theme/apply-tokens";
import { laidDocument, userOf } from "../support/document-doors";
import { moveTo, resetRecords, signInAsSeeded } from "./framework-support";

const WIDTHS = [[1440, 900], [1024, 768], [390, 844]] as const;
/** Network, General, stored with an interaction, with links, people, topics and labels: every section has entries. */
const SUBJECT = "DOC-PERSON-ROLES";
/** Network, Sensitive: the page shows a sensitivity badge. */
const SENSITIVE = "DOC-HANDED-OVER";
/** F-013's words for a stale If-Match (412), used unchanged. */
const CONFLICT_WORDS = "Someone changed this first. Nothing was changed.";

test.setTimeout(120_000);
test.afterEach(async ({ request }) => { await resetRecords(request); });

const pagePathOf = (caseId: string) => {
  const document = laidDocument(caseId);
  return `/documents/${encodeURIComponent(String(document.driveId))}/${encodeURIComponent(String(document.driveItemId))}`;
};
const tabPathOf = (caseId: string) => `/interactions/${laidDocument(caseId).parent.id}`;

async function openAs(page: Page, persona: string, path: string): Promise<void> {
  await signInAsSeeded(page, userOf(persona));
  await moveTo(page, path);
}

async function expectNoViolations(page: Page, label: string): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const findings = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id} at ${node.target.join(" ")}`));
  expect(findings, label).toEqual([]);
}

async function expectNoSidewaysScroll(page: Page, label: string): Promise<void> {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), label).toBeLessThanOrEqual(0);
}

interface Screen {
  id: string;
  persona: string;
  path: () => string;
  /** Opens the screen from the page or tab the path shows, and gives what must be visible once it is open. */
  open: (page: Page) => Promise<Locator>;
}

const pageReady = async (page: Page) => {
  const view = page.getByTestId("document-page");
  await expect(view.getByTestId("document-history").getByTestId("history-entry").first()).toBeVisible();
  return view;
};
const tabReady = async (page: Page) => {
  const tab = page.getByTestId("documents-tab");
  await expect(tab.getByTestId("document-row").first()).toBeVisible();
  return tab;
};
const dialogFrom = (button: string, testId: string, ready: (page: Page) => Promise<Locator>) => async (page: Page) => {
  await ready(page);
  await page.getByRole("button", { name: button, exact: true }).click();
  const dialog = page.getByTestId(testId);
  await expect(dialog).toBeVisible();
  return dialog;
};

const SCREENS: readonly Screen[] = [
  { id: "UI-01 Documents tab", persona: "lead", path: () => tabPathOf(SUBJECT), open: tabReady },
  { id: "UI-02 document page", persona: "lead", path: () => pagePathOf(SUBJECT), open: pageReady },
  { id: "UI-02 sensitive page", persona: "lead", path: () => pagePathOf(SENSITIVE), open: pageReady },
  { id: "UI-03 upload form", persona: "lead", path: () => tabPathOf(SUBJECT), open: dialogFrom("Upload", "upload-dialog", tabReady) },
  { id: "UI-04 change details", persona: "lead", path: () => pagePathOf(SUBJECT), open: dialogFrom("Change details", "change-details-dialog", pageReady) },
  { id: "UI-05 A link a record", persona: "lead", path: () => pagePathOf(SUBJECT), open: dialogFrom("Link a record", "link-record-dialog", pageReady) },
  { id: "UI-05 B link a document", persona: "lead", path: () => tabPathOf(SUBJECT), open: dialogFrom("Link a document", "link-document-dialog", tabReady) },
  { id: "UI-05 C link a person", persona: "lead", path: () => pagePathOf(SUBJECT), open: dialogFrom("Link a person", "link-person-dialog", pageReady) },
  { id: "UI-06 hand over", persona: "lead", path: () => pagePathOf(SUBJECT), open: dialogFrom("Hand over", "owner-picker", pageReady) },
  { id: "UI-07 soft delete", persona: "lead", path: () => pagePathOf(SUBJECT), open: dialogFrom("Soft delete", "removal-dialog", pageReady) },
  { id: "UI-07 archive", persona: "steward", path: () => pagePathOf(SUBJECT), open: dialogFrom("Archive", "removal-dialog", pageReady) },
];

for (const [width, height] of WIDTHS) {
  test.describe(`at ${width} px`, () => {
    test.use({ viewport: { width, height } });
    for (const screen of SCREENS) {
      test(`nfr_ux_01 ${screen.id} has no accessibility violations`, async ({ page }) => {
        await openAs(page, screen.persona, screen.path());
        await screen.open(page);
        await expectNoViolations(page, screen.id);
        await expectNoSidewaysScroll(page, screen.id);
      });
    }
  });
}

/** Puts a value set on the page with the app's own function: a browser frame shows light only (F-010 FR-028). */
async function wearValueSet(page: Page, set: "light" | "dark" | "contrast"): Promise<void> {
  const values: Record<string, string> = {};
  const collector = { style: { setProperty: (name: string, value: string) => { values[name] = value; } } };
  applyTokens(set, {}, collector as unknown as HTMLElement);
  await page.evaluate((properties) => {
    for (const [name, value] of Object.entries(properties)) document.documentElement.style.setProperty(name, value);
  }, values);
}

test.describe("the value sets", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  for (const set of ["light", "dark", "contrast"] as const) {
    for (const screen of SCREENS) {
      test(`nfr_ux_03 ${screen.id} keeps its contrast in ${set}`, async ({ page }) => {
        await openAs(page, screen.persona, screen.path());
        await screen.open(page);
        await wearValueSet(page, set);
        await expectNoViolations(page, `${screen.id} in ${set}`);
      });
    }
  }
});

test.describe("the keyboard", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  /** Presses Tab up to `most` times and gives each control reached, its name and whether its focus can be seen. */
  async function walk(page: Page, most: number): Promise<Array<{ name: string; visible: boolean }>> {
    const reached: Array<{ name: string; visible: boolean }> = [];
    for (let press = 0; press < most; press += 1) {
      await page.keyboard.press("Tab");
      reached.push(await page.evaluate(() => {
        const element = document.activeElement as HTMLElement | null;
        if (element === null || element === document.body) return { name: "", visible: false };
        const style = getComputedStyle(element);
        const outline = style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0;
        const shadow = style.boxShadow !== "none";
        const labelled = element.id === "" ? null : document.querySelector(`label[for="${element.id}"]`)?.textContent ?? null;
        const name = element.getAttribute("aria-label") ?? labelled ?? (element.textContent ?? "").replace(/\s+/g, " ").trim();
        return { name, visible: outline || shadow };
      }));
    }
    return reached;
  }

  test("nfr_ux_05 every action of the page is reached by Tab, each with a visible focus", async ({ page }) => {
    await openAs(page, "lead", pagePathOf(SUBJECT));
    await pageReady(page);
    const reached = await walk(page, 120);
    const names = reached.map((one) => one.name);
    for (const action of ["Open", "Download", "Change details", "Link a record", "Link a person", "Hand over", "Soft delete", "End link"]) {
      expect(names.some((name) => name.includes(action)), `Tab reaches ${action}`).toBe(true);
    }
    expect(reached.filter((one) => one.name !== "" && !one.visible).map((one) => one.name)).toEqual([]);
  });

  test("nfr_ux_05 the upload form's controls, the file picker included, are reached by Tab with a visible focus", async ({ page }) => {
    await openAs(page, "lead", tabPathOf(SUBJECT));
    const form = await dialogFrom("Upload", "upload-dialog", tabReady)(page);
    const picker = form.getByLabel(/^File/);
    const reached: boolean[] = [];
    for (let press = 0; press < 20 && !reached.includes(true); press += 1) {
      await page.keyboard.press("Tab");
      reached.push(await picker.evaluate((element) => element === document.activeElement));
    }
    expect(reached.includes(true), "Tab reaches the file picker").toBe(true);
    const shown = await picker.evaluate((element) => {
      const style = getComputedStyle(element);
      return (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0) || style.boxShadow !== "none";
    });
    expect(shown, "the file picker shows its focus").toBe(true);
  });
});

test.describe("the form on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("nfr_ux_06 the upload form's fields are one under another", async ({ page }) => {
    await openAs(page, "lead", tabPathOf(SUBJECT));
    const form = await dialogFrom("Upload", "upload-dialog", tabReady)(page);
    const lefts: number[] = [];
    const tops: number[] = [];
    for (const label of [/^File/, /^Title/, /^Document type/, /^Document date/]) {
      const box = (await form.getByLabel(label).boundingBox())!;
      lefts.push(Math.round(box.x));
      tops.push(box.y);
    }
    expect(new Set(lefts).size).toBe(1);
    expect([...tops].sort((first, second) => first - second)).toEqual(tops);
  });
});

test.describe("words and icons", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("nfr_ux_04 sensitivity, label state and document type each show an icon and a word", async ({ page }) => {
    await openAs(page, "lead", pagePathOf(SENSITIVE));
    const view = await pageReady(page);
    const header = view.getByTestId("work-highlights");
    await expect(header.getByText("Sensitive", { exact: true })).toBeVisible();
    await expect(header.locator("svg").first()).toBeVisible();
    await moveTo(page, tabPathOf(SUBJECT));
    const row = (await tabReady(page)).getByTestId("document-row").first();
    await expect(row.getByText("Document", { exact: true })).toBeVisible();
    await expect(row.locator("svg").first()).toBeVisible();
  });

  test("nfr_002 a refusal other than a 400 shows F-013's words, never the backend's detail (End link conflict)", async ({ page }) => {
    await openAs(page, "lead", pagePathOf(SUBJECT));
    const view = await pageReady(page);
    await page.route(/\/api\/v1\/documents\/[^/]+\/[^/]+\/(record-links|people)\/[^/]+\/end$/, (route) => route.fulfill({
      status: 412, contentType: "application/problem+json",
      body: JSON.stringify({ type: "urn:srih:problem:conflict", title: "Conflict", status: 412, detail: "Backend detail words", requestId: "00000000-0000-4000-8000-000000000000" }),
    }));
    await view.getByRole("button", { name: /^End link to / }).first().click();
    const alert = view.getByRole("alert").first();
    await expect(alert).toContainText(CONFLICT_WORDS);
    await expect(alert).not.toContainText("Backend detail words");
  });

  test("fr_023 dates read as 27 Nov 2026, and the word scope is in no text a person reads or hears", async ({ page }) => {
    await openAs(page, "lead", pagePathOf(SUBJECT));
    const view = await pageReady(page);
    const date = view.getByTestId("highlight-fact").filter({ hasText: "Document date" });
    await expect(date).toContainText(/\d{1,2} [A-Z][a-z]{2} \d{4}/);
    for (const path of [pagePathOf(SUBJECT), tabPathOf(SUBJECT)]) {
      await moveTo(page, path);
      await (path === tabPathOf(SUBJECT) ? tabReady(page) : pageReady(page));
      const said = await page.evaluate(() => [
        document.body.innerText,
        ...[...document.querySelectorAll("[aria-label], [title], [alt]")].map((element) =>
          `${element.getAttribute("aria-label") ?? ""} ${element.getAttribute("title") ?? ""} ${element.getAttribute("alt") ?? ""}`),
      ].join(" "));
      expect(said.toLowerCase().includes("scope"), path).toBe(false);
    }
  });
});
