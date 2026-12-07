// THROWAWAY (builder, not part of the feature): takes screenshots of the F-016 screens. Deleted after use.
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { creators, externalPersonOf, openedSourceCase } from "../support/interaction-writes";
import { moveTo, signInAsSeeded } from "./framework-support";

const SIZES = [{ width: 1440, height: 900 }, { width: 390, height: 844 }];

async function shoot(page: Page, name: string) {
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await page.waitForTimeout(400);
    await page.screenshot({ path: `.local/f016-screens/${name}-${size.width}x${size.height}.png`, fullPage: true });
  }
  await page.setViewportSize(SIZES[0]);
}

test("draft, confirm refused, confirmed, new form, empty filter", async ({ page }) => {
  await page.setViewportSize(SIZES[0]);
  const user = creators()[0];
  const person = externalPersonOf(user);
  await signInAsSeeded(page, user);

  await moveTo(page, `/stakeholders/people/${person.id}`);
  await expect(page.getByTestId("timeline").getByLabel("Keyword")).toBeVisible();
  await page.getByTestId("timeline").getByLabel("Keyword").fill("nothing-holds-this-word");
  await page.getByTestId("timeline").getByLabel("Keyword").press("Enter");
  await page.waitForTimeout(1500);
  await shoot(page, "empty-filter");

  await moveTo(page, `/interactions/new?person=${person.id}`);
  await expect(page.getByLabel(/^Role for /).first()).toBeVisible();
  await shoot(page, "new-form");
  await page.getByLabel("Type (Required)").selectOption({ label: "Call" });
  await page.getByLabel("Date and time").fill("2026-12-01T09:00");
  await page.getByLabel("Subject").fill("Call about the gas transition timetable");
  await page.getByLabel("Team (Required)").selectOption({ index: 1 });
  await page.getByLabel(/^Role for /).first().selectOption({ index: 1 });
  await page.getByLabel("Summary").fill("Agreed to send the revised timetable by Friday.");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("button", { name: "Confirm" })).toBeVisible();
  const address = new URL(page.url()).pathname;
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await shoot(page, "draft-confirm-refused");

  await moveTo(page, `${address}/edit`);
  await page.getByLabel("Find a person").fill("Synth Internal");
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByRole("button", { name: /^Add Synth Internal/ }).first().click();
  await page.getByLabel(/^Role for /).nth(1).selectOption({ label: "Distributor" });
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("button", { name: "Confirm" })).toBeVisible();
  await shoot(page, "record-draft");
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByTestId("record-status")).toContainText("Confirmed");
  await shoot(page, "record-confirmed");
});

test("a seeded interaction with a source", async ({ page }) => {
  await page.setViewportSize(SIZES[0]);
  const { seededUser, interaction } = openedSourceCase("email");
  await signInAsSeeded(page, seededUser);
  await moveTo(page, `/interactions/${interaction}`);
  await expect(page.getByTestId("record-header")).toBeVisible();
  await shoot(page, "record-with-source");
});

test("remove step and removed list", async ({ page }) => {
  await page.setViewportSize(SIZES[0]);
  const key = JSON.parse(readFileSync("data/synthetic/answer-key/interaction-answer-key.json", "utf8")) as {
    entries: Array<{ caseId: string; seededUser: string; removals?: Array<{ interaction: string; outcome: { expect: string } }> }>;
  };
  const entry = key.entries.find((candidate) => candidate.caseId === "INT-14-1" && candidate.removals?.[0]?.outcome.expect === "ok")!;
  await signInAsSeeded(page, entry.seededUser);
  await moveTo(page, `/interactions/${entry.removals![0].interaction}`);
  await page.getByRole("button", { name: "Soft delete" }).click();
  await shoot(page, "remove-step");
  await page.getByTestId("remove-confirm").getByRole("button", { name: "Soft delete" }).click();
  await expect(page.getByText("Soft delete")).toHaveCount(0);
  await moveTo(page, "/interactions/removed?removal=soft-deleted");
  await expect(page.getByTestId("removed-interactions")).toBeVisible();
  await shoot(page, "removed-list");
});
