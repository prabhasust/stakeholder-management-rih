// F-014 T015 (TS-40; NFR-002, NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-06; UI-08): the register's screens and dialogs
// meet WCAG 2.1 AA. On each: axe (wcag2a, wcag2aa, wcag21a, wcag21aa) finds 0 serious or critical issues, the keyboard
// reaches every action with visible focus, and no state is shown by colour alone. Then a responsive pass at one width
// in each FS 9.7 band (desktop 1280, tablet 1024, phone 375 px): no sideways scroll of the page, every action still
// reached by keyboard, axe still clean, and forms in one column at the phone width.
//
// Each part passes as its screen arrives (tasks.md T015): the list and both record pages at T017; the forms and the
// duplicate warning at T019; the owner picker and owner flows at T022; the tree and the move dialog at T026; the
// archive confirm step at T029; the "Confirm record" dialog at T033. The describe names say which task each needs, so
// a task's run can pick its parts with --grep.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { moveTo, signInAsSeeded } from "./framework-support";
import { chooseTeam } from "./register-support";

interface KeyEntry {
  caseId: string;
  seededUser: string;
  record?: { id: string; found?: boolean };
  owners?: { stakeholder: string };
  unverified?: { id: string; badge: boolean; confirmOutcome: string };
}
type Row = Record<string, unknown>;

const key = () => (JSON.parse(readFileSync("data/synthetic/answer-key/register-answer-key.json", "utf8")) as { entries: KeyEntry[] }).entries;
const contactRows = () => (JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<{ mockSeedForm: Row }> })
  .records.map((record) => record.mockSeedForm).filter((row) => row["@srih.entitySet"] === "contacts");
const contactIds = () => contactRows().map((row) => String(row.contactid));
const contactRow = (id: string) => contactRows().find((row) => String(row.contactid) === id)!;
const isPerson = (id: string) => contactIds().includes(id);

const personEntry = () => key().find((entry) => entry.record?.found === true && isPerson(entry.record.id))!;
const organisationEntry = () => key().find((entry) => entry.caseId === "REG-3-1" || (entry.record?.found === true && !isPerson(entry.record.id)))!;
/**
 * A network stakeholder with owners (REG-6-1), opened by the key's data steward for the network organisation case
 * (REG-8-2, confirm allowed): a user whose grants show the owner, archive and move actions.
 */
const ownerEntry = () => ({
  seededUser: key().find((entry) => entry.caseId === "REG-8-2" && entry.unverified?.confirmOutcome === "allowed")!.seededUser,
  owners: key().find((entry) => entry.caseId === "REG-6-1")!.owners,
});

const SERIOUS = new Set(["serious", "critical"]);

async function expectNoSeriousIssues(page: Page, label: string): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const findings = results.violations.filter((violation) => SERIOUS.has(String(violation.impact)))
    .flatMap((violation) => violation.nodes.map((node) => `${violation.id} at ${node.target.join(" ")}`));
  expect(findings, label).toEqual([]);
}

/** The focused element has a visible focus indicator (an outline or a box shadow). */
async function expectVisibleFocus(page: Page, label: string): Promise<void> {
  const style = await page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null;
    if (!element || element === document.body) return { outline: "none", width: "0px", shadow: "none" };
    const computed = getComputedStyle(element);
    return { outline: computed.outlineStyle, width: computed.outlineWidth, shadow: computed.boxShadow };
  });
  expect(style.outline !== "none" && style.width !== "0px" || style.shadow !== "none", `${label}: ${JSON.stringify(style)}`).toBe(true);
}

/**
 * Every enabled button, link and form control inside the region is reached by Tab, each with visible focus.
 * Tab starts from the region's first focusable element and walks until it leaves the region.
 */
async function expectKeyboardReachesEveryAction(page: Page, regionTestId: string, label: string): Promise<void> {
  const region = page.getByTestId(regionTestId);
  // F-050 locator change: a tab that is not the chosen one is left out of the Tab order and reached with the arrow keys, as the
  // WAI-ARIA tabs pattern says (shared/records/RecordPage.tsx RecordTabs), so it is not counted as an action Tab must reach.
  // The organisation chart opens as a tree on a narrow screen; its one item in the Tab order (the others take the arrow keys) is an action too.
  // F-051: the stakeholder list's rows or cards share one Tab stop (the arrow keys move between them); it is an action too.
  // F-016 locator change: the record page keeps its history drawn on a tab that is not chosen, so only what is shown counts.
  // F-050's role chip takes focus to show when the role was last seen; seeded interactions now give this person one.
  const actions = region.locator("a[href], button:not([disabled]):not([role='tab'][tabindex='-1']), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [role='treeitem'][tabindex='0'], [data-stakeholder-id][tabindex='0'], [role='option'][tabindex='0'], [data-testid='chip'][tabindex='0']")
    .filter({ visible: true });
  // F-035 locator change: a person's or organisation's header gets a Follow control once the backend has said Follow is offered,
  // a moment after the page itself. It is waited for before the actions are counted; counted earlier, Tab would reach one more
  // action than was counted.
  if (regionTestId === "person-page" || regionTestId === "organisation-page") {
    await expect(region.getByRole("button", { name: /^(Follow|Following)$/ })).toBeVisible({ timeout: 20_000 });
  }
  const total = await actions.count();
  expect(total, `${label}: actions`).toBeGreaterThan(0);
  const reached = new Set<string>();
  await actions.first().focus();
  for (let press = 0; press < total * 3 + 10; press += 1) {
    const marker = await page.evaluate((testId) => {
      const element = document.activeElement as HTMLElement | null;
      const inside = element?.closest(`[data-testid='${testId}']`) !== null;
      if (!element || !inside) return undefined;
      element.dataset.a11yReached ??= String(Math.random());
      return element.dataset.a11yReached;
    }, regionTestId);
    if (marker === undefined) break;
    if (!reached.has(marker)) await expectVisibleFocus(page, `${label} action ${reached.size + 1}`);
    reached.add(marker);
    await page.keyboard.press("Tab");
  }
  expect(reached.size, `${label}: actions reached by Tab`).toBe(total);
}

/** Every state chip and badge in the region carries a word and an icon, never colour alone (NFR-UX-04). */
async function expectStatesInWords(page: Page, regionTestId: string, label: string): Promise<void> {
  const badges = page.getByTestId(regionTestId).locator("[data-testid^='badge-'], [data-testid='stakeholder-status']");
  for (let index = 0; index < await badges.count(); index += 1) {
    const badge = badges.nth(index);
    await expect(badge.locator("[data-icon]"), `${label} badge ${index}`).toHaveCount(1);
    expect((await badge.innerText()).replace(/[^\p{L}]/gu, "").length, `${label} badge ${index} word`).toBeGreaterThan(0);
  }
}

const sidewaysOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

async function openList(page: Page): Promise<void> {
  await moveTo(page, "/stakeholders");
  await expect(page.getByTestId("stakeholder-list").locator("[data-stakeholder-id]").first()).toBeVisible();
}
async function openPerson(page: Page): Promise<void> {
  await moveTo(page, `/stakeholders/people/${personEntry().record!.id}`);
  await expect(page.getByTestId("person-page")).toBeVisible();
}
async function openOrganisation(page: Page): Promise<void> {
  await moveTo(page, `/stakeholders/organisations/${organisationEntry().record!.id}`);
  await expect(page.getByTestId("organisation-page")).toBeVisible();
}

/** One screen checked in full: axe, every action by keyboard with visible focus, and states in words. */
async function checkScreen(page: Page, regionTestId: string, label: string): Promise<void> {
  await expectNoSeriousIssues(page, label);
  await expectKeyboardReachesEveryAction(page, regionTestId, label);
  await expectStatesInWords(page, regionTestId, label);
}

/** The FS 9.7 bands: one width in each (desktop, tablet, phone). */
const BAND_WIDTHS = [1280, 1024, 375] as const;

/** The responsive pass for a screen or dialog that is open now: each band's width, no sideways scroll, checked in full. */
async function checkAtEveryWidth(page: Page, regionTestId: string, label: string): Promise<void> {
  // The pointer rests on whatever the last click left under it, which can be a name link: its hover card would open mid-check
  // and be measured while it is still placed for the old width. The card has its own checks (design-people-directory).
  await page.mouse.move(0, 0);
  await expect(page.getByTestId("preview-card"), `${label}: no hover card is open`).toHaveCount(0);
  for (const width of BAND_WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    // Two frames, so the page has answered the resize (a hover card that was open closes on it) before it is measured.
    await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
    expect(await sidewaysOverflow(page), `${label} ${width}`).toBeLessThanOrEqual(0);
    await checkScreen(page, regionTestId, `${label} ${width}`);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}

/** Opens a dialog by its button and checks it in its open state at each band's width; Escape closes it. */
async function checkDialog(page: Page, buttonName: string, label: string): Promise<void> {
  await page.getByRole("button", { name: buttonName, exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog, label).toBeVisible();
  const testId = await dialog.getAttribute("data-testid");
  expect(testId, `${label}: the dialog has a test id`).toBeTruthy();
  await checkAtEveryWidth(page, testId!, label);
  await page.keyboard.press("Escape");
  await expect(dialog, `${label}: Escape closes it`).toHaveCount(0);
}

test.use({ viewport: { width: 1280, height: 900 } });

test.describe("TS-40 list and record pages (T017)", () => {
  test("the stakeholder list, in card and table view", async ({ page }) => {
    await signInAsSeeded(page, personEntry().seededUser);
    await openList(page);
    for (const view of ["Cards", "Table"]) {
      // By keyboard: after a mouse click the browser shows no outline on a button focused by script (`:focus-visible`).
      await page.getByTestId("view-toggle").getByRole("button", { name: view, exact: true }).press("Enter");
      await checkScreen(page, "stakeholder-list", `list ${view}`);
    }
  });

  test("the person record page", async ({ page }) => {
    await signInAsSeeded(page, personEntry().seededUser);
    await openPerson(page);
    await checkScreen(page, "person-page", "person page");
    // Chosen by keyboard, for the same reason as the list's view buttons above.
    await page.getByRole("tab", { name: "Interactions" }).press("Enter");
    await expect(page.getByTestId("timeline-entry").first().or(page.getByText("No interactions yet."))).toBeVisible();
    await checkScreen(page, "person-page", "person page, Interactions tab");
  });

  test("the organisation record page", async ({ page }) => {
    await signInAsSeeded(page, organisationEntry().seededUser);
    await openOrganisation(page);
    await checkScreen(page, "organisation-page", "organisation page");
  });
});

test.describe("TS-40 forms and the duplicate warning (T019)", () => {
  test("the create person form, and the duplicate warning in its open state", async ({ page }) => {
    await signInAsSeeded(page, personEntry().seededUser);
    await openList(page);
    await page.getByRole("button", { name: "Create" }).click();
    await page.getByRole("menuitem", { name: "Person" }).click();
    await expect(page.getByTestId("record-form")).toBeVisible();
    await checkAtEveryWidth(page, "record-form", "create person form");
    const existing = personEntry().record!.id;
    await moveTo(page, `/stakeholders/people/${existing}`);
    await expect(page.getByTestId("person-page")).toBeVisible();
    const name = await page.getByTestId("record-name").innerText();
    await page.getByRole("button", { name: "Create" }).click();
    await page.getByRole("menuitem", { name: "Person" }).click();
    await page.getByLabel(/^Family name/).fill(name.split(" ").at(-1) ?? name);
    await page.getByLabel(/^Given name/).fill(name.split(" ")[0] ?? name);
    // The required organisation and team too, so Save reaches the duplicate check (T019); the work email makes the match.
    const like = contactRow(existing);
    await page.getByLabel(/^Organisation/).selectOption(String(like._parentcustomerid_value));
    await page.getByLabel("Work email").fill(String(like.emailaddress1));
    await chooseTeam(page.getByTestId("person-form"), personEntry().seededUser);
    // By keyboard, as the user this check stands for: the browser shows its focus outline after keyboard use, not
    // after a mouse click followed by a focus moved by script (`:focus-visible`).
    await page.getByRole("button", { name: "Save", exact: true }).press("Enter");
    await expect(page.getByTestId("duplicate-warning")).toBeVisible();
    await checkAtEveryWidth(page, "duplicate-warning", "duplicate warning");
  });

  test("the create organisation form", async ({ page }) => {
    await signInAsSeeded(page, organisationEntry().seededUser);
    await openList(page);
    await page.getByRole("button", { name: "Create" }).click();
    await page.getByRole("menuitem", { name: "Organisation" }).click();
    await expect(page.getByTestId("record-form")).toBeVisible();
    await checkAtEveryWidth(page, "record-form", "create organisation form");
  });
});

test.describe("TS-40 owner picker and owner flows (T022)", () => {
  test("Change primary owner and Add secondary owner, each in its open state", async ({ page }) => {
    await signInAsSeeded(page, ownerEntry().seededUser);
    await moveTo(page, `/stakeholders/people/${ownerEntry().owners!.stakeholder}`);
    await expect(page.getByTestId("person-page")).toBeVisible();
    await checkDialog(page, "Change primary owner", "change primary owner");
    await checkDialog(page, "Add secondary owner", "add secondary owner");
  });
});

test.describe("TS-40 organisation tree and move dialog (T026)", () => {
  test("the tree expands and collapses by keyboard; the move dialog in its open state", async ({ page }) => {
    await signInAsSeeded(page, organisationEntry().seededUser);
    await openOrganisation(page);
    const tree = page.getByTestId("organisation-tree");
    await expect(tree).toBeVisible();
    const toggle = tree.locator("button[aria-expanded]").first();
    await toggle.focus();
    await expectVisibleFocus(page, "tree toggle");
    const before = await toggle.getAttribute("aria-expanded");
    await page.keyboard.press("Enter");
    await expect(toggle).not.toHaveAttribute("aria-expanded", String(before));
    await page.keyboard.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", String(before));
    await checkAtEveryWidth(page, "organisation-tree", "tree");
    await checkDialog(page, "Move", "move dialog");
  });
});

test.describe("TS-40 archive confirm step (T029)", () => {
  test("Archive opens its confirm step", async ({ page }) => {
    await signInAsSeeded(page, ownerEntry().seededUser);
    await moveTo(page, `/stakeholders/people/${ownerEntry().owners!.stakeholder}`);
    await expect(page.getByTestId("person-page")).toBeVisible();
    await checkDialog(page, "Archive", "archive confirm");
  });
});

test.describe("TS-40 Confirm record dialog (T033)", () => {
  test("Confirm record opens its dialog", async ({ page }) => {
    const entry = key().find((candidate) => candidate.unverified?.confirmOutcome === "allowed")!;
    await signInAsSeeded(page, entry.seededUser);
    await moveTo(page, isPerson(entry.unverified!.id) ? `/stakeholders/people/${entry.unverified!.id}` : `/stakeholders/organisations/${entry.unverified!.id}`);
    await checkDialog(page, "Confirm record", "confirm record");
  });
});

// The responsive pass for the list and both record pages (T017). The forms, the duplicate warning, the tree and each
// dialog take theirs in their own blocks above, through `checkAtEveryWidth`.
for (const [band, width] of [["desktop", 1280], ["tablet", 1024], ["phone", 375]] as const) {
  test.describe(`TS-40 responsive pass at ${band} ${width} px (T017)`, () => {
    test.use({ viewport: { width, height: 900 } });

    test(`the list and both record pages at ${width} px`, async ({ page, browser }) => {
      await signInAsSeeded(page, personEntry().seededUser);
      await openList(page);
      expect(await sidewaysOverflow(page), "list").toBeLessThanOrEqual(0);
      await checkScreen(page, "stakeholder-list", `list ${width}`);
      await openPerson(page);
      expect(await sidewaysOverflow(page), "person page").toBeLessThanOrEqual(0);
      await checkScreen(page, "person-page", `person page ${width}`);
      // The organisation's key user may be another seeded user: a new browser context signs them in from the start,
      // as a separate test would; the app has no "switch user" while signed in.
      const second = await browser.newContext({ viewport: { width, height: 900 } });
      const organisationPage = await second.newPage();
      await signInAsSeeded(organisationPage, organisationEntry().seededUser);
      await openOrganisation(organisationPage);
      expect(await sidewaysOverflow(organisationPage), "organisation page").toBeLessThanOrEqual(0);
      await checkScreen(organisationPage, "organisation-page", `organisation page ${width}`);
      await second.close();
    });
  });
}

test.describe("TS-40 responsive pass, forms in one column at the phone width (T019)", () => {
  test.use({ viewport: { width: 375, height: 900 } });

  test("the create person form is one column at 375 px", async ({ page }) => {
    await signInAsSeeded(page, personEntry().seededUser);
    await openList(page);
    await page.getByRole("button", { name: "Create" }).click();
    await page.getByRole("menuitem", { name: "Person" }).click();
    const fields = page.getByTestId("record-form").locator("input, select, textarea");
    // The form is loaded when it is opened (register-registrations.tsx), so wait for its first field before counting.
    await expect(fields.first()).toBeVisible();
    const lefts = new Set<number>();
    for (let index = 0; index < await fields.count(); index += 1) lefts.add(Math.round((await fields.nth(index).boundingBox())?.x ?? 0));
    expect(lefts.size).toBe(1);
    expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);
    await checkScreen(page, "record-form", "create person form 375");
  });
});
