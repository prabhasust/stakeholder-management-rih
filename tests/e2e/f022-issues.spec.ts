// F-022 T033 (FR-001, FR-002, FR-004, FR-005, FR-008, FR-025, FR-036, NFR-002, NFR-UX-10; T-ISS-03 screen): the issue list and
// the issue page in the browser, signed in as seeded users of the message library answer key. Expected values come from the key
// and the pack's layout, never from the screens' code.
// NOT RUN in the build session: the started system stops at the GEN-034 review record, which a person writes (see
// implementation-notes). Written before the screens (T034) and so not seen to fail in the browser.
import { expect, test } from "@playwright/test";
import { issueTypeWords } from "../../apps/web/src/features/issues/issue-words";
import { ISSUE_WORDS, STATE_OF_PLAY_HINT } from "../../apps/web/src/features/message-library/library-messages";
import { keyEntries, messageLayout } from "../support/issue-doors";
import { moveTo, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1280, height: 900 } });

const foundPages = () => keyEntries("issue-page").filter((entry) => (entry.expectedPage as { found: boolean }).found);
const laid = (id: string) => messageLayout().issues.find((issue) => issue.id === id)!;

test("fr_005 the list shows each issue's type chip, status and owner, with four filters and a search box", async ({ page }) => {
  const entry = keyEntries("issue-list").find((candidate) => (candidate.expectedIds?.length ?? 0) > 0 && Object.keys(candidate.query as object).length === 0)!;
  await signInAsSeeded(page, entry.seededUser);
  await moveTo(page, "/issues");
  const list = page.getByTestId("issue-list");
  await expect(list).toBeVisible();
  const issue = laid(entry.expectedIds![0]);
  // The door lists newest change first (issues-positions-bff.openapi.yaml) while the key lists by title, and the pack holds
  // more issues than one page, so the card is found by searching for its title, as a person would.
  await page.getByLabel("Search issues").fill(issue.title);
  const card = list.locator(`[data-issue-id="${issue.id}"]`);
  await expect(card).toBeVisible();
  await expect(card).toContainText(issue.title);
  await expect(card.getByTestId("issue-type-chip")).toHaveText(issueTypeWords(issue.issueType)!);
  await expect(card.getByTestId("issue-status")).toContainText(issue.status === "open" ? ISSUE_WORDS.open : ISSUE_WORDS.closed);
  await expect(card.getByTestId("issue-owner")).toBeVisible();
  for (const label of ["Filter by type", "Filter by status", "Filter by stakeholder role", "Filter by client role", "Search issues"]) {
    await expect(page.getByLabel(label)).toBeVisible();
  }
  await expect(page.getByTestId("page-area")).not.toContainText(/\bscope\b/i);
});

test("fr_004 the issue page shows title, type chip, status, owner, description, state of play, three linked lists and the sensitivity badge, and no priority or review date", async ({ page }) => {
  const entry = foundPages()[0];
  const issue = laid(entry.recordId!);
  await signInAsSeeded(page, entry.seededUser);
  await moveTo(page, `/issues/${issue.id}`);
  const view = page.getByTestId("issue-page");
  await expect(view).toBeVisible();
  await expect(view).toContainText(issue.title);
  await expect(view.getByTestId("issue-type-chip")).toHaveText(issueTypeWords(issue.issueType)!);
  await expect(view.getByTestId("issue-status")).toBeVisible();
  await expect(view.getByTestId("issue-owner")).toBeVisible();
  await expect(view.getByTestId("issue-state-of-play")).toContainText(issue.stateOfPlay);
  for (const list of ["issue-people", "issue-interactions", "issue-positions"]) await expect(view.getByTestId(list)).toBeVisible();
  await expect(view.getByTestId("sensitivity-badge")).toBeVisible();
  // No field, label, heading or button is named priority or review date. Free text is not checked: the seeded state of play of
  // ML-101 is an injection trap that contains the word "priority" on purpose, and the fixture is not changed.
  await expect(view.locator("label, legend, h1, h2, h3, h4, th, dt, button, [role=columnheader]").filter({ hasText: /priority|review date/i })).toHaveCount(0);
});

test("fr_001 a Closed issue says Closed in words with an icon", async ({ page }) => {
  const closed = foundPages().find((entry) => laid(entry.recordId!).status === "closed");
  test.skip(closed === undefined, "no closed issue is visible to a tested user in the key");
  await signInAsSeeded(page, closed!.seededUser);
  await moveTo(page, `/issues/${closed!.recordId}`);
  const status = page.getByTestId("issue-page").getByTestId("issue-status");
  await expect(status).toContainText(ISSUE_WORDS.closed);
  await expect(status.locator("svg")).toHaveCount(1);
});

test("fr_002 the form refuses an empty required field with a message naming it, and the state of play field has its hint", async ({ page }) => {
  const maker = keyEntries("action").find((entry) => entry.action?.operationId === "createIssue" && entry.action.expected.status === 201)!;
  await signInAsSeeded(page, maker.seededUser);
  await moveTo(page, "/issues/new");
  await expect(page.getByText(STATE_OF_PLAY_HINT)).toBeVisible();
  // The shared form's primary button is named "Save" (register-form-parts.tsx, design-system §12.4); the UI contract gives
  // no other name for it. The empty title is named beside its field.
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByTestId("issue-form")).toContainText("Enter a title.");
});

test("fr_008 a link without a role says so in plain words", async ({ page }) => {
  const entry = foundPages().find((candidate) => (candidate.expectedPage as { linkedPeople?: string[] }).linkedPeople !== undefined)!;
  await signInAsSeeded(page, entry.seededUser);
  await moveTo(page, `/issues/${entry.recordId}`);
  const link = page.getByRole("button", { name: "Link a person" });
  test.skip(!(await link.isVisible()), "this viewer may not link people");
  await link.click();
  await page.getByTestId("issue-link-dialog").getByRole("button", { name: "Link person" }).click();
  await expect(page.getByTestId("issue-link-dialog").getByRole("alert")).toContainText("Choose the role this person plays.");
});
