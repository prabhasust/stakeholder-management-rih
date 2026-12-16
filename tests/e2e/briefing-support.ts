// F-030 T031: what the briefing browser specs share. Users and subjects come from the briefing answer key; the pack the page shows
// is read from the hub's own reply to the generate request, so a spec compares the page with the reply and the reply with the key.
import { expect, type Page, type Response } from "@playwright/test";
import { readFileSync } from "node:fs";
import type { BriefingAnswerKey, KeyEntry } from "../../data/synthetic/briefing-answer-key";
import { moveTo, signInAsSeeded } from "./framework-support";

export const briefingKey = JSON.parse(readFileSync("data/synthetic/answer-key/briefing-answer-key.json", "utf8")) as BriefingAnswerKey;

export interface ReplyCitation { number: number; table: string; recordId: string; title: string; link?: string; noPageYet: boolean }
export interface ReplyPack {
  subject: { kind: string; id: string; title: string };
  sections: Array<{ id: string; lines: Array<{ lineId: string; kind: string; text: string; citations: ReplyCitation[] }> }>;
  canExport: boolean; offersAiActions: boolean; seal: string;
}

/** The entries a person may open as the key says, with the default filter, for people and organisations. */
export const openableEntries = (): KeyEntry[] => briefingKey.entries.filter((entry) =>
  entry.access === "ok" && entry.filterCase === "default" && (entry.subjectKind === "person" || entry.subjectKind === "organisation"));

/** One entry for each user, so a spec that walks every user does not walk every subject too. */
export function onePerUser(): KeyEntry[] {
  const seen = new Set<string>();
  return openableEntries().filter((entry) => (seen.has(entry.userKey) ? false : (seen.add(entry.userKey), true)));
}

export const packAddress = (entry: Pick<KeyEntry, "subjectKind" | "subjectId">): string => `/briefings/for/${entry.subjectKind}/${encodeURIComponent(entry.subjectId)}`;

const isGenerate = (response: Response) => response.url().endsWith("/api/v1/briefings") && response.request().method() === "POST";

/** Signs the user in and opens the pack page for the subject, without generating. */
export async function openPackPage(page: Page, entry: KeyEntry): Promise<void> {
  await signInAsSeeded(page, entry.hubUserId);
  await moveTo(page, packAddress(entry));
  await expect(page.getByRole("button", { name: "Generate" })).toBeVisible();
}

/** Presses Generate and returns the hub's reply, once the page shows the document. */
export async function generate(page: Page): Promise<{ reply: ReplyPack; requestId: string | undefined }> {
  const waiting = page.waitForResponse(isGenerate);
  await page.getByRole("button", { name: "Generate" }).click();
  const response = await waiting;
  expect(response.status()).toBe(200);
  await expect(page.getByTestId("briefing-document")).toBeVisible();
  return { reply: (await response.json()) as ReplyPack, requestId: await response.request().headerValue("x-request-id") ?? undefined };
}

export async function openPack(page: Page, entry: KeyEntry) {
  await openPackPage(page, entry);
  return generate(page);
}

export const citationsOf = (reply: ReplyPack): ReplyCitation[] =>
  [...new Map(reply.sections.flatMap((section) => section.lines.flatMap((line) => line.citations)).map((citation) => [citation.number, citation])).values()];

/** Below 1200 pixels the section list and the side panel open from buttons; this opens the side panel when it is not already shown. */
export async function showEvidence(page: Page): Promise<void> {
  const button = page.getByRole("button", { name: "Evidence", exact: true });
  if (await button.isVisible()) await button.click();
}
