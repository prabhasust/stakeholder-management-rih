// Every F-023 screen and dialog, listed once for the accessibility checks and the review pictures (T072, T082).
import type { Page } from "@playwright/test";
import { packRisk } from "./risk-support";

export interface RiskScreen {
  /** Also the picture's file name. */
  id: string;
  /** The address, read when the test runs because it comes from the generated pack. */
  path: () => string;
  /** Shown once the screen has its content. */
  testId: string;
}

export const RISK_SCREENS: readonly RiskScreen[] = [
  { id: "home-open-risks", path: () => "/", testId: "home-open-risks" },
  { id: "register-table", path: () => "/risks", testId: "risk-table" },
  { id: "register-matrix", path: () => "/risks?view=matrix", testId: "risk-matrix-view" },
  { id: "escalated-risks", path: () => "/risks?escalated=true&status=all", testId: "escalated-risks" },
  { id: "risk-page", path: () => `/risks/${packRisk("RSK-TWICE").id}`, testId: "risk-history-card" },
  { id: "new-risk", path: () => "/risks/new", testId: "risk-form" },
  { id: "edit-risk", path: () => `/risks/${packRisk("RSK-READY").id}/edit`, testId: "risk-form" },
];

export interface RiskDialogEntry {
  id: string;
  /** The pack case whose page the dialog is opened on. */
  caseId: string;
  open: (page: Page) => Promise<void>;
  testId: string;
}

async function fromMenu(page: Page, item: string): Promise<void> {
  await page.getByRole("button", { name: "More actions", exact: true }).click();
  await page.getByRole("menuitem", { name: item }).click();
}

const click = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true }).first().click();

export const RISK_DIALOGS: readonly RiskDialogEntry[] = [
  { id: "escalate-dialog", caseId: "RSK-READY", open: (page) => click(page, "Escalate"), testId: "risk-escalate-dialog" },
  { id: "clear-escalation-dialog", caseId: "RSK-ESC-ELT", open: (page) => click(page, "Clear escalation"), testId: "risk-clear-dialog" },
  { id: "change-owner-dialog", caseId: "RSK-READY", open: (page) => fromMenu(page, "Change owner"), testId: "owner-picker" },
  { id: "close-dialog", caseId: "RSK-READY", open: (page) => fromMenu(page, "Close risk"), testId: "risk-close-dialog" },
  { id: "archive-dialog", caseId: "RSK-READY", open: (page) => fromMenu(page, "Archive"), testId: "risk-archive-dialog" },
  { id: "add-person-dialog", caseId: "RSK-READY", open: (page) => click(page, "Add person"), testId: "risk-add-person-dialog" },
  { id: "link-issue-dialog", caseId: "RSK-READY", open: (page) => click(page, "Link issue"), testId: "risk-link-issue-dialog" },
  { id: "link-interaction-dialog", caseId: "RSK-READY", open: (page) => click(page, "Link interaction"), testId: "risk-link-interaction-dialog" },
  { id: "remove-person-dialog", caseId: "RSK-READY", open: (page) => click(page, /^Remove /), testId: "risk-remove-person-dialog" },
  { id: "unlink-dialog", caseId: "RSK-READY", open: (page) => click(page, /^Unlink /), testId: "risk-unlink-dialog" },
];
