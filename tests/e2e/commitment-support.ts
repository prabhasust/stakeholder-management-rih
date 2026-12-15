// F-021 browser specs: what the commitment specs share. Users and commitments come from the pack's commitment plan, never typed here.
import { type Page } from "@playwright/test";
import { commitmentLayout, laidCommitment } from "../support/commitment-doors";
import { moveTo, signInAsSeeded } from "./framework-support";

export { commitmentLayout, laidCommitment };

/** Signs in as a user of the commitment plan's profiles and goes to an address of the app. */
export async function openAs(page: Page, profile: string, path: string): Promise<void> {
  await signInAsSeeded(page, commitmentLayout().userIds[profile]);
  await moveTo(page, path);
}

/**
 * Links a person to the pack's commitment, as the lead on its page, then follows the person's link to their page. The pack's overdue
 * commitments have no linked person, so a spec about a person's or an organisation's list makes one here (reset the pack after).
 */
export async function linkPersonAndOpenTheirPage(page: Page, caseId: string): Promise<void> {
  await openAs(page, "lead", `/my-commitments/${laidCommitment(caseId).id}`);
  await page.getByRole("button", { name: "Link a person" }).click();
  const dialog = page.getByTestId("commitment-add-person-dialog");
  await dialog.getByLabel("Search people").fill("Synth");
  await dialog.getByRole("button", { name: "Search" }).click();
  await dialog.getByRole("option").first().click();
  await dialog.getByLabel("Role on this commitment").selectOption({ index: 1 });
  await dialog.getByRole("button", { name: "Link person" }).click();
  await page.getByTestId("commitment-linked-person").getByRole("link").first().click();
  await page.getByTestId("person-page").waitFor();
}

/** The commitment form of S-4. */
export const commitmentForm = (page: Page) => page.getByTestId("commitment-form");

/** The internal person the pack pairs with the Network record owner: the owner the form can choose (hub-records.ts). */
export const NETWORK_OWNER_NAME = "Synth InternalNET";

/** Fills what a new commitment needs: a title, who made it, a due date and an owner. The team is left to the caller. */
export async function fillNewCommitment(page: Page, title: string): Promise<void> {
  const fields = commitmentForm(page);
  await fields.getByLabel(/^Title/).fill(title);
  await fields.getByLabel(/^Made by/).selectOption("client");
  await fields.getByLabel(/^Due date/).fill("2027-03-15");
  await fields.getByLabel(/^Team/).selectOption("network");
  await fields.getByRole("button", { name: /^(Choose|Change) owner$/ }).click();
  const picker = page.getByTestId("owner-picker");
  await picker.getByRole("option").first().waitFor();
  await picker.getByRole("option", { name: new RegExp(NETWORK_OWNER_NAME) }).click();
  await picker.getByRole("button", { name: "Save", exact: true }).click();
}
