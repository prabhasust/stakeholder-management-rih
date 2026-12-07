// T013 (TS-19 web part, TS-33 block part; FR-001, FR-002, FR-003, NFR-002, NFR-UX-01, NFR-UX-02, NFR-UX-04,
// NFR-UX-05, NFR-UX-06, SC-008): the timeline building block in a browser, on the simulated-only proving page
// `/framework/timeline`. The page shows the block with a test-only `commitment` kind built from the pack's
// commitments; the backend's reply is given by this file, so the block alone is checked (the person timeline is
// checked in timeline-person.spec.ts). Checks: group order, entry layout, overdue and system entries, a keyboard walk
// with visible focus, axe (no serious or critical finding), and one width for each band of FS 9.7 (1280, 1024, 375).
//
// Browsers: the run's browser (Chrome where installed, playwright.config.ts).
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { userWithMostRecords } from "../helpers/framework-key";
import { moveTo, seedRows, signInAsSeeded, webMode } from "./framework-support";

test.skip(webMode() !== "simulated", "The proving pages exist in the simulated build only.");

const NOW = new Date("2026-12-01T12:00:00Z"); // the interaction answer key's "now"
const WIDTHS = [1280, 1024, 375];

interface FixtureEntry { kind: string; id: string; group: string; systemEntry: boolean; date: string; hasTime: boolean; subject: string; status: { word: string; tone: string }; people: unknown[]; summary: string | null; source: null; path: string }

/** The pack's commitments that are not done, as entries of the test-only kind: overdue before now, upcoming after. */
function commitmentEntries(): FixtureEntry[] {
  return seedRows("srih_commitments")
    .filter((row) => row.srih_status !== "done")
    .map((row) => {
      const date = `${String(row.srih_duedate)}T00:00:00Z`;
      const overdue = new Date(date) < NOW;
      return {
        kind: "commitment", id: String(row.srih_commitmentid), group: overdue ? "overdue" : "upcoming", systemEntry: false, date, hasTime: false,
        subject: String(row.srih_title), status: { word: overdue ? "Overdue" : "Open", tone: overdue ? "overdue" : "steady" }, people: [],
        summary: `Due ${String(row.srih_duedate)}.`, source: null, path: `/commitments/${String(row.srih_commitmentid)}`,
      };
    })
    .sort((a, b) => (a.group === b.group ? a.date.localeCompare(b.date) : a.group === "overdue" ? -1 : 1))
    .slice(0, 8);
}

const SYSTEM_ENTRY: FixtureEntry = {
  kind: "sync-note", id: "00000000-0000-4000-8000-0000000000e1", group: "history", systemEntry: true, date: "2026-11-20T01:00:00Z", hasTime: true,
  subject: "Synthetic record updated by the hub", status: { word: "Confirmed", tone: "steady" }, people: [], summary: null, source: null, path: "/sync-notes/e1",
};

const HISTORY_ENTRY: FixtureEntry = {
  kind: "commitment", id: "00000000-0000-4000-8000-0000000000e2", group: "history", systemEntry: false, date: "2026-11-27T02:00:00Z", hasTime: true,
  subject: "Meeting about the connection timing", status: { word: "Confirmed", tone: "steady" },
  people: [{ id: "00000000-0000-4000-8000-0000000000f1", displayName: "Synthetic Person One", organisationName: "Synthetic Planning Office", roles: [{ id: "00000000-0000-4000-8000-0000000000d1", name: "Owner", retired: false }, { id: "00000000-0000-4000-8000-0000000000d2", name: "Attendee", retired: false }] }],
  summary: "Agreed the next steps with the branch.", source: null, path: "/commitments/e2",
};

/** Gives the block this file's own backend reply for the timeline query. */
async function replyWith(page: Page, entries: FixtureEntry[]): Promise<void> {
  await page.route("**/api/v1/timeline/query", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ entries, pageSize: 25, rollUpComplete: true }) }));
}

async function openBlock(page: Page, entries: FixtureEntry[]): Promise<void> {
  await signInAsSeeded(page, userWithMostRecords("issue").user);
  await replyWith(page, entries);
  await moveTo(page, "/framework/timeline");
  await expect(page.getByRole("heading", { name: "History" }).or(page.getByText("No interactions yet."))).toBeVisible();
}

async function expectNoSeriousViolations(page: Page, label: string): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const serious = results.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical");
  expect(serious.map((violation) => `${violation.id}: ${violation.help}`), label).toEqual([]);
}

/** The focused element has a visible focus indicator (an outline or a box shadow). */
async function expectVisibleFocus(page: Page, label: string): Promise<void> {
  const style = await page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null;
    if (!element || element === document.body) return { outline: "none", width: "0px", shadow: "none" };
    const computed = getComputedStyle(element);
    return { outline: computed.outlineStyle, width: computed.outlineWidth, shadow: computed.boxShadow };
  });
  expect(style.outline !== "none" && style.width !== "0px" || style.shadow !== "none", `${label}: ${JSON.stringify(style)}`).toBe(true);
}

const sidewaysOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test.describe("TS-19 and TS-33 the block with a second entry kind", () => {
  test("shows 'Upcoming and overdue' before 'History', with the overdue icon and word on each overdue entry", async ({ page }) => {
    await openBlock(page, [...commitmentEntries(), HISTORY_ENTRY, SYSTEM_ENTRY]);
    const headings = await page.getByRole("heading", { level: 3 }).allTextContents();
    expect(headings).toEqual(["Upcoming and overdue", "History"]);
    const overdue = page.locator("[data-testid='timeline-entry'][data-group='overdue']");
    // The pack's own count (at least 3): overdue goes by due date, and later features add past-due commitments.
    const expected = commitmentEntries().filter((entry) => entry.group === "overdue").length;
    expect(expected).toBeGreaterThanOrEqual(3);
    await expect(overdue).toHaveCount(expected);
    for (let index = 0; index < expected; index += 1) {
      await expect(overdue.nth(index).getByText("Overdue", { exact: true }).first()).toBeVisible();
      await expect(overdue.nth(index).locator("[data-icon='overdue']").first()).toBeVisible();
    }
    await expect(page.locator("[data-testid='timeline-entry'][data-group='upcoming'] [data-icon='overdue']")).toHaveCount(0);
  });

  test("shows each entry with its type, date, subject, status, people with one chip per role, summary and link", async ({ page }) => {
    await openBlock(page, [HISTORY_ENTRY, SYSTEM_ENTRY]);
    const entry = page.locator("[data-testid='timeline-entry']", { hasText: HISTORY_ENTRY.subject });
    await expect(entry.getByTestId("entry-type-word")).toHaveText("Commitment");
    await expect(entry.getByText("27 Nov 2026")).toBeVisible();
    await expect(entry.getByText("Confirmed")).toBeVisible();
    await expect(entry.getByText("Synthetic Person One")).toHaveCount(1);
    await expect(entry.getByText("Owner", { exact: true })).toBeVisible();
    await expect(entry.getByText("Attendee", { exact: true })).toBeVisible();
    await expect(entry.getByRole("link", { name: HISTORY_ENTRY.subject })).toHaveAttribute("href", "/commitments/e2");
    const expand = entry.getByRole("button", { name: /summary/i });
    await expect(expand).toHaveAttribute("aria-expanded", "false");
    await expand.click();
    await expect(expand).toHaveAttribute("aria-expanded", "true");
    await expect(entry.getByText("Agreed the next steps with the branch.").first()).toBeVisible();
  });

  test("shows a system entry with the word 'System' and its own icon, not by colour alone", async ({ page }) => {
    await openBlock(page, [HISTORY_ENTRY, SYSTEM_ENTRY]);
    const system = page.locator("[data-testid='timeline-entry']", { hasText: SYSTEM_ENTRY.subject });
    const person = page.locator("[data-testid='timeline-entry']", { hasText: HISTORY_ENTRY.subject });
    await expect(system.getByText("System", { exact: true })).toBeVisible();
    await expect(person.getByText("System", { exact: true })).toHaveCount(0);
    const iconOf = (entry: typeof system) => entry.locator("[data-testid='entry-type'] [aria-hidden='true']").first().textContent();
    expect(await iconOf(system)).not.toBe(await iconOf(person));
  });

  test("shows one sentence and one action when there is nothing to show", async ({ page }) => {
    await openBlock(page, []);
    await expect(page.getByText("No interactions yet.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "History" })).toHaveCount(0);
    await expectNoSeriousViolations(page, "empty block");
  });
});

test.describe("NFR-002, NFR-UX-05, NFR-UX-06 keyboard, axe and widths", () => {
  test("a keyboard walk reaches every entry link and expand button with a visible focus", async ({ page }) => {
    await openBlock(page, [HISTORY_ENTRY, SYSTEM_ENTRY]);
    const targets = ["link:Meeting about the connection timing", "button:Show summary", "link:Synthetic record updated by the hub"];
    await page.getByRole("heading", { name: "History" }).focus();
    const reached: string[] = [];
    for (let press = 0; press < 40 && reached.length < targets.length; press += 1) {
      await page.keyboard.press("Tab");
      const label = await page.evaluate(() => {
        const element = document.activeElement as HTMLElement | null;
        const role = element?.tagName === "A" ? "link" : element?.tagName === "BUTTON" ? "button" : "";
        return role ? `${role}:${element?.getAttribute("aria-label") ?? element?.textContent?.trim()}` : "";
      });
      if (targets.includes(label)) {
        reached.push(label);
        await expectVisibleFocus(page, label);
      }
    }
    expect(reached).toEqual(targets);
  });

  test("has no serious or critical axe finding with entries shown, summary open, and at each width", async ({ page }) => {
    await openBlock(page, [...commitmentEntries(), HISTORY_ENTRY, SYSTEM_ENTRY]);
    await page.getByRole("button", { name: /summary/i }).first().click();
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await expect(page.getByRole("heading", { name: "History" })).toBeVisible();
      await expectNoSeriousViolations(page, `block at ${width}`);
      expect(await sidewaysOverflow(page), `sideways overflow at ${width}`).toBeLessThanOrEqual(0);
      await expect(page.locator("[data-testid='timeline-entry']").first()).toBeVisible();
    }
  });
});
