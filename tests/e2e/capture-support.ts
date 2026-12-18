// F-018 browser specs: what they share. Users and sources come from the capture answer key, never typed here.
import { expect, type Page, type Request } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { captureCase } from "../support/capture-answer-key";
import { signInAsSeeded } from "./framework-support";
import { webOrigin } from "./support";

/** Whether this run started the backend with calendar matching switched on (global-setup.ts). */
export const matchingSwitchedOn = process.env.SRIH_E2E_CALENDAR_MATCHING === "on";

/**
 * Keeps the session tick from offering meetings, for a test that needs to know exactly what the inbox holds. With the
 * matching switch on, the pack's opted-in users would otherwise get offers while the test runs.
 */
export async function offerNoMeetings(page: Page): Promise<void> {
  await page.route("**/api/v1/capture/calendar-matching/runs", (route) => route.abort());
}

/** The user of one case of the answer key, by position. */
export const userOf = (caseId: string, at = 0): string => captureCase(caseId).users[at].userId;

/**
 * Signs a seeded user in and returns the Authorization header the app itself sends, so a spec can prepare data as that
 * user. The session tick runs at sign-in, so the first capture request arrives at once.
 */
export async function signInAsCaptureUser(page: Page, userId: string): Promise<string> {
  const firstCaptureCall = page.waitForRequest((request: Request) => new URL(request.url()).pathname.startsWith("/api/v1/capture/"));
  await signInAsSeeded(page, userId);
  return (await firstCaptureCall).headers().authorization;
}

/** Saves one seeded email to the user's inbox, as the Outlook add-in will, and returns the item's id. */
export async function saveEmail(page: Page, authorization: string, caseId: string): Promise<string> {
  const reply = await page.request.post(`${webOrigin}/api/v1/capture/saves`, {
    headers: { authorization, "idempotency-key": randomUUID() },
    data: { sourceType: "email", reference: String(captureCase(caseId).sourceRefs?.[0]) },
    ignoreHTTPSErrors: true,
  });
  expect([200, 201]).toContain(reply.status());
  return ((await reply.json()) as { itemId: string }).itemId;
}
