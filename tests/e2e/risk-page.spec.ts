// F-023 T072 (TS-25, TS-27, TS-28; FR-008, FR-022, FR-024, FR-030): what a risk's page shows and the words it uses.
import { expect, test } from "@playwright/test";
import { openAs, packRisk, riskPage } from "./risk-support";

test.use({ viewport: { width: 1280, height: 900 } });

test("fr_008 the page has its sections, each list headed with its own number", async ({ page }) => {
  const risk = packRisk("RSK-TWICE");
  await openAs(page, "lead", `/risks/${risk.id}`);
  const view = await riskPage(page);
  await expect(view.getByRole("heading", { name: "Details" })).toBeVisible();
  await expect(view.getByRole("heading", { name: "Actions", exact: true })).toBeVisible();
  for (const [testId, heading] of [
    ["risk-people-card", "People"], ["risk-issues-card", "Issues"], ["risk-interactions-card", "Interactions"], ["risk-history-card", "Escalation history"],
  ]) {
    const card = view.getByTestId(testId);
    const title = card.getByRole("heading", { name: new RegExp(`^${heading} \\(\\d+\\)$`) });
    await expect(title).toBeVisible();
    const counted = Number(/\((\d+)\)/.exec((await title.textContent()) ?? "")![1]);
    await expect(card.getByRole("listitem")).toHaveCount(counted);
  }
  await expect(view.getByTestId("risk-history-card").getByRole("listitem")).toHaveCount(risk.history.length);
});

test("fr_022 status, band, escalation and sensitivity are said in words with an icon, and dates read plainly", async ({ page }) => {
  const risk = packRisk("RSK-ESC-RECENT");
  await openAs(page, "lead", `/risks/${risk.id}`);
  const view = await riskPage(page);
  const highlights = view.getByTestId("risk-highlights");
  await expect(highlights.locator(".kind-chip")).toHaveText("Risk");
  await expect(highlights.locator(".icon-tile").first()).toBeVisible();
  await expect(highlights).toContainText("Open");
  await expect(highlights).toContainText("Escalated to ELT");
  await expect(highlights).toContainText("Sensitive");
  // Each pill and chip carries a drawing beside its word, so colour is never the only signal.
  for (const word of ["Open", "Escalated to ELT"]) await expect(highlights.getByText(word, { exact: true }).locator("xpath=..").locator("svg").first()).toBeVisible();
  await expect(view.getByTestId("risk-history-card")).toContainText(/on \d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) 20\d\d/);
  await expect(view).not.toContainText(/\bscope\b/i);
  await expect(view.getByTestId("risk-people-card")).not.toContainText(/rating/i);
});

test("fr_008 a masked field says it is hidden and carries no value", async ({ page }) => {
  const risk = packRisk("RSK-TWICE");
  await page.route(`**/api/v1/risks/${risk.id}`, async (route) => {
    const reply = await route.fetch();
    const body = await reply.json();
    await route.fulfill({
      response: reply,
      json: { ...body, description: null, maskedFields: ["description", "note"], history: body.history.map((line: object) => ({ ...line, note: null })) },
    });
  });
  await openAs(page, "execFull", `/risks/${risk.id}`);
  const view = await riskPage(page);
  await expect(view.getByTestId("risk-details-card")).toContainText("Hidden");
  await expect(view.getByTestId("risk-history-card")).toContainText("Hidden");
});

test("fr_024 a page with lists cut off says so", async ({ page }) => {
  const risk = packRisk("RSK-READY");
  await page.route(`**/api/v1/risks/${risk.id}`, async (route) => {
    const reply = await route.fetch();
    await route.fulfill({ response: reply, json: { ...await reply.json(), complete: false } });
  });
  await openAs(page, "lead", `/risks/${risk.id}`);
  await expect(await riskPage(page)).toContainText("Some lists on this page show only the first 200 entries.");
});
