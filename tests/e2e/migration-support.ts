// F-033 browser specs (TS-37, TS-38, TS-39): what they share. The steward, the files and the table path come from the pack and its
// answer key, never typed here. Synthetic data only.
import { expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { answerKey, generatedFile, MASTER_WORKBOOK_PATH, networkSteward } from "../helpers/migration-batches";
import { moveTo, signInAsSeeded } from "./framework-support";

export { answerKey, generatedFile };

/** The batches in the key's load order: the spreadsheet first, then each ARIA file (FS-MIG-04). */
export const loadOrder = () => [...answerKey.batches].sort((first, second) => first.loadOrder - second.loadOrder);

/** Signs the network data steward in and moves to an address of the app. */
export async function openAsSteward(page: Page, path: string): Promise<void> {
  await signInAsSeeded(page, networkSteward().hubUserId);
  await moveTo(page, path);
}

/** Signs any seeded user in and moves to an address of the app. */
export async function openAs(page: Page, userId: string, path: string): Promise<void> {
  await signInAsSeeded(page, userId);
  await moveTo(page, path);
}

/** Starts an import through the dialog, as the steward does: the pack's workbook, or one of its CSV files. Ends on the staged summary. */
export async function stageThroughDialog(page: Page, file: string, templateCode: string): Promise<void> {
  await page.getByRole("button", { name: "Start an import" }).click();
  const dialog = page.getByTestId("start-import-dialog");
  // The templates arrive after the dialog opens and the dialog then chooses its first one, so the choice is made until it holds.
  const template = dialog.getByLabel("Template");
  await expect(async () => {
    await template.selectOption(templateCode);
    await expect(template).toHaveValue(templateCode, { timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
  if (file.endsWith(".xlsx")) {
    await dialog.getByLabel("Workbook path in your drive").fill(MASTER_WORKBOOK_PATH);
    await dialog.getByLabel("Table").fill("Contacts");
  } else {
    await dialog.getByLabel("CSV file").setInputFiles({ name: file, mimeType: "text/csv", buffer: Buffer.from(generatedFile(file)) });
  }
  await dialog.getByRole("button", { name: "Stage the file" }).click();
  // Staging reads the whole file (the workbook through the connector), so it can take longer than the default wait.
  await expect(dialog.getByRole("status").or(dialog.getByRole("alert")).first()).toBeVisible({ timeout: 30_000 });
  // If the dialog answered with a refusal, the failure names it.
  expect(await dialog.getByRole("alert").allInnerTexts(), "the dialog refused the file").toEqual([]);
  await expect(dialog.getByRole("status")).toContainText("Staged");
}

/** Stages a file and opens its batch page. */
export async function stageAndOpen(page: Page, file: string, templateCode: string): Promise<void> {
  await stageThroughDialog(page, file, templateCode);
  await page.getByTestId("start-import-dialog").getByRole("button", { name: "Open the batch" }).click();
  await expect(page.getByTestId("batch-page")).toBeVisible();
}

/**
 * Presses a step button of the batch page and waits for the batch to move on: the next step's button appears, or, after sign-off,
 * the page says who signed it off. (The counts line also says "Loaded", so the status words alone cannot be waited for.)
 */
export async function runStep(page: Page, button: "Check" | "Load" | "Sign off"): Promise<void> {
  await page.getByRole("button", { name: button, exact: true }).click();
  const next = { Check: "Load", Load: "Sign off" }[button as "Check" | "Load"];
  if (next === undefined) await expect(page.getByTestId("batch-page")).toContainText("Signed off by", { timeout: 60_000 });
  else await expect(page.getByRole("button", { name: next, exact: true })).toBeVisible({ timeout: 60_000 });
}

/** The size of the file the pack wrote, for a spec that must say it is the pack's. */
export const fileSize = (file: string): number => readFileSync(`data/synthetic/generated/migration/${file}`).length;
