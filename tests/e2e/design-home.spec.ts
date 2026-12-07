// F-051 T015 (TS-08, TS-09; FR-039 to FR-042, FR-064): Home in a browser, against the seeded system. The greeting
// follows the clock in Canberra, the tiles follow the role and the built pages, the cards of unbuilt features say what
// will appear, and the two type charts show what the answer key says, from one count read. Synthetic data only.
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { familiesUser, loadFamiliesPlan, type FamiliesProfileKey } from "../../data/synthetic/families-items";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { signInAsSeeded } from "./framework-support";
import { acceptPrivacyNoticeIfShown } from "./support";

const COUNT_PATH = "/api/v1/register/summary/by-organisation-type";
const plan = loadFamiliesPlan();
const users = (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers;

interface KeyBlock { total: number; groups: Array<{ typeName: string; count: number }> }
interface KeyEntry { caseId: string; profile: FamiliesProfileKey; expected: { shown: string[]; absent: string[]; stakeholders: KeyBlock; organisations: KeyBlock } }
const answerKey = (JSON.parse(readFileSync("data/synthetic/generated/families-answer-key.json", "utf8")) as { entries: KeyEntry[] }).entries;
const expectedFor = (caseStart: string, profile: FamiliesProfileKey) =>
  answerKey.find((entry) => entry.caseId.startsWith(caseStart) && entry.profile === profile)!.expected;

async function signIn(page: Page, profile: FamiliesProfileKey): Promise<void> {
  await page.goto("/");
  await signInAsSeeded(page, familiesUser(plan, profile, users).hubUserId);
  await acceptPrivacyNoticeIfShown(page);
  await expect(page.getByRole("region", { name: "Open risks" })).toBeVisible();
}

const card = (page: Page, title: string) => page.getByRole("region", { name: title });

test.use({ viewport: { width: 1440, height: 900 } });

for (const [clock, words] of [["2026-12-07T09:00:00+11:00", "morning"], ["2026-12-07T14:00:00+11:00", "afternoon"], ["2026-12-07T19:00:00+11:00", "evening"]] as const) {
  test(`the title says good ${words} at that time in Canberra`, async ({ page }) => {
    // The token's own times are checked by the backend's clock, so only the time the page reads is moved.
    await page.clock.setFixedTime(new Date(clock));
    await signIn(page, "se-lead");
    await expect(page.getByTestId("page-title")).toHaveText(new RegExp(`^Good ${words}, `));
  });
}

for (const profile of ["se-lead", "engager-network"] as const) {
  test(`${profile} sees the tiles of built pages only, and no hero button`, async ({ page }) => {
    await signIn(page, profile);
    const { shown, absent } = expectedFor("FAM-HOME-TILES-MERGED", profile);
    for (const tile of shown) await expect(page.getByTestId(`home-tile-${tile}`)).toBeVisible();
    for (const tile of absent) await expect(page.getByTestId(`home-tile-${tile}`)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Log an interaction" })).toHaveCount(0);
  });
}

test("cards of features that are not built say what will appear, with no number", async ({ page }) => {
  await signIn(page, "se-lead");
  for (const title of ["Needs your attention", "Due soon", "Recent changes", "To confirm", "Upcoming engagement", "Weekly digest", "Open risks"]) {
    await expect(card(page, title)).toContainText(/will appear here|will be counted here/);
    await expect(card(page, title).getByRole("link")).toHaveCount(0);
  }
  await expect(page.getByTestId("home-help")).toContainText("New here?");
  await expect(page.getByText("There is nothing on your Home page yet")).toHaveCount(0);
});

test("the two charts show the counts of the answer key, from one count read", async ({ page }) => {
  const countReads: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === COUNT_PATH) countReads.push(request.method());
  });
  await signIn(page, "se-lead");
  const expected = expectedFor("FAM-ORGTYPE", "se-lead");
  for (const [title, block] of [["Stakeholders by organisation type", expected.stakeholders], ["Organisations by type", expected.organisations]] as const) {
    await expect(card(page, title)).toContainText(`Total ${block.total}`);
    for (const group of block.groups) await expect(card(page, title)).toContainText(new RegExp(`${group.typeName}\\s*${group.count} \\(`));
  }
  await expect(page.getByTestId("kpi-strip")).toContainText(String(expected.stakeholders.total));
  expect(countReads).toEqual(["GET"]);
});
