// F-026 T030 (TS-14 browser half; FR-015, FR-016, NFR-UX-09, NFR-UX-10): the page's states in the started system.
// - "Nothing exists" (a stakeholder with no items) and "nothing visible" (S3, whose only item the tester may not open)
//   show the same sentence with "Clear filters".
// - With the store down, the unavailable words and "Try again" show; with a reply cut short (complete false), the
//   cut-short words show. Only `complete` is changed in that reply: the backend cuts a read only past 1,000 rows a table.
// The stakeholder filter is built at T041, so the empty half goes green there.
import { expect, test, type Page } from "@playwright/test";
import { accountabilityKey, personWithNoItems } from "../support/accountability-doors";
import { moveTo, resetRecords, setRecordsFault, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1440, height: 900 } });
test.afterEach(async ({ request }) => { await setRecordsFault(request, "none"); await resetRecords(request); });

const NO_MATCH = "No issues, commitments or risks match these filters.";

async function openAsEngager(page: Page, path: string): Promise<void> {
  await signInAsSeeded(page, accountabilityKey().pack.testers.engagerGeneral);
  await moveTo(page, path);
}

test("fr_015 nothing visible (S3) looks like nothing at all", async ({ page }) => {
  const s3 = accountabilityKey().pack.stakeholders.S3.recordId;
  await openAsEngager(page, `/accountability?stakeholder=${s3}&stakeholderKind=person`);
  const empty = page.getByTestId("accountability-empty");
  await expect(empty).toContainText(NO_MATCH);
  await expect(empty.getByRole("button", { name: "Clear filters" })).toBeVisible();
  const hidden = await empty.innerText();
  await moveTo(page, `/accountability?stakeholder=${personWithNoItems()}&stakeholderKind=person`);
  await expect(page.getByTestId("accountability-empty")).toBeVisible();
  expect(await page.getByTestId("accountability-empty").innerText()).toBe(hidden);
});

test("nfr_ux_10 a reply cut short says the list may not show everything", async ({ page }) => {
  await page.route("**/api/v1/accountability?**", async (route) => {
    const reply = await route.fetch();
    await route.fulfill({ response: reply, json: { ...(await reply.json()), complete: false } });
  });
  await page.route("**/api/v1/accountability", async (route) => {
    const reply = await route.fetch();
    await route.fulfill({ response: reply, json: { ...(await reply.json()), complete: false } });
  });
  await openAsEngager(page, "/accountability");
  await expect(page.getByText("This list may not show everything: there were too many items to read. Add a filter to narrow it.")).toBeVisible();
});

// Last in the file: after the store has been down, the backend takes a moment to trust it again, which a following
// test would meet as an error.
test("fr_016 the store down shows the unavailable words and Try again", async ({ page, request }) => {
  await signInAsSeeded(page, accountabilityKey().pack.testers.engagerGeneral);
  await setRecordsFault(request, "down");
  await moveTo(page, "/accountability");
  await expect(page.getByText("Something went wrong getting these records. Try again.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
});
