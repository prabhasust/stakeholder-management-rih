// F-045 T100, T102, T104 (P21; NFR-UX-04, NFR-UX-09, NFR-UX-10): the screens and states of W1 to W5 that a started system can bring up, in one list that the
// accessibility, speed and picture specs all read. Each entry says who signs in and how the app is brought to it. The states the system cannot bring up
// (loading, error, read-failed banner, store unavailable and the like) are named in `NOT_REACHABLE`, and the picture spec records each as not taken.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { hubIdOfPackItem } from "../helpers/policy-watch-pack-ids";
import { moveTo, signInAsSeeded } from "./framework-support";

/** The user who may decide on suggestions and record receipts (Q4: an S&E Lead or Data Steward), from the answer key. */
export function q4User(): string {
  const key = JSON.parse(readFileSync("data/synthetic/answer-key/policy-watch-answer-key.json", "utf8")) as { entries: Array<{ users: Array<{ hubUserId: string; mayAct?: boolean; seesItem?: boolean }> }> };
  return key.entries[0].users.find((user) => user.mayAct)!.hubUserId;
}

/** A user who may open the items but not act on them (an Executive in the key). */
export function readOnlyUser(): string {
  const key = JSON.parse(readFileSync("data/synthetic/answer-key/policy-watch-answer-key.json", "utf8")) as { entries: Array<{ users: Array<{ hubUserId: string; mayAct?: boolean; seesItem?: boolean }> }> };
  return key.entries[0].users.find((user) => user.seesItem && !user.mayAct)!.hubUserId;
}

export interface WatchScreen {
  /** File-name safe and unique: it names the picture. */
  id: string;
  /** The screen of the plan's P21 list this state belongs to. */
  screen: "W1" | "W2" | "W3" | "W4" | "W5";
  user: () => string;
  /** Brings the signed-in app to the state. */
  open: (page: Page) => Promise<void>;
  /** The test id that shows when the state has finished loading. */
  ready: string;
}

async function openFirstConsultation(page: Page): Promise<void> {
  await moveTo(page, "/policy-watch");
  await expect(page.getByTestId("policy-watch-list")).toBeVisible({ timeout: 30_000 });
  // The row whose Kind cell says exactly "Consultation" (a policy item's title may say it too); the title in the row is the link.
  await page.getByTestId("watch-row").filter({ has: page.getByRole("cell", { name: "Consultation", exact: true }) }).first().getByRole("link").first().click();
  await expect(page.getByTestId("policy-watch-item")).toBeVisible({ timeout: 30_000 });
}

export const WATCH_SCREENS: WatchScreen[] = [
  { id: "w1-list", screen: "W1", user: q4User, ready: "policy-watch-list",
    open: async (page) => { await moveTo(page, "/policy-watch"); } },
  { id: "w2-consultation-q4", screen: "W2", user: q4User, ready: "policy-watch-item", open: openFirstConsultation },
  { id: "w2-consultation-read-only", screen: "W2", user: readOnlyUser, ready: "policy-watch-item", open: openFirstConsultation },
  { id: "w3-accept-person", screen: "W3", user: q4User, ready: "watch-accept-person",
    open: async (page) => { await openFirstConsultation(page); await page.getByRole("button", { name: /^Accept / }).first().click(); } },
  { id: "w4-link-by-hand", screen: "W4", user: q4User, ready: "watch-link-dialog",
    open: async (page) => { await openFirstConsultation(page); await page.getByRole("button", { name: "Link by hand" }).click(); } },
  { id: "w4-receipt", screen: "W4", user: q4User, ready: "watch-receipt-dialog",
    open: async (page) => { await openFirstConsultation(page); await page.getByRole("button", { name: "Record a submission receipt" }).click(); } },
  { id: "w5-issue-page", screen: "W5", user: q4User, ready: "linked-watch-items",
    open: async (page) => { await moveTo(page, `/issues/${hubIdOfPackItem("PACK-ISS-80001")}`); } },
  { id: "w5-person-page", screen: "W5", user: q4User, ready: "linked-watch-items",
    open: async (page) => { await moveTo(page, `/stakeholders/people/${hubIdOfPackItem("PACK-PER-3001")}`); } },
];

/** States of the plan's P21 list that no started system can bring up on demand. The picture spec writes each of these into evidence/pictures.md as not taken. */
export const NOT_REACHABLE = [
  "W1 loading", "W1 empty", "W1 no match", "W1 error with Try again", "W1 latest read failed banner", "W1 row with failed receipt check",
  "W2 no suggestions", "W2 more not shown", "W2 submission check failed", "W2 shown-not-stored",
  "W3 no role chosen", "W3 already decided", "W3 no longer suggested", "W3 saving", "W3 store unavailable",
  "W4 not found", "W4 role missing", "W4 receipt wrong form", "W4 receipt unknown", "W4 receipt another consultation", "W4 receipt portal down",
  "W5 loading", "W5 error",
] as const;

/**
 * A freshly started system holds no watch items: the job stores them only when it reads, and its schedule is a day apart. So the setup
 * starts one read the way an administrator does (the BFF's job control, `POST /api/job-control/v1/jobs/policy-watch-read/runs`) and waits
 * for it to finish. It never writes a store (implementation-notes.md, "Fresh start"). A repeat read stores each item once (NFR-INT-03).
 */
export async function startWatchRead(page: Page): Promise<void> {
  const base = `${process.env.SRIH_E2E_BFF_URL}/api/job-control/v1`;
  const headers = { authorization: `Bearer ${process.env.SRIH_E2E_ADMIN_TOKEN}` };
  const started = await page.request.post(`${base}/jobs/policy-watch-read/runs`, { headers: { ...headers, "idempotency-key": randomUUID() } });
  expect(started.status(), await started.text()).toBe(202);
  const { runId } = (await started.json()) as { runId: string };
  const runNow = async () => (await (await page.request.get(`${base}/runs/${runId}`, { headers })).json()) as { outcome: string; itemsDone: number };
  await expect.poll(async () => (await runNow()).outcome, { timeout: 30_000 }).not.toBe("running");
  const finished = await runNow();
  // "partial" is the normal result of a started system: the portal mock is listed as an approved source but is read for receipts only, so the job
  // refuses it by design (not_allowed, held aside) while the feeds source is stored. What matters is that the feeds item was done.
  expect(["succeeded", "partial"], JSON.stringify(finished)).toContain(finished.outcome);
  expect(finished.itemsDone, JSON.stringify(finished)).toBeGreaterThanOrEqual(1);
}

export async function signInAndOpen(page: Page, screen: WatchScreen): Promise<void> {
  await startWatchRead(page);
  await signInAsSeeded(page, screen.user());
  await screen.open(page);
  await expect(page.getByTestId(screen.ready), screen.id).toBeVisible({ timeout: 30_000 });
}
