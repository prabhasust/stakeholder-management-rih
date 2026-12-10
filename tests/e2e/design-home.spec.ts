// F-051 T015 (TS-08, TS-09; FR-039 to FR-042, FR-064): Home in a browser, against the seeded system. The greeting
// follows the clock in Canberra, the tiles follow the role and the built pages, the cards of unbuilt features say what
// will appear, and the two type charts show what the answer key says, from one count read. Synthetic data only.
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { familiesUser, loadFamiliesPlan, type FamiliesProfileKey } from "../../data/synthetic/families-items";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { resetRecords, signInAsSeeded } from "./framework-support";
import { acceptPrivacyNoticeIfShown } from "./support";

const COUNT_PATH = "/api/v1/register/summary/by-organisation-type";
const plan = loadFamiliesPlan();
const users = (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers;

interface KeyBlock { total: number; groups: Array<{ typeName: string; count: number }> }
interface KeyEntry {
  caseId: string;
  profile: FamiliesProfileKey;
  expected: { shown: string[]; absent: string[]; hero: boolean; clock: string; greeting: string; stakeholders: KeyBlock; organisations: KeyBlock };
}
const { entries: answerKey, referenceDate } = JSON.parse(readFileSync("data/synthetic/generated/families-answer-key.json", "utf8")) as { entries: KeyEntry[]; referenceDate: string };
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

for (const entry of answerKey.filter((candidate) => candidate.caseId.startsWith("FAM-HOME-CLOCK"))) {
  test(`${entry.caseId}: the title greets the user by name for the time in Canberra`, async ({ page }) => {
    // The token's own times are checked by the backend's clock, so only the time the page reads is moved.
    await page.clock.setFixedTime(new Date(`${referenceDate}T${entry.expected.clock}:00+11:00`));
    await signIn(page, entry.profile);
    await expect(page.getByTestId("page-title")).toHaveText(entry.expected.greeting);
  });
}

for (const entry of answerKey.filter((candidate) => candidate.caseId === "FAM-HOME-TILES-MERGED")) {
  test(`${entry.profile} sees the tiles of built pages only`, async ({ page }) => {
    await signIn(page, entry.profile);
    for (const tile of entry.expected.shown) await expect(page.getByTestId(`home-tile-${tile}`)).toBeVisible();
    // F-021 builds the commitments page (CR-F021-04), so this key, made when it was not built, no longer says whether that tile
    // shows; tests/system/commitment-home.test.ts (the F-021 key's `tileShown`) and tests/e2e/commitment-home.spec.ts do.
    for (const tile of entry.expected.absent.filter((name) => name !== "check-commitments")) await expect(page.getByTestId(`home-tile-${tile}`)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Log an interaction" })).toHaveCount(entry.expected.hero ? 1 : 0);
  });
}

test("cards of features that are not built say what will appear, with no number", async ({ page }) => {
  await signIn(page, "se-lead");
  // "To confirm" is F-018's and shows the capture count (capture-inbox.spec.ts).
  // "Recent interactions" and "Upcoming engagement" list the interactions the user may open (their own test below).
  // "Needs your attention" is F-025's and lists the user's stakeholders (tests/e2e/relationship-needs-attention.spec.ts).
  for (const title of ["Due soon", "Recent changes", "Weekly digest"]) {
    await expect(card(page, title)).toContainText(/will appear here|will be counted here/);
    await expect(card(page, title).getByRole("link")).toHaveCount(0);
  }
  await expect(page.getByTestId("home-help")).toContainText("New here?");
  await expect(page.getByText("There is nothing on your Home page yet")).toHaveCount(0);
});

test("Recent interactions and Upcoming engagement list the interactions the user may open, none in both", async ({ page }) => {
  await signIn(page, "se-lead");
  const hrefsOf = async (title: string) => {
    const links = card(page, title).getByRole("link");
    await expect(links.first()).toBeVisible({ timeout: 15_000 });
    expect(await links.count()).toBeLessThanOrEqual(5);
    return links.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href") ?? ""));
  };
  const recent = await hrefsOf("Recent interactions");
  const upcoming = await hrefsOf("Upcoming engagement");
  for (const href of [...recent, ...upcoming]) expect(href).toMatch(/^\/interactions\/[0-9a-f-]{36}$/);
  expect(recent.filter((href) => upcoming.includes(href))).toEqual([]);
  await expect(card(page, "Recent interactions")).not.toContainText("will appear here");
  await expect(card(page, "Upcoming engagement")).not.toContainText("will appear here");
});

test("the two charts show the counts of the answer key, from one count read", async ({ page, request }) => {
  // The key counts the seeded records, and specs earlier in the run share this started system.
  await resetRecords(request);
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

// pr feedback 3: beside the open Ask pane the right column was so narrow that "Upcoming engagement" read word by word.
for (const [width, columns] of [[1280, 1], [1440, 1], [1680, 2]] as const) {
  test(`with the Ask pane open at ${width} pixels, Home has ${columns} column(s)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await signIn(page, "engager-network");
    await page.getByTestId("header-ask").click();
    await expect(page.getByTestId("ask-pane")).toBeVisible();
    const left = (await card(page, "Needs your attention").boundingBox())!;
    const right = (await card(page, "Upcoming engagement").boundingBox())!;
    expect(right.x > left.x + left.width ? 2 : 1).toBe(columns);
  });
}
