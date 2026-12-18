// T005 (TS-05 route part; FR-025; CR-F016-04 part A, threat T-16): in the started system, the Interactions item shows
// its own page instead of "not ready", the five interaction addresses reach it, and a role that may not use the item
// gets the shell's refusal for every one of them, with no hint about the interaction. Written first: it fails until
// T009 builds the item. The page's own content (the list, the record page, the form) arrives with T023.
import { expect, test } from "@playwright/test";
import { singleRoleUser } from "../helpers/shell-users";
import { openSignedIn, signInToShell } from "./support";

const NOT_READY = "This part of the hub is not ready yet. Go to Home.";
const INTERACTION_ID = "5eed0003-0000-4000-8000-000000000101";
const SUB_PATHS = [`/interactions/${INTERACTION_ID}`, `/interactions/${INTERACTION_ID}/edit`, "/interactions/new", "/interactions/removed"];

test.use({ viewport: { width: 1280, height: 900 } });

// Owner, 16 Dec 2026 (DEC-F016-12, which UI-05 left open): the Interactions page is the list of the interactions the
// user may open, and beside it the restore-list links the user's rights allow. Nobody sees F-010's "not ready yet" words
// there any more. Each check waits for the settled page, never the loading one.
test("an Engager, who may restore nothing, sees the list of interactions, not the not-ready-yet words", async ({ page }) => {
  await signInToShell(page, singleRoleUser("engager"));
  await openSignedIn(page, "/interactions");
  await expect(page.getByTestId("page-title")).toHaveText("Interactions");
  await expect(page.getByTestId("interaction-list")).toBeVisible();
  await expect(page.getByTestId("page-area")).not.toContainText(NOT_READY);
  await expect(page.getByRole("link", { name: /Soft-deleted interactions|Archived interactions/ })).toHaveCount(0);
});

test("an S&E Lead sees the link to the soft-deleted list on the Interactions page, not the not-ready-yet words (UI-05)", async ({ page }) => {
  await signInToShell(page, singleRoleUser("se_lead"));
  await openSignedIn(page, "/interactions");
  await expect(page.getByRole("link", { name: "Soft-deleted interactions" })).toBeVisible();
  await expect(page.getByTestId("page-area")).not.toContainText(NOT_READY);
});

test("an Engager opening each interaction address reaches the interactions page, not the shell's not-found page", async ({ page }) => {
  await signInToShell(page, singleRoleUser("engager"));
  for (const path of SUB_PATHS) {
    await openSignedIn(page, path);
    await expect(page.getByTestId("page-area"), path).not.toContainText("Loading");
    await expect(page.getByTestId("page-title"), path).not.toHaveText("Page not found");
    // The restore-list address without a kind is the Interactions page itself, which is now the list.
    await expect(page.getByTestId("page-area"), path).not.toContainText(NOT_READY);
  }
});

test("an item that is still not built, such as Issues, still shows the not-ready-yet page, and its sub-paths are not found", async ({ page }) => {
  await signInToShell(page, singleRoleUser("engager"));
  await openSignedIn(page, "/issues");
  await expect(page.getByTestId("page-message")).toHaveText(NOT_READY);
  await openSignedIn(page, "/issues/ABC");
  await expect(page.getByTestId("page-title")).toHaveText("Page not found");
});

test("a Compliance Reviewer gets the same refusal for every interaction address, naming no interaction (T-16)", async ({ page }) => {
  await signInToShell(page, singleRoleUser("compliance_reviewer"));
  await openSignedIn(page, "/interactions");
  const itemAnswer = await page.getByTestId("page-area").innerText();
  for (const path of [...SUB_PATHS, "/interactions/ZZZ-999"]) {
    await openSignedIn(page, path);
    // Same text as the item's own refusal, compared as the user sees it (innerText), waiting for the page to settle.
    await expect.poll(() => page.getByTestId("page-area").innerText(), { message: path }).toBe(itemAnswer);
  }
});
