// F-023 T101 (TS-39; FR-031, FR-030, FR-019; Story 2 scenario 6): Home's "Open risks" card in the started web app.
import { expect, test, type Page } from "@playwright/test";
import { resetRecords } from "./framework-support";
import { openAs } from "./risk-support";

test.use({ viewport: { width: 1440, height: 900 } });
// The card counts the seeded risks, and specs earlier in the run share this started system.
test.beforeEach(async ({ request }) => { await resetRecords(request); });

const card = (page: Page) => page.getByRole("region", { name: "Open risks" });

interface Matrix { cells: Array<{ likelihood: number; consequence: number; count: number; band: { name: string } | null }>; total: number }

/** Opens Home and returns what the matrix door answered the card with. */
async function openHome(page: Page, profile: string): Promise<Matrix> {
  const reply = page.waitForResponse((response) => response.url().includes("/api/v1/risks/matrix?status=open"));
  await openAs(page, profile, "/");
  return await (await reply).json() as Matrix;
}

for (const profile of ["lead", "retailEngager"]) {
  test(`fr_031 the card shows the 25 counts and bands of the ${profile}'s own open risks`, async ({ page }) => {
    const matrix = await openHome(page, profile);
    expect(matrix.total).toBeGreaterThan(0);
    await expect(card(page).locator(".risk-cell")).toHaveCount(25);
    for (const cell of matrix.cells) {
      const risks = cell.count === 0 ? "No risks" : cell.count === 1 ? "1 risk" : `${cell.count} risks`;
      const words = `Likelihood ${cell.likelihood}, consequence ${cell.consequence}: ${risks}, ${cell.band?.name ?? "No band set"}`;
      await expect(card(page).getByText(words, { exact: true })).toHaveCount(1);
    }
    // The panel leads with the total of open risks (owner, 15 Dec 2026: the band chips replaced the "Risk" kind chip).
    await expect(card(page).locator(".risk-total")).toHaveText(`${matrix.total} open ${matrix.total === 1 ? "risk" : "risks"}`);
  });
}

test("fr_030 on a phone no band word is broken across two lines", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openHome(page, "lead");
  await expect(card(page).locator(".risk-cell")).toHaveCount(25);
  // One box for each line the word is drawn on.
  const lines = await card(page).locator(".risk-key li").evaluateAll((words) => words.map((word) => {
    const text = document.createRange();
    text.selectNodeContents(word);
    return text.getClientRects().length;
  }));
  expect(lines).toEqual(lines.map(() => 1));
});

test("fr_031 the card links to the register", async ({ page }) => {
  await openHome(page, "lead");
  await card(page).getByRole("link", { name: "Open the risk register" }).click();
  await expect(page.getByTestId("risk-table")).toBeVisible();
});

test("fr_019 someone who may open no risk sees the empty state and no number", async ({ page }) => {
  await openAs(page, "admin", "/");
  await expect(card(page)).toContainText("Risks you may open will be counted here");
  await expect(card(page)).not.toContainText(/\d/);
  await expect(card(page).getByRole("link")).toHaveCount(0);
});
