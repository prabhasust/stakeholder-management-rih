// F-035 T053 (masked part; FR-008, FR-022, FR-024, SC-006, Story 6 sc. 1, 2): a record's activity address for a record the user may
// not open shows the same page as one for a record that does not exist, and the two answers from the backend are the same.
// The pair is found from F-006's access key (a seeded organisation a business-view user may not see), never typed here.
import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { untilReadable } from "./activity-support";
import { moveTo, seedRows, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1280, height: 900 } });

const BUSINESS_VIEW_ROLES = ["engager", "relationship_owner", "executive", "approver", "data_steward", "se_lead"];
const NO_SUCH_RECORD = "00000000-0000-4000-8000-00000000dead";

/** A business-view user and an organisation that user may not open. */
function aUserAndAHiddenOrganisation(): { user: string; id: string } {
  const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as {
    accessExpectations: { recordVisibility: Array<{ hubUserId: string; recordId: string; visible: boolean }> };
  };
  const organisations = new Set(seedRows("accounts").map((row) => String(row.accountid)));
  const viewers = new Set(seededUsers().filter((user) => user.roles.some((role) => BUSINESS_VIEW_ROLES.includes(role))).map((user) => user.hubUserId));
  const hidden = key.accessExpectations.recordVisibility.find((row) => !row.visible && organisations.has(row.recordId) && viewers.has(row.hubUserId));
  if (hidden === undefined) throw new Error("The access key has no organisation hidden from a business-view user.");
  return { user: hidden.hubUserId, id: hidden.recordId };
}

async function whatTheAddressShows(page: import("@playwright/test").Page, id: string): Promise<{ body: string; statuses: number[] }> {
  const statuses: number[] = [];
  page.on("response", (response) => { if (response.url().includes("/api/v1/activity/records/")) statuses.push(response.status()); });
  await moveTo(page, `/feed/for/organisations/${id}`);
  await expect(page.getByTestId("record-activity-list")).toHaveCount(0);
  // The page is read once the read has settled into the not-found words (not while it still says "Loading").
  await untilReadable(page, page.getByRole("main").getByText("We can't find that record"));
  return { body: (await page.getByRole("main").innerText()).trim(), statuses };
}

test("fr_008 a hidden record's activity page is the same as a missing record's, and shows no list", async ({ page }) => {
  const { user, id } = aUserAndAHiddenOrganisation();
  await signInAsSeeded(page, user);
  const hidden = await whatTheAddressShows(page, id);
  const missing = await whatTheAddressShows(page, NO_SUCH_RECORD);
  expect(hidden.body).toBe(missing.body);
  expect(hidden.body.length).toBeGreaterThan(0);
  expect(hidden.statuses.length).toBeGreaterThan(0);
  // Earlier answers may be 503 while the connector recovers from the spec before; the settled answer is the one 404, never a 200.
  expect(hidden.statuses.at(-1)).toBe(404);
  expect(hidden.statuses).not.toContain(200);
  expect(missing.statuses.at(-1)).toBe(404);
});
