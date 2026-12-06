// Helpers for the Ask pane end-to-end specs (F-028 T015). Synthetic accounts only.
import { expect, type Page } from "@playwright/test";
import { singleRoleUser } from "../helpers/shell-users";
import { signInToShell } from "./support";

/** A seeded account that may use the hub; the answer text each spec expects comes from the started system, not here. */
export const asker = singleRoleUser("engager");

export async function signInAsAsker(page: Page): Promise<void> {
  await signInToShell(page, asker);
}

export async function openAskPane(page: Page): Promise<void> {
  await page.getByTestId("header-ask").click();
  await expect(page.getByTestId("ask-pane")).toBeVisible();
}

/** `waitMs` is how long to wait for the reply; a slow fault (an 8 s attempt limit and a retry) needs more than the default. */
export async function ask(page: Page, question: string, waitMs = 5_000): Promise<void> {
  await page.getByTestId("ask-question").fill(question);
  await page.getByTestId("ask-submit").click();
  await expect(page.getByTestId("ask-working")).toHaveCount(0, { timeout: waitMs });
}
