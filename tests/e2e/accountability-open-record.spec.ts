// F-026 T029 (TS-22; FR-008, F-021 FR-023, SC-004): in the started system a commitment row and card open
// /my-commitments/{id}, a risk row and card open /risks/{id}, and an issue row and card are not links (no `issues` page is
// registered until F-022). The closed items are used because the three closed cases (an issue, a commitment and a risk)
// fit on one page and in one column. The card half goes green with the board (T049).
import { expect, test, type Page } from "@playwright/test";
import { accountabilityKey, accountabilityLayout } from "../support/accountability-doors";
import { moveTo, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1440, height: 900 } });

const laid = (caseId: string) => {
  const found = accountabilityLayout().cases.find((one) => one.caseId === caseId);
  if (!found) throw new Error(`The pack has no case ${caseId}.`);
  return found;
};

async function openAsEngager(page: Page, path: string): Promise<void> {
  await signInAsSeeded(page, accountabilityKey().pack.testers.engagerGeneral);
  await moveTo(page, path);
}

test("fr_008 a commitment and a risk row open their pages; an issue row is not a link", async ({ page }) => {
  await openAsEngager(page, "/accountability?status=closed");
  const rowOf = (caseId: string) => page.getByTestId("accountability-row").filter({ hasText: laid(caseId).title });
  await expect(rowOf("ACV-ISS-CLOSED").getByRole("link")).toHaveCount(0);
  await rowOf("ACV-COM-DONE").getByRole("link", { name: laid("ACV-COM-DONE").title }).click();
  await expect(page).toHaveURL(new RegExp(`/my-commitments/${laid("ACV-COM-DONE").id}$`));
  await moveTo(page, "/accountability?status=closed");
  await rowOf("ACV-RSK-CLOSED").getByRole("link", { name: laid("ACV-RSK-CLOSED").title }).click();
  await expect(page).toHaveURL(new RegExp(`/risks/${laid("ACV-RSK-CLOSED").id}$`));
});

test("fr_008 a commitment and a risk card open their pages; an issue card is not a link", async ({ page }) => {
  await openAsEngager(page, "/accountability?view=board&status=closed");
  const cardOf = (caseId: string) => page.locator(`[data-testid="board-card"][data-card-id="${laid(caseId).id}"]`);
  await expect(cardOf("ACV-ISS-CLOSED").getByRole("link")).toHaveCount(0);
  await cardOf("ACV-COM-DONE").getByRole("link").first().click();
  await expect(page).toHaveURL(new RegExp(`/my-commitments/${laid("ACV-COM-DONE").id}$`));
  await moveTo(page, "/accountability?view=board&status=closed");
  await cardOf("ACV-RSK-CLOSED").getByRole("link").first().click();
  await expect(page).toHaveURL(new RegExp(`/risks/${laid("ACV-RSK-CLOSED").id}$`));
});
