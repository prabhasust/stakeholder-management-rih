// T011 (TS-36 e2e part; FR-001, FR-003, FR-004; CR-F014-03, threat T-16): in the started system, the register's items
// show their own pages instead of "not ready", record addresses under Stakeholders reach the register, and a role that
// may not use Stakeholders still gets the shell's refusal for any record address, with no hint about the record.
// The register's own page content arrives with T017; until then this spec checks only what the shell decides.
import { expect, test } from "@playwright/test";
import { singleRoleUser } from "../helpers/shell-users";
import { openSignedIn, signInToShell } from "./support";

const NOT_READY = "This part of the hub is not ready yet. Go to Home.";

test.use({ viewport: { width: 1280, height: 900 } });

test("an Engager opening Stakeholders sees the register page, not the not-ready-yet page", async ({ page }) => {
  await signInToShell(page, singleRoleUser("engager"));
  await openSignedIn(page, "/stakeholders");
  await expect(page.getByTestId("page-title")).toHaveText("Stakeholders");
  await expect(page.getByTestId("page-area")).not.toContainText(NOT_READY);
});

test("an Engager opening a person or organisation record address reaches the register, not the shell's not-found page", async ({ page }) => {
  await signInToShell(page, singleRoleUser("engager"));
  for (const path of ["/stakeholders/people/00000000-0000-4000-8000-000000000001", "/stakeholders/organisations/00000000-0000-4000-8000-000000000002"]) {
    await openSignedIn(page, path);
    await expect(page.getByTestId("page-title"), path).not.toHaveText("Page not found");
  }
});

test("an item that is still not built shows the not-ready-yet page", async ({ page }) => {
  await signInToShell(page, singleRoleUser("engager"));
  await openSignedIn(page, "/issues"); // F-025 builds Priority map (CR-F025-05)
  await expect(page.getByTestId("page-message")).toHaveText(NOT_READY);
});

test("an Engager opening a sub-path of an item that does not own sub-paths sees the shell's not-found page", async ({ page }) => {
  await signInToShell(page, singleRoleUser("engager"));
  await openSignedIn(page, "/issues/ABC");
  await expect(page.getByTestId("page-title")).toHaveText("Page not found");
});

test("a Compliance Reviewer gets the same refusal for every record address under Stakeholders, naming no record (T-16)", async ({ page }) => {
  await signInToShell(page, singleRoleUser("compliance_reviewer"));
  await openSignedIn(page, "/stakeholders");
  const itemAnswer = await page.getByTestId("page-area").innerText();
  for (const path of ["/stakeholders/people/00000000-0000-4000-8000-000000000001", "/stakeholders/organisations/ORG-ZZZ"]) {
    await openSignedIn(page, path);
    // Same text as the item's own refusal, compared as the user sees it (innerText), waiting for the page to settle.
    await expect.poll(() => page.getByTestId("page-area").innerText(), { message: path }).toBe(itemAnswer);
  }
});
