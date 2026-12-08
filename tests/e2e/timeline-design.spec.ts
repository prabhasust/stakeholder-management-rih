// F-016 pr feedback 6 (design-system.md 12.1): the four screen fixes in a browser, on the started system.
// 1. The history is on an "Interactions" tab, not under "Summary"; the chosen tab is a pill with an underline.
// 2. Each entry shows its summary on at most two lines, with no button to open it.
// 3. Each node on the line is the icon of the interaction's type.
// 4. Logging is offered once on each page, as the header's primary action; an empty history says there is none.
// With them: the chosen entry and its panel beside the history, and a person's "Last contact".
// Run with `npm run test:e2e` in simulated mode.
import { expect, test, type Page } from "@playwright/test";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { keyPersonTimelines, keyTimelines } from "../support/interaction-doors";
import { moveTo, signInAsSeeded, webMode } from "./framework-support";
import { openInteractionsTab } from "./timeline-support";

test.skip(webMode() !== "simulated", "The simulated records mock and its pack are needed.");
test.use({ viewport: { width: 1440, height: 900 } });

const mayCreate = (seededUser: string) =>
  (seededUsers().find((user) => user.hubUserId === seededUser)?.roles ?? []).some((role) => ["engager", "relationship_owner", "se_lead", "data_steward"].includes(role));
const withEntries = (recordType: "person" | "organisation") =>
  keyTimelines().find((timeline) => timeline.recordType === recordType && timeline.expect === "ok" && timeline.entries.length > 0 && mayCreate(timeline.seededUser))!;
const emptyPerson = () => keyPersonTimelines().find((timeline) => timeline.expect === "ok" && timeline.entries.length === 0 && mayCreate(timeline.seededUser))!;

const ICON_OF_TYPE: Record<string, string> = { Meeting: "people", Email: "email", Call: "phone", Briefing: "briefings", Workshop: "workshop", "Informal talk": "interactions" };

async function open(page: Page, recordType: "person" | "organisation", timeline: { seededUser: string; recordId: string }): Promise<void> {
  await signInAsSeeded(page, timeline.seededUser);
  await moveTo(page, `/stakeholders/${recordType === "person" ? "people" : "organisations"}/${timeline.recordId}`);
  await expect(page.getByTestId(`${recordType}-page`)).toBeVisible();
}

for (const recordType of ["person", "organisation"] as const) {
  test.describe(`the ${recordType} page (design-system.md 12.1)`, () => {
    test("holds the history on the Interactions tab, not under Summary", async ({ page }) => {
      await open(page, recordType, withEntries(recordType));
      await expect(page.getByRole("tab", { name: "Summary" })).toHaveAttribute("aria-selected", "true");
      await expect(page.getByTestId("timeline-entry")).not.toHaveCount(0);
      await expect(page.getByTestId("timeline-entry").first()).toBeHidden();
      await openInteractionsTab(page);
      await expect(page.getByTestId("timeline-entry").first()).toBeVisible();
      const chosen = page.getByRole("tab", { name: "Interactions" });
      await expect(chosen).toHaveAttribute("aria-selected", "true");
      expect(await chosen.evaluate((tab) => getComputedStyle(tab).boxShadow)).not.toBe("none");
    });

    test("shows two-line summaries and the type's icon on each node", async ({ page }) => {
      await open(page, recordType, withEntries(recordType));
      await openInteractionsTab(page);
      await expect(page.getByTestId("timeline-entry").first()).toBeVisible();
      await expect(page.getByRole("button", { name: /show summary/i })).toHaveCount(0);
      const summary = page.getByTestId("entry-summary").first();
      await expect(summary).toBeVisible();
      const lines = await summary.evaluate((element) => element.clientHeight / parseFloat(getComputedStyle(element).lineHeight));
      expect(lines).toBeLessThanOrEqual(2.1);
      for (const entry of await page.getByTestId("timeline-entry").all()) {
        const type = (await entry.getByTestId("entry-type-word").textContent())!;
        await expect(entry.locator(".timeline-node [data-icon]")).toHaveAttribute("data-icon", ICON_OF_TYPE[type] ?? "interactions");
      }
    });

    test("offers logging once, in the header, and tints the chosen entry beside its panel", async ({ page }) => {
      await open(page, recordType, withEntries(recordType));
      await openInteractionsTab(page);
      await expect(page.getByTestId("header-band").getByRole("button", { name: "Log interaction" })).toBeVisible();
      await expect(page.locator("main").getByRole("button", { name: /^log/i })).toHaveCount(1);
      const second = page.getByTestId("timeline-entry").nth(1);
      await second.getByTestId("entry-details").click();
      await expect(second).toHaveAttribute("data-selected", "true");
      const panel = page.getByTestId("selected-item");
      await expect(panel).toContainText((await second.getByRole("link").first().textContent())!);
      const [history, beside] = [(await page.locator(".timeline-history").boundingBox())!, (await panel.boundingBox())!];
      expect(beside.x).toBeGreaterThan(history.x + history.width - 1);
    });
  });
}

test("an empty history says there are no interactions yet, with logging only in the header", async ({ page }) => {
  await open(page, "person", emptyPerson());
  await expect(page.getByTestId("key-facts")).toContainText("None yet");
  await openInteractionsTab(page);
  await expect(page.getByTestId("summary-column-timeline").getByText("No interactions yet.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^log/i })).toHaveText(["Log interaction"]);
});

test("on a phone the log form's Save stays in the window, above the shell's bottom bar (12.3, 12.4)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signInAsSeeded(page, withEntries("person").seededUser);
  await moveTo(page, "/interactions/new");
  await expect(page.getByLabel("Type (Required)")).toBeVisible();
  const save = page.getByRole("button", { name: "Save" });
  await expect(save).toBeInViewport();
  const [button, bar] = [(await save.boundingBox())!, (await page.locator(".bottom-bar").boundingBox())!];
  expect(button.y + button.height).toBeLessThanOrEqual(bar.y);
});

test("the interaction page has one shown title, with its actions at the header's right (12.1)", async ({ page }) => {
  const timeline = withEntries("person");
  await signInAsSeeded(page, timeline.seededUser);
  await moveTo(page, `/interactions/${timeline.entries[0].id}`);
  const header = page.getByTestId("record-header");
  await expect(header).toBeVisible();
  // The shell's own heading is still there for screen readers, in one pixel.
  expect((await page.getByRole("heading", { level: 1 }).boundingBox())!.width).toBeLessThanOrEqual(1);
  const [heading, actions] = [(await header.boundingBox())!, (await page.getByTestId("record-actions").boundingBox())!];
  expect(actions.x).toBeGreaterThanOrEqual(heading.x + heading.width - 1);
  await expect(page.getByRole("table", { name: "Participants and roles" })).toBeVisible();
});

test("a person's Last contact is a date once they have a confirmed interaction", async ({ page }) => {
  await open(page, "person", withEntries("person"));
  const entries = page.getByTestId("summary-column-timeline").locator("[data-testid='timeline-entry'][data-group='history']");
  await expect(entries.first()).toBeAttached();
  const confirmed = entries.filter({ hasText: "Confirmed" }).first();
  await expect(confirmed).toBeAttached();
  const date = (await confirmed.locator(".timeline-date .visually-hidden").textContent())!;
  await expect(page.getByTestId("key-facts")).toContainText(date);
  await expect(page.getByTestId("key-facts")).not.toContainText("None yet");
});
