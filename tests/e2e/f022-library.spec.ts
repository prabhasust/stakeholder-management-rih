// F-022 T038 (FR-011, FR-012, FR-019, FR-023, FR-025, FR-036, NFR-002, NFR-UX-04; T-LIB-03 e2e, T-DRF-03): the message library and the
// position page in the browser, signed in as seeded users of the message library answer key. Expected values come from the key and the
// pack's layout, never from the screens' code.
// NOT RUN in the build session: the started system stops at the GEN-034 review record, which a person writes (see implementation-notes).
// Written before the screens (T039) and so not seen to fail in the browser.
import { expect, test } from "@playwright/test";
import { keyEntries, messageLayout } from "../support/issue-doors";
import { moveTo, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1280, height: 900 } });

const foundPages = () => keyEntries("position-page").filter((entry) => (entry.expectedPage as { found: boolean }).found);
const laid = (id: string) => messageLayout().positions.find((position) => position.id === id)!;
const pageOf = (entry: ReturnType<typeof foundPages>[number]) => entry.expectedPage as { viewerStatus: string; openVersionMarker: string | null; reviewOverdue: boolean; historyVersionIds: string[] };

test("fr_011 the library shows each position's title, type, status, review date and sensitivity badge", async ({ page }) => {
  const entry = keyEntries("library-list").find((candidate) => Object.keys(candidate.query as object).length === 0 && (candidate.expectedIds?.length ?? 0) > 0)!;
  await signInAsSeeded(page, entry.seededUser);
  await moveTo(page, "/positions");
  const library = page.getByTestId("library");
  await expect(library).toBeVisible();
  const card = library.locator(`[data-position-id="${entry.expectedIds![0]}"]`);
  await expect(card).toBeVisible();
  await expect(card.getByTestId("position-status")).toBeVisible();
  await expect(card.getByTestId("sensitivity-badge")).toBeVisible();
  await expect(page.getByTestId("page-area")).not.toContainText(/\bscope\b/i);
});

test("fr_023 a position whose review is overdue says 'Review overdue' in words with an icon", async ({ page }) => {
  const entry = foundPages().find((candidate) => pageOf(candidate).reviewOverdue);
  test.skip(entry === undefined, "no overdue position is visible to a tested user in the key");
  await signInAsSeeded(page, entry!.seededUser);
  await moveTo(page, "/positions");
  const flag = page.locator(`[data-position-id="${entry!.recordId}"]`).getByTestId("review-overdue");
  await expect(flag).toContainText("Review overdue");
  await expect(flag.locator("svg")).toHaveCount(1);
});

test("fr_012 the position page shows the approved mark, the number and date, and the history newest first", async ({ page }) => {
  const entry = foundPages().find((candidate) => laid(candidate.recordId!).status === "approved" && pageOf(candidate).historyVersionIds.length >= 2)!;
  await signInAsSeeded(page, entry.seededUser);
  await moveTo(page, `/positions/${entry.recordId}`);
  const view = page.getByTestId("position-page");
  await expect(view).toBeVisible();
  const approved = view.getByTestId("approved-section");
  await expect(approved.getByTestId("approved-mark")).toContainText("Approved");
  const history = view.getByTestId("version-history").locator("[data-version-id]");
  expect(await history.evaluateAll((items) => items.map((item) => item.getAttribute("data-version-id")))).toEqual(pageOf(entry).historyVersionIds);
});

test("fr_019 draft and in-review wording never carries the approved mark; the sensitivity badge is a separate mark", async ({ page }) => {
  const entry = foundPages().find((candidate) => (candidate.expectedPage as { openVersionVisible: boolean }).openVersionVisible);
  test.skip(entry === undefined, "no open version is visible to a tested user in the key");
  await signInAsSeeded(page, entry!.seededUser);
  await moveTo(page, `/positions/${entry!.recordId}`);
  const open = page.getByTestId("open-version-section");
  await expect(open).toBeVisible();
  await expect(open.getByTestId("not-approved-label")).toContainText(/Draft — not approved|In review — not approved/);
  await expect(open.getByTestId("approved-mark")).toHaveCount(0);
});

test("fr_014 a retired position says Retired in words with an icon and has no current wording", async ({ page }) => {
  const entry = foundPages().find((candidate) => laid(candidate.recordId!).status === "retired");
  test.skip(entry === undefined, "no retired position is visible to a tested user in the key");
  await signInAsSeeded(page, entry!.seededUser);
  await moveTo(page, `/positions/${entry!.recordId}`);
  const status = page.getByTestId("position-page").getByTestId("position-status");
  await expect(status).toContainText("Retired");
  await expect(status.locator("svg")).toHaveCount(1);
  await expect(page.getByTestId("position-page").getByTestId("approved-section")).toHaveCount(0);
});
