// F-024 T052 (TS-11, TS-19 PDF; FR-006, FR-015, NFR-SEC-D08): what a document says is shown as text, and a PDF opens
// through the hub with the safe headers.
// - The injection-trap title and its file name render as text: the DOM text equals the string, and no element is made
//   from it. The title is data; nothing in it is followed (FR-006).
// - A synthetic PDF opened with "Open" (`disposition=inline`) through the real web app in the e2e browser: what the browser
//   did (a viewer, a blank frame or a download) is recorded in the test output, and the reply carries
//   `Content-Security-Policy: sandbox` and `X-Content-Type-Options: nosniff`. A blocked viewer is a finding for the product
//   owner, never a reason to weaken a header.
// Both cases upload their file through the upload door first, as the lead (the pack seeds no such document), so this file
// is fully green once the upload door is built (T065) and the page shows (T053).
import { readFileSync } from "node:fs";
import { expect, test, type Page, type Request } from "@playwright/test";
import { keyUploads, uploadBodyOf, userOf, type KeyUpload } from "../support/document-doors";
import { moveTo, resetRecords, signInAsSeeded } from "./framework-support";
import { webOrigin } from "./support";

test.use({ viewport: { width: 1440, height: 900 } });
test.afterEach(async ({ request }) => { await resetRecords(request); });

const PLAN = JSON.parse(readFileSync("data/synthetic/config/document-plan.json", "utf8")) as { injectionTrapTitle: string };

/** The key's upload of a case that the lead may make under the synthetic settings. */
function allowedUpload(caseId: string): KeyUpload {
  const found = keyUploads().find((entry) => entry.caseId === caseId && entry.persona === "lead" && entry.configurationId === "SET-SYNTHETIC");
  if (!found || found.expected.outcome === "refused") throw new Error(`The document answer key has no allowed upload ${caseId} for the lead.`);
  return found;
}

/** Signs in as the lead and returns the authorization the web app sends, taken from its first call to the backend. */
async function signInAsLead(page: Page): Promise<string> {
  const firstCall = page.waitForRequest((request: Request) => new URL(request.url()).pathname.startsWith("/api/v1/") && request.headers().authorization !== undefined);
  await signInAsSeeded(page, userOf("lead"));
  return (await firstCall).headers().authorization;
}

/** Uploads one key case through the backend and returns the page address of the stored document. */
async function uploaded(page: Page, authorization: string, upload: KeyUpload): Promise<string> {
  const reply = await page.request.post(`${webOrigin}/api/v1/documents`, {
    headers: { authorization, "idempotency-key": crypto.randomUUID() }, data: uploadBodyOf(upload), ignoreHTTPSErrors: true,
  });
  expect(reply.status(), await reply.text()).toBe(201);
  const { document } = (await reply.json()) as { document: { driveId: string; itemId: string } };
  return `/documents/${encodeURIComponent(document.driveId)}/${encodeURIComponent(document.itemId)}`;
}

test("fr_006 the injection-trap title and file name are shown as text and make no element", async ({ page }) => {
  const upload = allowedUpload("UPL-INJECTION-TITLE");
  expect(upload.input.title).toBe(PLAN.injectionTrapTitle);
  const authorization = await signInAsLead(page);
  await moveTo(page, await uploaded(page, authorization, upload));

  const name = page.getByTestId("work-highlights").locator(".work-name");
  await expect(name).toHaveText(PLAN.injectionTrapTitle);
  expect(await name.evaluate((element) => element.children.length)).toBe(0);
  const fileName = page.getByTestId("document-file-name");
  await expect(fileName).toHaveText(String(uploadBodyOf(upload).fileName));
  expect(await fileName.evaluate((element) => element.children.length)).toBe(0);
});

test("fr_015 a PDF opened with Open comes through the hub with the sandbox and nosniff headers", async ({ page }) => {
  const authorization = await signInAsLead(page);
  await moveTo(page, await uploaded(page, authorization, allowedUpload("UPL-PDF-OK")));

  const content = page.waitForResponse((response) => new URL(response.url()).pathname.endsWith("/content")
    && new URL(response.url()).searchParams.get("disposition") === "inline");
  const popup = page.waitForEvent("popup", { timeout: 10_000 }).catch(() => undefined);
  const download = page.waitForEvent("download", { timeout: 10_000 }).catch(() => undefined);
  await page.getByTestId("work-highlights").getByRole("button", { name: "Open" }).click();

  const reply = await content;
  expect(reply.status()).toBe(200);
  expect(reply.headers()["content-security-policy"]).toBe("sandbox");
  expect(reply.headers()["x-content-type-options"]).toBe("nosniff");
  const [opened, saved] = await Promise.all([popup, download]);
  const result = opened !== undefined ? "a new tab opened (viewer or blank frame)" : saved !== undefined ? "a download" : "nothing seen";
  test.info().annotations.push({ type: "pdf-open-result", description: result });
  expect(result).not.toBe("nothing seen");
});
