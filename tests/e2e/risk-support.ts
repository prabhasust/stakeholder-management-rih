// F-023 browser specs: what the risk specs share. Users and risks come from the pack's risk plan, never typed here.
import { expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { layoutRisks, type LaidRisk, type RiskLayout } from "../../data/synthetic/risk-layout";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { moveTo, signInAsSeeded } from "./framework-support";

let loaded: RiskLayout | undefined;
export function riskPack(): RiskLayout {
  loaded ??= layoutRisks((JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers);
  return loaded;
}

export function packRisk(caseId: string): LaidRisk {
  const risk = riskPack().risks.find((candidate) => candidate.caseId === caseId);
  if (!risk) throw new Error(`No risk ${caseId} in the pack.`);
  return risk;
}

/** Signs in as a user of the risk plan's profiles and goes to an address of the app. */
export async function openAs(page: Page, profile: string, path: string): Promise<void> {
  await signInAsSeeded(page, riskPack().userIds[profile]);
  await moveTo(page, path);
}

/** The risk page once its content is shown. */
export async function riskPage(page: Page) {
  const view = page.getByTestId("risk-page");
  await expect(view).toBeVisible();
  return view;
}
