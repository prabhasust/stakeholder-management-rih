// Helpers for the F-013 framework specs (T024, T025, T028, T030): signing in as a seeded alias user of the framework
// answer key, opening a proving page, reading what a list shows and switching the records mock's fault mode through
// mock control. Test material only.
import { expect, type APIRequestContext, type Locator, type Page, type Request } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolveSeededUserId, seededUsers, type SeededUser } from "../../data/synthetic/seeded-users";
import { signInToShell } from "./support";

const IDENTITY_SEED = "data/synthetic/seeds/sys-001.json";

export type RecordsFault = "none" | "down" | "slow" | "throttled" | "bad_data" | "duplicate";

interface SeedUser { itemKind: string; mockSeedForm: { id?: string; userPrincipalName?: string; displayName?: string } }

/** The account name and display name of a seeded user given by alias (SEED-USER-001) or hub user id. */
export function seededAccount(aliasOrId: string): { userPrincipalName: string; displayName: string } {
  const hubUserId = resolveSeededUserId(aliasOrId) ?? aliasOrId;
  const seed = JSON.parse(readFileSync(IDENTITY_SEED, "utf8")) as { records: SeedUser[] };
  const account = seed.records.find((record) => record.itemKind === "user" && record.mockSeedForm.id === hubUserId)?.mockSeedForm;
  if (!account?.userPrincipalName || !account.displayName) throw new Error(`The identity seed has no account for ${aliasOrId}.`);
  return { userPrincipalName: account.userPrincipalName, displayName: account.displayName };
}

/** Signs a seeded alias user in on the started web app. */
export async function signInAsSeeded(page: Page, aliasOrId: string): Promise<void> {
  await signInToShell(page, seededAccount(aliasOrId));
}

/** The web mode of the profile this run's web app was built with: the fixture profile unless SRIH_PROFILE names one. */
export function webMode(): unknown {
  const profilePath = process.env.SRIH_PROFILE ?? "tests/fixtures/environment-profiles/simulated.json";
  return (JSON.parse(readFileSync(profilePath, "utf8")) as { mode?: unknown }).mode;
}

/** Moves to an address inside the app without reloading it, so the session's kept list views stay. */
export async function moveTo(page: Page, path: string): Promise<void> {
  await page.evaluate((target) => {
    window.history.pushState({}, "", target);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, path);
}

/** Waits until the list shows records, the empty state or the error state (not loading). */
export async function waitForList(page: Page): Promise<void> {
  const list = page.getByTestId("record-list");
  await expect(list.locator("[data-record-id]").first().or(list.getByTestId("empty-state")).or(list.getByRole("alert"))).toBeVisible();
  await expect(list.locator("[aria-busy='true']")).toHaveCount(0);
}

/** Opens a proving list in the signed-in app and waits for it. */
export async function openProvingList(page: Page, table: string): Promise<void> {
  await moveTo(page, `/framework/records/${table}`);
  await waitForList(page);
}

/** The record ids the list shows, in order. */
export function shownIds(page: Page): Promise<string[]> {
  return page.getByTestId("record-list").locator("[data-record-id]").evaluateAll((rows) => rows.map((row) => row.getAttribute("data-record-id") ?? ""));
}

/** Presses Next or Previous and waits for the new page. */
export async function turnPage(page: Page, control: "Next" | "Previous"): Promise<void> {
  const before = await page.getByTestId("list-showing").textContent();
  await page.getByTestId("list-pager").getByRole("button", { name: control, exact: true }).click();
  await expect(page.getByTestId("list-showing")).not.toHaveText(before ?? "");
  await waitForList(page);
}

/** Every page of the list from page 1 on, following Next to the end. */
export async function everyPage(page: Page): Promise<string[][]> {
  const pages = [await shownIds(page)];
  while (await page.getByTestId("list-pager").getByRole("button", { name: "Next", exact: true }).count() > 0) {
    await turnPage(page, "Next");
    pages.push(await shownIds(page));
  }
  return pages;
}

/** Records each read-door request the page sends, so a test can read what it asked for. */
export function captureRecordRequests(page: Page): Request[] {
  const captured: Request[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/api/v1/records/")) captured.push(request);
  });
  return captured;
}

const RECORDS_SEED = "data/synthetic/seeds/sys-006.json";
const ACCESS_KEY = "data/synthetic/answer-key/access-answer-key.json";
/** The roles that may read business records (F-006 role rights): a reader must hold one. */
const BUSINESS_VIEW_ROLES = ["engager", "relationship_owner", "executive", "approver", "data_steward", "se_lead"];

export type SeedRow = Record<string, unknown>;

/** Every seeded row of one store table (entity set), as the records seed holds it. */
export function seedRows(entitySet: string): SeedRow[] {
  const seed = JSON.parse(readFileSync(RECORDS_SEED, "utf8")) as { records: Array<{ mockSeedForm: SeedRow }> };
  return seed.records.map((record) => record.mockSeedForm).filter((row) => row["@srih.entitySet"] === entitySet);
}

/** A seeded user with business view who may see the record, from F-006's access answer key; undefined if none. */
export function readerOf(recordId: string, wanted: (user: SeededUser) => boolean = () => true): string | undefined {
  const key = JSON.parse(readFileSync(ACCESS_KEY, "utf8")) as {
    accessExpectations: { recordVisibility: Array<{ hubUserId: string; recordId: string; visible: boolean }> };
  };
  const users = new Map(seededUsers().map((user) => [user.hubUserId, user]));
  return key.accessExpectations.recordVisibility.find((row) => {
    const user = users.get(row.hubUserId);
    return row.recordId === recordId && row.visible && user !== undefined
      && user.roles.some((role) => BUSINESS_VIEW_ROLES.includes(role)) && wanted(user);
  })?.hubUserId;
}

/** Sets the records mock's fault mode through mock control, with the records run's own credential. */
export async function setRecordsFault(request: APIRequestContext, mode: RecordsFault): Promise<void> {
  const reply = await request.put(`${process.env.SRIH_E2E_CONTROL_URL}/v1/mock-runs/${process.env.SRIH_E2E_RECORDS_RUN_ID}/fault`, {
    headers: { authorization: `Bearer ${process.env.SRIH_E2E_RECORDS_CREDENTIAL}` },
    data: { mode },
  });
  expect(reply.status()).toBe(204);
}

/**
 * Puts the records run back to its seed (no change kept, no fault, empty request log), through mock control.
 * Why: one started system serves every spec, so a spec that archives or confirms a record leaves it changed for the
 * next spec (T042: register-confirm met the person register-archive had archived).
 */
export async function resetRecords(request: APIRequestContext): Promise<void> {
  const reply = await request.post(`${process.env.SRIH_E2E_CONTROL_URL}/v1/mock-runs/${process.env.SRIH_E2E_RECORDS_RUN_ID}/reset`, {
    headers: { authorization: `Bearer ${process.env.SRIH_E2E_RECORDS_CREDENTIAL}` },
    data: {},
  });
  expect(reply.status()).toBe(204);
}

/**
 * Waits for a Home block to draw its first entry, then opens its arrow when it has one, so every entry is drawn (owner,
 * 16 Dec 2026: a Home block shows two entries until the user opens it). Each entry is a `.home-entry` table body.
 */
export async function showAllHomeEntries(block: Locator): Promise<Locator> {
  const entries = block.locator(".home-entry");
  await entries.first().waitFor({ timeout: 20_000 });
  const arrow = block.getByRole("button", { name: /^Show all \d+ in / });
  if (await arrow.count() > 0) await arrow.click();
  return entries;
}
