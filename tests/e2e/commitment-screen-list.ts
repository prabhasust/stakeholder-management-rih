// F-021: the commitment screens and dialogs (contracts/commitment-screens-ui.md S-1 to S-9), written once for the accessibility,
// display and picture specs. Each screen has the address it opens at and the part of it that shows when it is ready; each dialog
// is opened from the commitment page (COM-DUE-P8, an open commitment the lead may change).
import type { Locator, Page } from "@playwright/test";
import { laidCommitment } from "./commitment-support";

export interface CommitmentScreen {
  id: string;
  /** The address; the page and edit screens take the pack's commitment. */
  path: () => string;
  /** The part that shows once the screen has what it reads. */
  ready: (page: Page) => Locator;
}

const pageId = () => laidCommitment("COM-DUE-P8").id;

export const COMMITMENT_SCREENS: readonly CommitmentScreen[] = [
  { id: "S-1 list", path: () => "/my-commitments", ready: (page) => page.getByTestId("commitment-table").first() },
  // The board is the list's other view, chosen in the address; `/my-commitments/board` is the contract's name for it.
  { id: "S-2 board", path: () => "/my-commitments?view=board", ready: (page) => page.getByTestId("board-card").first() },
  { id: "S-3 page", path: () => `/my-commitments/${pageId()}`, ready: (page) => page.getByTestId("commitment-page") },
  { id: "S-4 new form", path: () => "/my-commitments/new", ready: (page) => page.getByTestId("commitment-form") },
  { id: "S-4 edit form", path: () => `/my-commitments/${pageId()}/edit`, ready: (page) => page.getByTestId("commitment-form") },
  { id: "S-8 removed list", path: () => "/my-commitments/removed", ready: (page) => page.getByTestId("removed-commitments-page") },
  { id: "S-9 home", path: () => "/", ready: (page) => page.getByRole("region", { name: "Due soon" }) },
];

export interface CommitmentDialog {
  id: string;
  testId: string;
  open: (page: Page) => Promise<void>;
}

const more = async (page: Page, name: string) => {
  await page.getByRole("button", { name: "More actions" }).click();
  await page.getByRole("menuitem", { name }).click();
};

export const COMMITMENT_DIALOGS: readonly CommitmentDialog[] = [
  { id: "S-5 close dialog", testId: "commitment-close-dialog", open: (page) => page.getByRole("button", { name: "Mark as done" }).click() },
  { id: "S-6 cancel dialog", testId: "commitment-cancel-dialog", open: (page) => more(page, "Cancel commitment") },
  { id: "S-7 owner dialog", testId: "owner-picker", open: (page) => page.getByRole("button", { name: "Change owner" }).click() },
  { id: "S-7 consulted and informed dialog", testId: "commitment-names-dialog", open: (page) => page.getByRole("button", { name: "Consulted and informed" }).click() },
  { id: "link a person dialog", testId: "commitment-add-person-dialog", open: (page) => page.getByRole("button", { name: "Link a person" }).click() },
];
