// Showcase smoke check: signs a synthetic user in on a running showcase and opens Home, the stakeholder register,
// interaction history, the risk register and Ask in plain English, saving one screenshot of each.
// Run from the repository root:  npx tsx showcase/smoke.ts https://127.0.0.1:8080
// The local container uses a self-signed certificate, so certificate errors are ignored for 127.0.0.1 only, as the
// repository's own end-to-end tests do (tests/e2e/playwright.config.ts). A Cloud Run address is checked normally.
import { chromium, expect, type Page } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { seededAccount } from "../tests/e2e/framework-support";

const origin = process.argv[2] ?? "https://127.0.0.1:8080";
const outFolder = ".local/showcase/smoke";
// The seeded user the register's own tests use (case REG-1-1), so the lists have records to show.
const registerKey = JSON.parse(readFileSync("data/synthetic/answer-key/register-answer-key.json", "utf8")) as { entries: Array<{ caseId: string; seededUser: string; tree?: unknown }> };
const user = seededAccount(registerKey.entries.find((entry) => entry.caseId === "REG-1-1" && entry.tree)!.seededUser);

// Each list marks its rows with its own attribute.
const ROWS = "[data-record-id], [data-stakeholder-id], [data-risk-id]";

async function step(page: Page, name: string, run: () => Promise<void>): Promise<void> {
  await run();
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: `${outFolder}/${name}.png`, fullPage: false });
  console.log(`smoke: ${name} ok`);
}

async function openNav(page: Page, key: string): Promise<void> {
  await page.getByTestId(`nav-item-${key}`).click();
  await expect(page.getByTestId("page-title")).toBeVisible();
  // A list screen is done when it shows records, its empty state or an error, and nothing is still loading.
  const content = page.getByTestId("hub-content");
  const rows = content.locator(ROWS);
  await expect(rows.first().or(content.getByTestId("empty-state")).or(content.getByRole("alert")).first())
    .toBeVisible({ timeout: 45_000 });
  await expect(content.locator("[aria-busy='true']")).toHaveCount(0, { timeout: 45_000 });
  console.log(`smoke: ${key} shows ${await rows.count()} rows`);
}

async function main(): Promise<void> {
  mkdirSync(outFolder, { recursive: true });
  const local = new URL(origin).hostname === "127.0.0.1";
  const browser = await chromium.launch({ channel: existsSync("/Applications/Google Chrome.app") ? "chrome" : undefined });
  const page = await (await browser.newContext({ ignoreHTTPSErrors: local, viewport: { width: 1440, height: 900 } })).newPage();
  page.setDefaultTimeout(30_000);
  try {
    await step(page, "1-home", async () => {
      await page.goto(origin);
      await page.getByRole("button", { name: "Sign in with your organisation account" }).click();
      await page.getByLabel("Account name").fill(user.userPrincipalName);
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
      const accept = page.locator("dialog[open] [data-testid='privacy-notice-accept']");
      await expect(accept.or(page.getByTestId("hub-content"))).toBeVisible();
      if (await accept.isVisible()) await accept.click();
      await expect(page.getByRole("button", { name: `User menu, ${user.displayName}` })).toBeVisible();
    });
    await step(page, "2-stakeholders", () => openNav(page, "stakeholders"));
    await step(page, "3-interaction-history", async () => {
      // Interaction history is on a stakeholder's page; the Interactions menu item holds only the restore lists.
      // A person (a row with a title) rather than an organisation, opened from the register.
      await page.getByTestId("stakeholder-list").locator("[data-stakeholder-id]").nth(2).getByRole("link").first().click();
      await page.getByRole("button", { name: "Interactions", exact: true }).or(page.getByRole("tab", { name: "Interactions", exact: true })).first().click();
      await page.waitForTimeout(3_000);
      console.log(`smoke: opened ${page.url()}`);
    });
    await step(page, "4-risks", () => openNav(page, "risks"));
    await step(page, "5-ask", async () => {
      await page.getByTestId("header-ask").click();
      await expect(page.getByTestId("ask-pane")).toBeVisible();
      await page.getByTestId("ask-question").fill("Tell me all the meetings we have had with the ACT Government in the last six weeks.");
      await page.getByTestId("ask-submit").click();
      await expect(page.getByTestId("ask-working")).toHaveCount(0, { timeout: 20_000 });
    });
    console.log(`smoke: all steps ok; screenshots in ${outFolder}`);
  } catch (error) {
    await page.screenshot({ path: `${outFolder}/failed.png` }).catch(() => undefined);
    console.error(`smoke: failed at ${page.url()}: ${(error as Error).message}`);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

void main();
