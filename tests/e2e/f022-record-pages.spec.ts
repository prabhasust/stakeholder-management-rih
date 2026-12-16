// F-022 T031 (CR-F022-05; FR-006, FS-POS-01, FS-REG-09; T-REC-01): a person's page in the browser lists each linked issue with
// its type chip and state of play, only the issues the viewer may open. Expected ids come from the answer key's
// `record-page-state-of-play` cases and the type and words from the pack's layout.
// NOT RUN in the build session: the started system stops at the GEN-034 review record, which a person writes (see
// implementation-notes). The backend half is run by tests/system/f022-record-pages.test.ts.
import { expect, test } from "@playwright/test";
import { issueTypeWords } from "../../apps/web/src/features/issues/issue-words";
import { mayOpenPerson, keyEntries, messageLayout } from "../support/issue-doors";
import { moveTo, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1280, height: 900 } });

const cases = () => keyEntries("record-page-state-of-play")
  .filter((entry) => (entry.expectedPage as { stateOfPlayIssueIds: string[] }).stateOfPlayIssueIds.length > 0 && mayOpenPerson(entry.seededUser, entry.recordId!));

test("fs_reg_09 a person's Issues section shows each issue's type chip and state of play", async ({ page }) => {
  const entry = cases()[0];
  expect(cases().length, "the key has a case to run").toBeGreaterThan(0);
  await signInAsSeeded(page, entry.seededUser);
  // The person page lists its issues in a section headed "Issues" (UI-06; FR-006), not in a tab of their own.
  await moveTo(page, `/stakeholders/people/${entry.recordId}`);
  for (const id of (entry.expectedPage as { stateOfPlayIssueIds: string[] }).stateOfPlayIssueIds) {
    const issue = messageLayout().issues.find((candidate) => candidate.id === id)!;
    const row = page.getByTestId("linked-issues").locator(`[data-linked-id="${id}"]`);
    await expect(row).toBeVisible();
    await expect(row.getByTestId("issue-type-chip")).toHaveText(issueTypeWords(issue.issueType)!);
    await expect(row.getByTestId("issue-state-of-play")).toHaveText(issue.stateOfPlay);
  }
  await expect(page.getByTestId("page-area")).not.toContainText(/\bscope\b/i);
});

test("fs_reg_09 an issue the viewer may not open is not listed on the person's page", async ({ page }) => {
  const hiding = keyEntries("record-page-state-of-play").find((entry) => mayOpenPerson(entry.seededUser, entry.recordId!)
    && (entry.expectedPage as { stateOfPlayIssueIds: string[] }).stateOfPlayIssueIds.length < messageLayout().issues.filter((issue) => issue.links.some((link) => link.personId === entry.recordId)).length);
  test.skip(hiding === undefined, "the key holds no person with an issue hidden from a viewer");
  await signInAsSeeded(page, hiding!.seededUser);
  await moveTo(page, `/stakeholders/people/${hiding!.recordId}`);
  await expect(page.getByTestId("linked-issues")).toBeVisible();
  const shown = new Set((hiding!.expectedPage as { stateOfPlayIssueIds: string[] }).stateOfPlayIssueIds);
  for (const issue of messageLayout().issues.filter((candidate) => candidate.links.some((link) => link.personId === hiding!.recordId) && !shown.has(candidate.id))) {
    await expect(page.getByTestId("linked-issues").locator(`[data-linked-id="${issue.id}"]`)).toHaveCount(0);
  }
});
