// "Your capture rate" on the profile page (TS-36; FR-027; UI contract section 1): the user's own figures for a period,
// and plain words when no meeting was matched in it.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { offerNoMeetings, signInAsCaptureUser } from "./capture-support";
import { moveTo, webMode } from "./framework-support";

test.skip(webMode() !== "simulated", "The figures are the synthetic pack's.");

/** The running mock moves the pack so that its day T is today (UTC). */
const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
const { captureRates } = JSON.parse(readFileSync("data/synthetic/answer-key/capture-answer-key.json", "utf8")) as {
  captureRates: Array<{ userId: string; matched: number; confirmed: number; rate: number }>;
};
// EVO-005 over the pack's 90 days: five matched, three confirmed.
const expected = captureRates[1];

async function openRateCard(page: Page) {
  await offerNoMeetings(page);
  await signInAsCaptureUser(page, expected.userId);
  await moveTo(page, "/profile");
  return page.getByRole("region", { name: "Your capture rate" });
}

test("the card shows my matched and confirmed meetings and my rate for the period I choose", async ({ page }) => {
  const card = await openRateCard(page);
  await card.getByLabel("From").fill(daysAgo(90));
  await card.getByLabel("To").fill(daysAgo(0));
  await expect(card.getByTestId("capture-rate-matched")).toHaveText(String(expected.matched));
  await expect(card.getByTestId("capture-rate-confirmed")).toHaveText(String(expected.confirmed));
  await expect(card.getByTestId("capture-rate-rate")).toHaveText(`${expected.rate}%`);
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical")).toEqual([]);
});

test("a period with no matched meeting says so, and a period over a year is refused in words", async ({ page }) => {
  const card = await openRateCard(page);
  await card.getByLabel("From").fill("2020-01-01");
  await card.getByLabel("To").fill("2020-02-01");
  await expect(card.getByText("No matched meetings in this period.")).toBeVisible();
  await expect(card.getByTestId("capture-rate-rate")).toHaveCount(0);

  await card.getByLabel("To").fill("2022-01-01");
  await expect(card.getByText("Choose a period of at most one year.")).toBeVisible();
  await expect(card.getByText("No matched meetings in this period.")).toHaveCount(0);
});
