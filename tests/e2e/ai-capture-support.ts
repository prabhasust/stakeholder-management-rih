// F-020 browser specs (T038 onward): what they share. The user, the item and the expected values come from the AI capture
// answer key and the assistant seed through the pack readers, never typed here (SYN-KEY-06). Browser-side test code only.
import { expect, type APIRequestContext, type Page } from "@playwright/test";
import { aiTestUsers, loadAiCaptureInput } from "../../data/synthetic/ai-capture-cases";
import { aiKey, captureRowsById, proposalsOfSeed, type AiPerUser } from "../support/ai-capture-pack";
import { signInAsCaptureUser } from "./capture-support";
import { moveTo } from "./framework-support";

/** The showcase email (beat B3) and the user DEC-F020-13 calls U1: the engager the key gives the full proposal. */
export const SHOWCASE_CASE = "CAP-C37";
export const showcaseUser = (): string => aiTestUsers(loadAiCaptureInput()).U1;

/** The item of a case that a user owns. The key lists item ids; the records seed says who owns each. */
export function itemOwnedBy(caseId: string, hubUserId: string): string {
  const rows = captureRowsById();
  const found = aiKey().cases.find((entry) => entry.caseId === caseId)?.itemIds.find((itemId) => String(rows.get(itemId)?._srih_user_value) === hubUserId);
  if (found === undefined) throw new Error(`${hubUserId} owns no item of ${caseId}.`);
  return found;
}

/** What the key says one user is shown for a case. */
export function expectedFor(caseId: string, hubUserId: string): AiPerUser {
  const found = aiKey().cases.find((entry) => entry.caseId === caseId)?.perUser.find((entry) => entry.hubUserId === hubUserId);
  if (found === undefined) throw new Error(`The key holds no expectation of ${caseId} for ${hubUserId}.`);
  return found;
}

/** The summary the assistant seed scripts for a case: the text and the parts of the original it used. */
export function scriptedSummary(caseId: string): { text: string; spans: Array<{ start: number; end: number }> } {
  const entry = proposalsOfSeed().find((candidate) => candidate.caseId === caseId);
  return (entry?.reply as { summary: { text: string; spans: Array<{ start: number; end: number }> } }).summary;
}

/** Every capture field in Suggest, as the hub administrator would set it in a simulation (sentiment needs a sign-off). */
export async function everyFieldSuggest(request: APIRequestContext): Promise<void> {
  const base = `${process.env.SRIH_E2E_BFF_URL}/api/v1/ai/field-modes/capture-item/sentiment`;
  const headers = { authorization: `Bearer ${process.env.SRIH_E2E_ADMIN_TOKEN}` };
  const read = await request.get(base, { headers });
  if (read.ok() && ((await read.json()) as { mode: string }).mode === "suggest") return;
  const signOff = { signer: "Synthetic Reviewer", date: "2026-12-01", reference: "SYNTHETIC-SIGN-OFF-0001" };
  const changed = await request.put(base, { headers, data: { mode: "suggest", privacySignOff: signOff } });
  expect(changed.status()).toBe(200);
}

/** Signs the user in and opens the review of one of their items. */
export async function openReviewAs(page: Page, hubUserId: string, itemId: string): Promise<void> {
  await signInAsCaptureUser(page, hubUserId);
  await moveTo(page, `/capture-inbox/${itemId}`);
  await expect(page.getByTestId("capture-review")).toBeVisible();
}
