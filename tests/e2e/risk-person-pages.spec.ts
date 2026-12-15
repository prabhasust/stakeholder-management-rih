// F-023 T077 (TS-24; FR-018, FR-022, FS-REG-09): a risk shows on its person's page and that person's organisation's
// page with title, status and date, "Open risks only" keeps the open ones, and neither page rates anyone.
import { expect, test, type Page } from "@playwright/test";
import { openAs, packRisk, riskPage } from "./risk-support";

test.use({ viewport: { width: 1280, height: 900 } });

/** From the risk RSK-READY to the page of the external person linked to it. */
async function openLinkedPerson(page: Page): Promise<void> {
  await openAs(page, "lead", `/risks/${packRisk("RSK-READY").id}`);
  const view = await riskPage(page);
  await view.getByTestId("risk-people-card").getByRole("listitem").filter({ hasText: "Regulator" }).getByRole("link").click();
  await expect(page.getByTestId("linked-risks")).toBeVisible();
}

async function expectRisksList(page: Page): Promise<void> {
  const risks = page.getByTestId("linked-risks");
  const rowOf = (caseId: string) => risks.locator(`[data-linked-id="${packRisk(caseId).id}"]`);
  await expect(rowOf("RSK-READY")).toContainText(packRisk("RSK-READY").title);
  await expect(rowOf("RSK-READY")).toContainText(/open · \d{1,2} [A-Z][a-z]{2} 20\d\d/);
  await expect(rowOf("RSK-CLOSED")).toContainText("closed");

  const openOnly = risks.getByRole("checkbox", { name: "Open risks only" });
  await openOnly.check();
  await expect(rowOf("RSK-CLOSED")).toHaveCount(0);
  await expect(rowOf("RSK-READY")).toBeVisible();
  await openOnly.uncheck();
  await expect(rowOf("RSK-CLOSED")).toBeVisible();

  await expect(page.getByRole("main")).not.toContainText(/\brating\b|\bRated\b/i);
  await expect(risks).not.toContainText(/\b(Low|Medium|High|Extreme)\b|No band set/);
}

test("fr_018 the person's page lists the risk, filters to open ones and rates nobody", async ({ page }) => {
  await openLinkedPerson(page);
  await expectRisksList(page);
});

test("fr_018 the organisation's page lists its people's risks the same way", async ({ page }) => {
  await openLinkedPerson(page);
  await page.getByRole("main").locator("a[href^='/stakeholders/organisations/']").first().click();
  await expect(page).toHaveURL(/\/stakeholders\/organisations\//);
  await expect(page.getByTestId("linked-risks")).toBeVisible();
  await expectRisksList(page);
});
