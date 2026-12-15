// F-024 T085 (UI-02 header; FR-016, NFR-002, SC-007, FS-DOC-03): "Edit in Microsoft 365" in the browser.
// - When the page has an edit address, the header shows the link "Edit in Microsoft 365": its href is the address
//   unchanged, it opens in a new tab (`target="_blank"`) with `rel="noopener noreferrer"`, and the web app itself makes
//   no call anywhere but the hub (no call to the documents mock's Graph port, or to the address).
// - With `editAddress` null there is no link and no fallback address anywhere on the page.
// - An Executive sees Open and no edit link.
// In simulated mode the backend gives no edit address to anyone (no tenant SharePoint host; coordinator decision of
// 10 Dec), so the address case replaces the page reply in the browser with the same reply carrying an address, as a
// sandbox backend would give it. The real link and co-authoring are a person's sandbox check (T099).
import { expect, test, type Page } from "@playwright/test";
import { laidDocument, userOf } from "../support/document-doors";
import { moveTo, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1440, height: 900 } });
test.setTimeout(120_000);

/** A made-up tenant address for this test only; a real one comes from the client's SharePoint. */
const EDIT_ADDRESS = "https://synthetic-tenant.sharepoint.com/sites/srih-simulated-site/Network%20General/Letter.docx";
const LETTER = "DOC-LETTER-NETWORK-1";

const pagePathOf = (caseId: string) => {
  const document = laidDocument(caseId);
  return `/documents/${encodeURIComponent(String(document.driveId))}/${encodeURIComponent(String(document.driveItemId))}`;
};

/** Every address the browser asks for while the test runs. */
function watchRequests(page: Page): string[] {
  const seen: string[] = [];
  page.on("request", (request) => { seen.push(request.url()); });
  return seen;
}

/** The hub's own origins: the web app, its backend and the sign-in mock. */
const hubOrigins = () => [process.env.SRIH_E2E_WEB_ORIGIN, process.env.SRIH_E2E_BFF_URL, process.env.SRIH_E2E_IDENTITY_ORIGIN]
  .filter((origin): origin is string => origin !== undefined && origin !== "").map((origin) => new URL(origin).origin);

async function openAs(page: Page, persona: string, caseId: string) {
  await signInAsSeeded(page, userOf(persona));
  await moveTo(page, pagePathOf(caseId));
  const view = page.getByTestId("document-page");
  await expect(view).toBeVisible();
  return view;
}

/** Answers the page read with the backend's own reply, plus an edit address and the action, as sandbox would. */
async function withEditAddress(page: Page): Promise<void> {
  await page.route("**/api/v1/documents/*/*", async (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    const response = await route.fetch();
    const body = await response.json() as { editAddress: string | null; actions: Record<string, boolean> };
    await route.fulfill({ response, json: { ...body, editAddress: EDIT_ADDRESS, actions: { ...body.actions, editInMicrosoft365: true } } });
  });
}

test.describe("UI-02 Edit in Microsoft 365", () => {
  test("fr_016 with an edit address the link uses it unchanged, opens a new tab and the app calls only the hub", async ({ page }) => {
    const requests = watchRequests(page);
    await withEditAddress(page);
    await openAs(page, "lead", LETTER);
    const link = page.getByRole("link", { name: "Edit in Microsoft 365" });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", EDIT_ADDRESS);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    const origins = hubOrigins();
    expect(origins.length).toBeGreaterThanOrEqual(2);
    expect(requests.filter((address) => !address.startsWith("data:") && !origins.includes(new URL(address).origin))).toEqual([]);
  });

  test("fr_016 with editAddress null there is no link and no fallback address", async ({ page }) => {
    const view = await openAs(page, "lead", LETTER);
    await expect(page.getByRole("button", { name: "Open" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Edit in Microsoft 365/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Edit in Microsoft 365/ })).toHaveCount(0);
    expect(await view.locator("a[href*='sharepoint'], a[href*='.invalid']").count()).toBe(0);
  });

  test("fr_016 an Executive sees Open and no edit link", async ({ page }) => {
    await openAs(page, "execFull", LETTER);
    await expect(page.getByRole("button", { name: "Open" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Edit in Microsoft 365/ })).toHaveCount(0);
  });
});
