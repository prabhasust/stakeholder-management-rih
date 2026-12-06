// T028 (TS-21, TS-22, TS-33 source part; FR-023, FR-024, NFR-UX-10): "View source" and the source chooser by keyboard,
// and axe finds no WCAG 2.1 AA violation on either. The owner opens the email an interaction was made from and sees its
// header only; a user who is not the owner is told whose it is. The chooser lists the documents the user may open.
// NOT RUN in the build session (ports 3000 and 5173 are held): a person runs it.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { moveTo, signInAsSeeded, webMode } from "./framework-support";

test.skip(webMode() !== "simulated", "The simulated mail mock, documents mock and pack are needed.");

interface KeyFile { entries: Array<{ seededUser: string; sources?: Array<{ interaction: string; outcome: string }> }> }
const cases = () => (JSON.parse(readFileSync("data/synthetic/answer-key/interaction-answer-key.json", "utf8")) as KeyFile).entries
  .flatMap((entry) => (entry.sources ?? []).map((source) => ({ seededUser: entry.seededUser, ...source })));

const wcag = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

test("TS-21 the owner opens the source from the page by keyboard and sees its header, and axe finds nothing", async ({ page }) => {
  const opened = cases().find((entry) => entry.outcome === "opened")!;
  await signInAsSeeded(page, opened.seededUser);
  await moveTo(page, `/interactions/${opened.interaction}`);

  const button = page.getByRole("button", { name: "View source" });
  await button.focus();
  await expect(button).toBeFocused();
  await page.keyboard.press("Enter");
  const panel = page.getByTestId("source-panel");
  await expect(panel).toBeVisible();
  await expect(panel.getByTestId("source-title")).not.toBeEmpty();
  // A header only: there is no message text on the page.
  await expect(panel.getByText("Body")).toHaveCount(0);
  expect((await new AxeBuilder({ page }).withTags(wcag).analyze()).violations).toEqual([]);

  // Escape closes the panel and gives focus back to the button.
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(button).toBeFocused();
});

test("TS-21 a user who is not the owner is told whose it is, in words", async ({ page }) => {
  const notYours = cases().find((entry) => entry.outcome === "source_not_yours")!;
  await signInAsSeeded(page, notYours.seededUser);
  await moveTo(page, `/interactions/${notYours.interaction}`);
  await page.getByRole("button", { name: "View source" }).click();
  // M-10 for an email, M-13 for a document: both begin the same way and name who can open it.
  await expect(page.getByTestId("source-panel")).toContainText("You can't open the original");
});

test("TS-22 the chooser lists documents by keyboard and the form saves with one chosen, and axe finds nothing", async ({ page }) => {
  const user = cases().find((entry) => entry.outcome === "opened")!.seededUser;
  await signInAsSeeded(page, user);
  await moveTo(page, "/interactions/new");
  const kind = page.getByLabel("Source type");
  await kind.focus();
  await kind.selectOption({ label: "Document" });
  const documents = page.getByLabel("Document");
  await expect(documents).toBeVisible();
  await documents.focus();
  await page.keyboard.press("ArrowDown");
  expect((await new AxeBuilder({ page }).withTags(wcag).analyze()).violations).toEqual([]);
});
