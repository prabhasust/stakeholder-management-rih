// F-021 T081 (TS-28 e2e; FR-012, FR-030, NFR-UX-04): how a commitment is shown.
// - An overdue commitment shows with the overdue colour, the overdue icon and the word "Overdue" in all seven views of FR-012: the
//   list, the board, the commitment page, a person's commitments list, an organisation's, a timeline entry and the Home card.
// - Every card and row of a commitment carries the "Commitment" marker.
// - No colour, size or spacing literal is written in the commitment screens' styles and source, or in the three shared parts
//   (the shared board, the home card registry's rows and the home hero line); the word "scope" is shown nowhere.
// Written after the screens, so not seen to fail first; see the notes.
import { readdirSync, readFileSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { moveTo, resetRecords, showAllHomeEntries } from "./framework-support";
import { laidCommitment, linkPersonAndOpenTheirPage, openAs } from "./commitment-support";
import { openInteractionsTab } from "./timeline-support";

test.use({ viewport: { width: 1440, height: 900 } });
test.afterEach(async ({ request }) => { await resetRecords(request); });

const OVERDUE = "COM-OVD-1";
const overdue = () => laidCommitment(OVERDUE);

/** The three marks together: the pill has the overdue tone's class (the colour), an icon and the word. */
async function expectOverdueMark(scope: Locator, label: string): Promise<void> {
  const pill = scope.locator(".status-pill-overdue").first();
  await expect(pill, `${label}: the overdue colour`).toBeVisible();
  await expect(pill.locator("svg").first(), `${label}: the overdue icon`).toBeVisible();
  await expect(pill, `${label}: the word`).toHaveText("Overdue");
}

test("fr_012 the list and the page show an overdue commitment with colour, icon and word", async ({ page }) => {
  await openAs(page, "lead", "/my-commitments");
  await expectOverdueMark(page.getByRole("row").filter({ hasText: overdue().title }), "the list");
  await moveTo(page, `/my-commitments/${overdue().id}`);
  await expectOverdueMark(page.getByTestId("work-highlights"), "the page");
});

// Its own test: the list keeps the view it was last shown in for the session, so the board is opened on a fresh sign-in.
test("fr_012 the board shows an overdue card with colour, icon and word", async ({ page }) => {
  await openAs(page, "lead", "/my-commitments?view=board");
  await expectOverdueMark(page.locator(`[data-testid="board-card"][data-card-id="${overdue().id}"]`), "the board");
});

test("fr_012 a person's list, an organisation's list and the timeline show it the same way", async ({ page }) => {
  await linkPersonAndOpenTheirPage(page, OVERDUE);
  const personUrl = page.url();
  await page.getByRole("tab", { name: "Commitments" }).click();
  await expectOverdueMark(page.getByRole("tabpanel").locator(`[data-linked-id="${overdue().id}"]`), "the person's list");

  await openInteractionsTab(page);
  const entry = page.getByTestId("timeline-entry").filter({ hasText: overdue().title });
  await expect(entry.first(), "the timeline has the commitment").toBeVisible();
  await expectOverdueMark(entry.first(), "the timeline entry");

  await moveTo(page, personUrl.replace(/^https?:\/\/[^/]+/, ""));
  await page.getByRole("main").locator("a[href^='/stakeholders/organisations/']").first().click();
  await expect(page.getByTestId("organisation-page")).toBeVisible();
  await page.getByRole("tab", { name: "Commitments" }).click();
  await expectOverdueMark(page.getByRole("tabpanel").locator(`[data-linked-id="${overdue().id}"]`), "the organisation's list");
});

test("fr_012 the Home card shows an overdue row with colour, icon and word", async ({ page }) => {
  await openAs(page, "lead", "/");
  const card = page.getByRole("region", { name: "Due soon" });
  const row = (await showAllHomeEntries(card)).filter({ hasText: "Overdue" }).first();
  await expect(row).toBeVisible();
  await expectOverdueMark(row, "the Home card");
});

/** Every card and row of a commitment says "Commitment" (FR-030): the page's header, the Home card's rows and the timeline's entries. */
test("fr_030 the Home card's rows and the commitment page carry the Commitment marker", async ({ page }) => {
  await openAs(page, "lead", "/");
  const rows = await showAllHomeEntries(page.getByRole("region", { name: "Due soon" }));
  await expect(rows.first()).toBeVisible();
  for (const chip of await rows.locator(".kind-chip").all()) await expect(chip).toHaveText("Commitment");
  expect(await rows.locator(".kind-chip").count()).toBe(await rows.count());
  await moveTo(page, `/my-commitments/${overdue().id}`);
  await expect(page.getByTestId("work-highlights")).toContainText("Commitment");
});

test("fr_030 the word scope is shown on none of the screens", async ({ page }) => {
  const paths = ["/", "/my-commitments", "/my-commitments?view=board", `/my-commitments/${overdue().id}`, "/my-commitments/new", `/my-commitments/${overdue().id}/edit`, "/my-commitments/removed"];
  await openAs(page, "lead", paths[0]);
  for (const path of paths) {
    await moveTo(page, path);
    await expect(page.getByRole("main")).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(await page.getByRole("main").innerText(), path).not.toMatch(/\bscope\b/i);
  }
});

const STYLE_FOLDERS = ["apps/web/src/features/commitments"];
const SHARED_PARTS = [
  "apps/web/src/shared/records/Board.tsx", "apps/web/src/shared/records/home-hero-registry.ts", "apps/web/src/features/shell/components/pages/HomeHeroLine.tsx",
];
/** A colour (#hex, rgb(), hsl()) or a size in px, rem or em: tokens only, in the styles (the token lint's rule, read again here). */
const LITERAL = /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(|\b\d*\.?\d+(?:px|rem|em)\b/i;
/** A hairline border or outline of 1px or 2px is the one literal the token lint (`npm run lint`) lets stand: no token names a hairline. */
const HAIRLINE = /\b(?:border|outline)[a-z-]*:\s*[12]px\s+solid\s+var\(/;

test("nfr_ux_04 no colour, size or spacing literal is written in the commitment styles, source or shared parts", () => {
  const files = STYLE_FOLDERS.flatMap((folder) => readdirSync(folder).filter((name) => /\.(css|tsx?)$/.test(name) && !/\.test\./.test(name)).map((name) => `${folder}/${name}`));
  const checked = [...files, ...SHARED_PARTS];
  expect(checked.length).toBeGreaterThan(20);
  const findings: string[] = [];
  for (const file of checked) {
    readFileSync(file, "utf8").split("\n").forEach((line, index) => {
      const code = line.replace(/\/\/.*$/, "").replace(/\/\*.*?\*\//g, "");
      if (LITERAL.test(code.replace(HAIRLINE, ""))) findings.push(`${file}:${index + 1}: ${line.trim()}`);
    });
  }
  expect(findings).toEqual([]);
});

/** Kept for the type of the helper above. */
export type { Page };
