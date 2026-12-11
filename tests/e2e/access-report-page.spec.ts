// F-034 T036 (T-AREP-02, -03, -04, -05, -07 browser parts; FR-035, US9-s2 to s5, s7): the compliance reviewer works the Access report
// page in the started system. The entries for each answer-key period are checked in `admin-access-report.test.ts`; here the page is
// checked for what a person sees and for the calls the browser makes. Written before the page (T037), so it fails first.
import { expect, test, type Page } from "@playwright/test";
import { weekStartOf } from "../../packages/canonical-model/weeks";
import { singleRoleUser } from "../helpers/shell-users";
import { openSignedIn, signInToShell } from "./support";

test.use({ viewport: { width: 1280, height: 900 } });

const MILLISECONDS_PER_MINUTE = 60_000;
/** A datetime-local value (the browser's own clock) for an offset from 00:00 UTC on the run week's Monday. */
function localInput(offsetMinutes: number): string {
  const instant = new Date(Date.parse(`${weekStartOf(new Date())}T00:00:00Z`) + offsetMinutes * MILLISECONDS_PER_MINUTE);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${instant.getFullYear()}-${pad(instant.getMonth() + 1)}-${pad(instant.getDate())}T${pad(instant.getHours())}:${pad(instant.getMinutes())}`;
}

async function openReport(page: Page): Promise<void> {
  await signInToShell(page, singleRoleUser("compliance_reviewer"));
  await openSignedIn(page, "/access-report");
  await expect(page.getByTestId("access-report")).toBeVisible();
}

async function showPeriod(page: Page, from: number, to: number): Promise<void> {
  await page.getByTestId("access-report-from").fill(localInput(from));
  await page.getByTestId("access-report-to").fill(localInput(to));
  await page.getByRole("button", { name: "Show report" }).click();
}

test("us9_s2 a period with requests shows them, oldest first, and no export control", async ({ page }) => {
  await openReport(page);
  await showPeriod(page, -20_000, -2_000);
  await expect(page.getByTestId(/^access-report-row-/).first()).toBeVisible();
  expect(await page.getByTestId(/^access-report-row-/).count()).toBe(27);
  const submitted = await page.getByTestId(/^access-report-row-/).evaluateAll((rows) => rows.map((row) => row.getAttribute("data-submitted")));
  expect(submitted).toEqual([...submitted].sort());
  await expect(page.getByRole("button", { name: /export|download|csv|print/i })).toHaveCount(0);
});

test("us9_s7 a period with no requests says so", async ({ page }) => {
  await openReport(page);
  await showPeriod(page, -1_000, -500);
  await expect(page.getByText("No access report entries for this period.")).toBeVisible();
});

test("us9_s3 a start after the end is told beside the period and no request is sent", async ({ page }) => {
  const reportCalls: string[] = [];
  await openReport(page);
  page.on("request", (request) => { if (request.url().includes("/security/access-report")) reportCalls.push(request.url()); });
  await showPeriod(page, -2_000, -20_000);
  await expect(page.getByText("The start must be before the end.")).toBeVisible();
  expect(reportCalls).toEqual([]);
});

test("us9_s3 a period outside the retention period is refused by the hub and told in words", async ({ page }) => {
  await openReport(page);
  await page.getByTestId("access-report-from").fill("1990-01-01T00:00");
  await page.getByTestId("access-report-to").fill(localInput(-2_000));
  await page.getByRole("button", { name: "Show report" }).click();
  await expect(page.getByText("Choose a start date within the retention period.")).toBeVisible();
});

test("us9_s5 the page's only calls to the hub are GET access-report requests", async ({ page }) => {
  const calls: string[] = [];
  await openReport(page);
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname.startsWith("/bff/") || url.pathname.startsWith("/api/")) calls.push(`${request.method()} ${url.pathname}`);
  });
  await showPeriod(page, -3_500, -2_800);
  await expect(page.getByTestId(/^access-report-row-/).first()).toBeVisible();
  expect(calls.length).toBeGreaterThan(0);
  for (const call of calls) expect(call).toBe("GET /bff/v1/security/access-report");
});

test("us9_s4 another role opening the address is refused and no report call is made", async ({ page }) => {
  const reportCalls: string[] = [];
  page.on("request", (request) => { if (request.url().includes("/security/access-report")) reportCalls.push(request.url()); });
  await signInToShell(page, singleRoleUser("hub_administrator"));
  await openSignedIn(page, "/access-report");
  await expect(page.getByTestId("page-message")).toContainText("SRIH Compliance Reviewer");
  await expect(page.getByTestId("access-report")).toHaveCount(0);
  expect(reportCalls).toEqual([]);
});
