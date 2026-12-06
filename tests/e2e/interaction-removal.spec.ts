// T034 (TS-36 second part, TS-33 restore list part; FR-035, NFR-UX-10, UI-04, UI-05): as an S&E Lead, soft delete an interaction
// from its page and restore it from the restore list, by keyboard, and axe finds no WCAG 2.1 AA violation on the confirm step
// or on the restore list. The confirm step says what removing does and offers Cancel.
// NOT RUN in the build session (ports 3000 and 5173 are held): a person runs it.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { moveTo, signInAsSeeded, webMode } from "./framework-support";

test.skip(webMode() !== "simulated", "The simulated records mock and pack are needed.");

interface KeyFile { entries: Array<{ caseId: string; seededUser: string; removals?: Array<{ interaction: string; action: string; outcome: { expect: string } }> }> }
/** The key's first case in which a user soft deletes and then restores an interaction (INT-14-1). */
function softDeleteCase() {
  const key = JSON.parse(readFileSync("data/synthetic/answer-key/interaction-answer-key.json", "utf8")) as KeyFile;
  const entry = key.entries.find((candidate) => candidate.caseId === "INT-14-1" && candidate.removals?.[0]?.outcome.expect === "ok")!;
  return { seededUser: entry.seededUser, interaction: entry.removals![0].interaction };
}

const wcag = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

test("TS-36 the lead soft deletes from the page by keyboard, through a confirm step, and restores from the restore list", async ({ page }) => {
  const { seededUser, interaction } = softDeleteCase();
  await signInAsSeeded(page, seededUser);
  await moveTo(page, `/interactions/${interaction}`);

  const remove = page.getByRole("button", { name: "Soft delete" });
  await remove.focus();
  await page.keyboard.press("Enter");
  const confirm = page.getByTestId("remove-confirm");
  await expect(confirm).toBeVisible();
  await expect(confirm).toContainText("This takes the interaction out of every list and timeline. It is kept, and a");
  expect((await new AxeBuilder({ page }).withTags(wcag).analyze()).violations).toEqual([]);

  // Cancel changes nothing and gives focus back to the button that opened the step.
  await confirm.getByRole("button", { name: "Cancel" }).press("Enter");
  await expect(confirm).toHaveCount(0);
  await expect(remove).toBeFocused();

  await page.keyboard.press("Enter");
  await page.getByTestId("remove-confirm").getByRole("button", { name: "Soft delete" }).press("Enter");
  // The interaction is gone from its own address, as a missing one is.
  await expect(page.getByText("Soft delete")).toHaveCount(0);

  await moveTo(page, "/interactions");
  await page.getByRole("link", { name: "Soft-deleted interactions" }).press("Enter");
  const list = page.getByTestId("removed-interactions");
  await expect(list).toBeVisible();
  expect((await new AxeBuilder({ page }).withTags(wcag).analyze()).violations).toEqual([]);

  const row = list.getByRole("listitem").filter({ has: page.getByRole("button", { name: "Restore" }) }).first();
  await row.getByRole("button", { name: "Restore" }).press("Enter");
  await moveTo(page, `/interactions/${interaction}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("TS-33 a user who holds neither right sees no restore-list link", async ({ page }) => {
  // The key's "other roles refused" case (INT-14-8): the users named there hold neither right.
  const key = JSON.parse(readFileSync("data/synthetic/answer-key/interaction-answer-key.json", "utf8")) as KeyFile;
  await signInAsSeeded(page, key.entries.find((entry) => entry.caseId === "INT-14-8")!.seededUser);
  await moveTo(page, "/interactions");
  await expect(page.getByRole("link", { name: /Soft-deleted interactions|Archived interactions/ })).toHaveCount(0);
});
