// F-031 T081 (TS-34; FR-017, FR-021, NFR-UX-09; UI-08): the weekly digest page at /digest, in the started system at 1440 x 900. A user sees
// the three headings, and an S&E lead sees "New interactions by role" as well. The empty-section sentences are the spec's, word for word, and
// "Nothing new this week" stands alone when every section is empty. An item names its record (a link for a person, an organisation or an
// interaction) with its sensitivity in words, and never says "updated". A user without a business role is refused in plain words.
// The digest itself is time-dependent (it is built from the seven days before the digest time), so what the page does with a given
// digest is checked on a digest the test supplies; what the door builds is checked in tests/system/digest-*.test.ts.
import { expect, test, type Page } from "@playwright/test";
import { singleRoleUser } from "../helpers/shell-users";
import { openSignedIn, signInToShell } from "./support";

test.use({ viewport: { width: 1440, height: 900 } });

const PERSON = "5eed0002-0000-4000-8000-000000009101";
const ORGANISATION = "5eed0001-0000-4000-8000-000000009102";
const INTERACTION = "5eed0003-0000-4000-8000-000000009103";
const POSITION = "5eed0007-0000-4000-8000-000000009104";
const ref = (recordType: string, id: string, name: string, sensitivity = "general") => ({ recordType, id, name, sensitivity });

const EMPTY = { digestTime: "2026-12-14T20:00:00.000Z", digestDate: "2026-12-15", windowStart: "2026-12-07T20:00:00.000Z", empty: true, whatChanged: [], whatIsOverdue: [], whatIsNext: [] };

/** Answers the digest door with a body the test chose, so the page is judged on what it does with it. */
async function supplyDigest(page: Page, body: unknown): Promise<void> {
  await page.route("**/api/v1/digest", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) }));
}

async function openDigest(page: Page, who: ReturnType<typeof singleRoleUser>): Promise<void> {
  await signInToShell(page, who);
  await openSignedIn(page, "/digest");
}

test("us6_s1 the page has its title, the week it covers and the three headings", async ({ page }) => {
  await supplyDigest(page, { ...EMPTY, empty: false, whatIsOverdue: [{ record: ref("organisation", ORGANISATION, "Synthetic Agency"), nextReviewDate: "2026-12-01", reviewState: "overdue" }] });
  await openDigest(page, singleRoleUser("engager", 0));
  await expect(page.getByRole("heading", { name: "Your weekly digest" })).toBeVisible();
  await expect(page.getByText("For the week to 15 Dec 2026")).toBeVisible();
  for (const name of ["What changed", "What is overdue", "What is next"]) await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.getByRole("heading", { name: "New interactions by role" }), "only a lead has the fourth section").toHaveCount(0);
});

test("us6_s2 each empty section says so in the spec's words, when another section has something", async ({ page }) => {
  await supplyDigest(page, {
    ...EMPTY, empty: false, newInteractionsByRole: [],
    whatIsOverdue: [{ record: ref("person", PERSON, "Synthetic Person"), nextReviewDate: "2026-12-01", reviewState: "overdue" }],
  });
  await openDigest(page, singleRoleUser("se_lead", 0));
  await expect(page.getByText("Nothing changed on your stakeholders.")).toBeVisible();
  await expect(page.getByText("Nothing is overdue.")).toHaveCount(0);
  await expect(page.getByText("Nothing is due in the next 7 days.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "New interactions by role" })).toBeVisible();
  await expect(page.getByText("No new interactions.")).toBeVisible();
  await expect(page.getByText("Nothing new this week")).toHaveCount(0);
});

test("us6_s3 when every section is empty the page says only Nothing new this week", async ({ page }) => {
  await supplyDigest(page, EMPTY);
  await openDigest(page, singleRoleUser("engager", 0));
  await expect(page.getByText("Nothing new this week")).toBeVisible();
  for (const sentence of ["Nothing changed on your stakeholders.", "Nothing is overdue.", "Nothing is due in the next 7 days."]) await expect(page.getByText(sentence)).toHaveCount(0);
});

test("us6_s4 an item names its record, links to it, shows its sensitivity in words and never says updated", async ({ page }) => {
  await supplyDigest(page, {
    ...EMPTY, empty: false,
    whatChanged: [
      { kind: "recertified", date: "2026-12-10T01:00:00.000Z", record: ref("organisation", ORGANISATION, "Synthetic Agency") },
      { kind: "confirmed", date: "2026-12-11T01:00:00.000Z", record: ref("interaction", INTERACTION, "Synthetic meeting", "sensitive") },
      { kind: "changed", date: "2026-12-12T01:00:00.000Z", record: ref("person", PERSON, "Synthetic Person", "restricted") },
    ],
    whatIsOverdue: [{ record: ref("position", POSITION, "Synthetic position"), nextReviewDate: "2026-12-01", reviewState: "overdue" }],
    whatIsNext: [{ record: ref("person", PERSON, "Synthetic Person"), nextReviewDate: "2026-12-17", reviewState: "not-due" }],
  });
  await openDigest(page, singleRoleUser("engager", 0));
  await expect(page.getByText("Synthetic Agency — recertified on 10 Dec 2026")).toBeVisible();
  await expect(page.getByText("Synthetic meeting — confirmed on 11 Dec 2026")).toBeVisible();
  await expect(page.getByText("Synthetic Person — changed on 12 Dec 2026")).toBeVisible();
  await expect(page.getByText("Synthetic position — review overdue since 1 Dec 2026")).toBeVisible();
  await expect(page.getByText("Synthetic Person — review due 17 Dec 2026")).toBeVisible();
  await expect(page.getByRole("link", { name: "Synthetic Agency" })).toHaveAttribute("href", `/stakeholders/organisations/${ORGANISATION}`);
  await expect(page.getByRole("link", { name: "Synthetic meeting" })).toHaveAttribute("href", `/interactions/${INTERACTION}`);
  await expect(page.getByRole("link", { name: "Synthetic Person" }).first()).toHaveAttribute("href", `/stakeholders/people/${PERSON}`);
  await expect(page.getByText("Sensitive", { exact: true })).toBeVisible();
  await expect(page.getByText("Ministerial – restricted")).toBeVisible();
  await expect(page.getByText(/updated/i)).toHaveCount(0);
});

test("us7_s1 a lead's new interactions are grouped under a sub-heading for each role, a retired role by its name with a note", async ({ page }) => {
  const item = { kind: "confirmed", date: "2026-12-11T01:00:00.000Z", record: ref("interaction", INTERACTION, "Synthetic meeting") };
  await supplyDigest(page, {
    ...EMPTY, empty: false,
    newInteractionsByRole: [
      { role: { id: "5eed000b-0000-4000-8000-000000009201", name: "Synthetic current role", retired: false, side: "stakeholder" }, interactions: [item] },
      { role: { id: "5eed000b-0000-4000-8000-000000009202", name: "Synthetic old role", retired: true, side: "stakeholder" }, interactions: [item] },
    ],
  });
  await openDigest(page, singleRoleUser("se_lead", 0));
  await expect(page.getByRole("heading", { name: "Synthetic current role" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Synthetic old role (no longer used)" })).toBeVisible();
});

test("us6_s11 a user without a business role is refused in plain words, with nothing of the digest", async ({ page }) => {
  await openDigest(page, singleRoleUser("hub_administrator", 0));
  await expect(page.getByText("You don't have access to this.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "What changed" })).toHaveCount(0);
});

test("us6_s5 the real digest of an engager is built when the page opens and shows the three headings", async ({ page }) => {
  await openDigest(page, singleRoleUser("engager", 0));
  for (const name of ["What changed", "What is overdue", "What is next"]) await expect(page.getByRole("heading", { name }).or(page.getByText("Nothing new this week"))).toBeVisible();
});
