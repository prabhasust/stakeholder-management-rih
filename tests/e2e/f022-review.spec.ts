// F-022 T050 (FR-022, FR-023, SC-007; T-REV-01, T-REV-02 screens): "Review overdue" in words with an icon on the library card and the position
// page, none on the retired or the future-dated position, and the "My positions with a review overdue" filter. Which positions are overdue is read
// from the answer key and the pack's layout, never from the screens' code.
// NOT RUN in the build session: the started system stops at the GEN-034 review record, which a person writes (see implementation-notes).
import { expect, test } from "@playwright/test";
import { keyEntries, messageLayout } from "../support/issue-doors";
import { moveTo, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1280, height: 900 } });

const laid = (id: string) => messageLayout().positions.find((position) => position.id === id)!;
const overdueCase = () => keyEntries("review-overdue").find((entry) => (entry.expectedIds?.length ?? 0) > 0)!;

test("fr_023 an overdue position's card and page say Review overdue in words with an icon", async ({ page }) => {
  const entry = overdueCase();
  const id = entry.expectedIds![0];
  await signInAsSeeded(page, entry.seededUser);
  await moveTo(page, "/positions");
  const flag = page.locator(`[data-position-id="${id}"]`).getByTestId("review-overdue");
  await expect(flag).toContainText("Review overdue");
  await expect(flag.locator("svg")).toHaveCount(1);
  await moveTo(page, `/positions/${id}`);
  const onPage = page.getByTestId("position-page").getByTestId("review-overdue");
  await expect(onPage).toContainText("Review overdue");
});

test("fr_023 a retired position with a past date and a future-dated position are not flagged", async ({ page }) => {
  const entry = overdueCase();
  const notOverdue = messageLayout().positions.filter((position) => !(entry.expectedIds ?? []).includes(position.id)
    && (position.status === "retired" || (position.nextReviewDaysFromT ?? 0) > 0));
  expect(notOverdue.length, "positions that must not be flagged").toBeGreaterThan(0);
  await signInAsSeeded(page, entry.seededUser);
  await moveTo(page, "/positions");
  for (const position of notOverdue) {
    const card = page.locator(`[data-position-id="${position.id}"]`);
    if (await card.count() > 0) await expect(card.getByTestId("review-overdue")).toHaveCount(0);
  }
});

test("fr_023 the owner's overdue filter lists the overdue positions they own", async ({ page }) => {
  const owner = messageLayout().userIds.owner;
  const entry = keyEntries("review-overdue").find((candidate) => candidate.seededUser === owner)!;
  const owned = (entry.expectedIds ?? []).filter((id) => laid(id).ownerId === owner);
  expect(owned.length).toBeGreaterThan(0);
  await signInAsSeeded(page, owner);
  await moveTo(page, "/positions");
  await page.getByLabel("My positions with a review overdue").check();
  for (const id of owned) await expect(page.locator(`[data-position-id="${id}"]`)).toBeVisible();
  await expect(page.getByTestId("position-card")).toHaveCount(owned.length);
});
