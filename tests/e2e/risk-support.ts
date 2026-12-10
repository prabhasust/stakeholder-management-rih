// F-023 browser specs: what the risk specs share. Users and risks come from the pack's risk plan, never typed here.
import { expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { userSeesRecord } from "../../data/synthetic/access-answer-key";
import { accountabilityItemsOf } from "../../data/synthetic/accountability-items";
import { layoutRisks, type LaidRisk, type Level, type RiskLayout } from "../../data/synthetic/risk-layout";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import type { Sensitivity } from "../../data/synthetic/types";
import { accountabilityLayout } from "../support/accountability-doors";
import { moveTo, signInAsSeeded } from "./framework-support";

const seededUsers = (): SeededHubUserEntry[] =>
  (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers;

let loaded: RiskLayout | undefined;
export function riskPack(): RiskLayout {
  loaded ??= layoutRisks(seededUsers());
  return loaded;
}

/** An escalated risk as the escalated list shows it. `on` is the stored date, before the mock moves it to today. */
export interface EscalatedRisk { title: string; level: Level; on: string; sensitivity: Sensitivity }

/**
 * Every escalated risk in the pack that a profile may open and that is not removed, newest escalation first.
 * The risks come from two plans: F-023's risk plan, and F-026's accountability cases, which add an escalated risk of their
 * own. The escalated list shows both. Whether the profile may open a risk is the pack's access rule, the same one both
 * answer keys use.
 */
export function escalatedRisksFor(profile: string): EscalatedRisk[] {
  const user = seededUsers().find((candidate) => candidate.hubUserId === riskPack().userIds[profile]);
  if (!user) throw new Error(`No seeded user for the risk plan's profile ${profile}.`);
  const mayOpen = (risk: { scope: string; sensitivity: Sensitivity }) => userSeesRecord(user, "srih_risks", risk.scope, risk.sensitivity);

  const fromRiskPlan = riskPack().risks
    .filter((risk) => risk.escalation !== null && !risk.archived && mayOpen(risk))
    .map((risk): EscalatedRisk => ({ title: risk.title, level: risk.escalation!.level, on: risk.escalation!.on, sensitivity: risk.sensitivity }));

  // The accountability layout says only that a case is escalated; its level and date are set on the row the generator writes.
  const accountability = accountabilityLayout();
  const accountabilityRows = accountabilityItemsOf(accountability).map((item) => item.mockSeedForm);
  const fromAccountabilityPlan = accountability.cases
    .filter((one) => one.type === "risk" && one.escalated && one.removal === null && mayOpen(one))
    .map((one): EscalatedRisk => {
      const row = accountabilityRows.find((candidate) => candidate.srih_riskid === one.id);
      if (!row) throw new Error(`The accountability items have no row for ${one.caseId}.`);
      return { title: one.title, level: row.srih_escalatedto as Level, on: String(row.srih_escalatedon), sensitivity: one.sensitivity };
    });

  return [...fromRiskPlan, ...fromAccountabilityPlan].sort((first, second) => second.on.localeCompare(first.on));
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
