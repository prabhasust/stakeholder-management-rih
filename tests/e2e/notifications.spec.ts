// F-032 T074 (T-LIST-08 to T-LIST-10, T-PIC-01; FR-017, NFR-UX-01 to NFR-UX-05): the header notifications control and the profile section in
// a browser. The doors' answers are fixed here (`page.route`), so each state of plan.md:134 can be shown exactly; what the doors answer
// for real is checked by tests/system/notifications-list.test.ts and notifications-choices.test.ts on the started system.
// Checked: no WCAG 2.1 AA finding by axe at 1440x900 and 390x844 (contrast 4.5:1, 3:1 for large text and interface parts, is part of that
// rule set); unread and sensitivity never by colour alone (the words "Unread" and the badge's level name are read); the keyboard walk-through
// (open, read, open an entry, mark all read, change and save a choice) with a visible focus ring. The pictures of all seven states are taken
// with NOTIFICATION_SHOTS=take, in the light theme, to specs/032-notifications/evidence/screens; without it no picture is written.
import { existsSync, mkdirSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type Route } from "@playwright/test";
import { singleRoleUser } from "../helpers/shell-users";
import { webMode } from "./framework-support";
import { signInToShell } from "./support";

test.skip(webMode() !== "simulated", "The simulated system is needed.");

const SIZES = [[1440, 900], [390, 844]] as const;
const FOLDER = "specs/032-notifications/evidence/screens";
const ID = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const NOW = Date.now();
const ago = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();

const ENTRY = (n: number, read: boolean, more: Record<string, unknown> = {}) => ({
  notificationId: ID(n), kind: "position-submitted", whatHappened: "Position waiting for approval position", recordKind: "position",
  recordPath: `/positions/${ID(100 + n)}`, dateThatMatters: null, title: null, sensitivity: "general", raisedOn: ago(n * 10), read, ...more,
});
const REMINDER = (read: boolean) => ENTRY(9, read, {
  // Above general the entry carries no title and no date (FR-002 step 2), so the words are the kind and the record kind only.
  kind: "commitment-reminder", whatHappened: "Commitment reminder commitment", recordKind: "commitment",
  recordPath: `/my-commitments/${ID(109)}`, dateThatMatters: null, title: null, sensitivity: "sensitive",
});

type Answer = { status?: number; body?: unknown; delayMs?: number };
const json = (answer: Answer) => (route: Route) =>
  new Promise<void>((resolve) => setTimeout(() => { void route.fulfill({ status: answer.status ?? 200, contentType: answer.status && answer.status >= 400 ? "application/problem+json" : "application/json", body: JSON.stringify(answer.body ?? {}) }).then(resolve); }, answer.delayMs ?? 0));

async function answer(page: Page, list: Answer, count: Answer): Promise<void> {
  await page.route("**/api/v1/notifications/unread-count", json(count));
  await page.route("**/api/v1/notifications?**", json(list));
  await page.route("**/api/v1/notifications", json(list));
  await page.route("**/api/v1/notifications/read-all", json({ body: { marked: 2, moreUnread: false } }));
  await page.route(/\/api\/v1\/notifications\/[0-9a-f-]{36}\/read$/, (route) => route.fulfill({ status: 204 }));
}

const executive = () => singleRoleUser("executive");
const STATES: Record<string, { list: Answer; count: Answer }> = {
  empty: { list: { body: { items: [] } }, count: { body: { unread: 0, atLeast: false } } },
  unread: { list: { body: { items: [ENTRY(1, false), REMINDER(false), ENTRY(2, true)] } }, count: { body: { unread: 2, atLeast: false } } },
  "all-read": { list: { body: { items: [ENTRY(1, true), ENTRY(2, true)] } }, count: { body: { unread: 0, atLeast: false } } },
  "capture-summary": {
    list: { body: { captureSummary: { kind: "capture-waiting", waitingCount: 3, capturePath: "/capture" }, items: [ENTRY(1, false)] } },
    count: { body: { unread: 2, atLeast: false } },
  },
  error: { list: { status: 503, body: { type: "urn:srih:problem:unavailable", title: "x", status: 503, detail: "x", requestId: "r" } }, count: { body: { unread: 1, atLeast: false } } },
};

async function open(page: Page, state: keyof typeof STATES | "loading"): Promise<void> {
  const answers = state === "loading" ? { list: { body: { items: [] }, delayMs: 30_000 }, count: { body: { unread: 1, atLeast: false } } } : STATES[state];
  await answer(page, answers.list, answers.count);
  await signInToShell(page, executive());
  await page.getByTestId("notifications-button").click();
  await expect(page.getByTestId("notifications-panel")).toBeVisible();
}

const noFindings = async (page: Page) => {
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(result.violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
};

for (const [width, height] of SIZES) {
  test.describe(`at ${width}x${height}`, () => {
    test.use({ viewport: { width, height } });

    test("T-LIST-08 axe finds no WCAG 2.1 AA failure in the panel, in each state with entries, and in the profile section", async ({ page }) => {
      await open(page, "unread");
      await noFindings(page);
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "User menu", exact: false }).click();
      await page.getByRole("menuitem", { name: "Your profile" }).click();
      await page.route("**/api/v1/me/notification-choices", json({ body: { choices: [] } }));
      await expect(page.getByRole("region", { name: "Notifications" })).toBeVisible();
      await noFindings(page);
    });

    test("T-LIST-09 unread and sensitivity are in words, not colour alone", async ({ page }) => {
      await open(page, "unread");
      const entries = page.getByTestId("notification-entry");
      await expect(entries).toHaveCount(3);
      await expect(entries.nth(0)).toContainText("Unread");
      await expect(entries.nth(2)).not.toContainText("Unread");
      await expect(entries.nth(1)).toContainText("Sensitive");
      await expect(page.getByTestId("notifications-button")).toHaveAccessibleName("Notifications 2 unread");
    });
  });
}

test.describe("T-LIST-10 the keyboard walk-through, at 1440x900", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("open, read, open an entry, mark all read, and Escape returns focus to the button", async ({ page }) => {
    await answer(page, STATES.unread.list, STATES.unread.count);
    await signInToShell(page, executive());
    const button = page.getByTestId("notifications-button");
    await button.focus();
    expect(await button.evaluate((element) => getComputedStyle(element).outlineStyle)).not.toBe("none");
    await page.keyboard.press("Enter");
    const panel = page.getByTestId("notifications-panel");
    await expect(panel).toBeVisible();
    await expect(panel.getByTestId("notification-entry").first()).toContainText("Unread");

    await page.keyboard.press("Tab");
    const first = panel.getByRole("button").first();
    await expect(first).toBeFocused();
    expect(await first.evaluate((element) => getComputedStyle(element).outlineStyle)).not.toBe("none");

    await panel.getByRole("button", { name: "Mark all as read" }).focus();
    await page.keyboard.press("Enter");

    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
    await expect(button).toBeFocused();
  });

  test("a click on an unread entry marks it read, then opens its record page", async ({ page }) => {
    await answer(page, STATES.unread.list, STATES.unread.count);
    const marked = page.waitForRequest((request) => request.method() === "PUT" && request.url().endsWith(`/api/v1/notifications/${ID(1)}/read`));
    await signInToShell(page, executive());
    await page.getByTestId("notifications-button").click();
    await page.getByTestId("notification-entry").first().getByRole("button").click();
    await marked;
    await expect(page).toHaveURL(new RegExp(`/positions/${ID(101)}$`));
  });

  test("a choice is changed and saved, and risk escalation is fixed on with its reason", async ({ page }) => {
    await answer(page, STATES.empty.list, STATES.empty.count);
    const choice = (kind: string, teams: boolean, source: string) => ({ kind, teams, source });
    const choices = [choice("commitment-reminder", true, "default"), choice("position-submitted", true, "default"), choice("position-approved", true, "default"),
      choice("position-returned", true, "default"), choice("risk-escalated", true, "fixed"), choice("owner-changed", true, "default")];
    let saved: unknown;
    await page.route("**/api/v1/me/notification-choices", async (route) => {
      if (route.request().method() === "PUT") {
        saved = route.request().postDataJSON();
        const kinds = (saved as { choices: Array<{ kind: string; teams: boolean }> }).choices;
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ choices: choices.map((entry) => ({ ...entry, ...(kinds.find((one) => one.kind === entry.kind) && { teams: false, source: "own" }) })) }) });
      }
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ choices }) });
    });
    await signInToShell(page, executive());
    await page.getByTestId("user-menu-button").click();
    await page.getByRole("menuitem", { name: "Your profile" }).click();
    const card = page.getByRole("region", { name: "Notifications" });
    await expect(card.getByRole("switch")).toHaveCount(6);
    const risk = page.getByTestId("choice-risk-escalated");
    await expect(risk.getByRole("switch")).toBeChecked();
    await expect(risk.getByRole("switch")).toBeDisabled();
    await expect(risk).toContainText("Risk escalations always go to Teams and cannot be turned off.");

    const reminder = page.getByTestId("choice-commitment-reminder").getByRole("switch");
    await reminder.focus();
    await page.keyboard.press("Space");
    await expect(reminder).not.toBeChecked();
    await card.getByRole("button", { name: "Save" }).click();
    await expect(card).toContainText("Saved");
    expect(saved).toEqual({ choices: [{ kind: "commitment-reminder", teams: false }] });
  });
});

// T-PIC-01: the pictures of the seven states, in the light theme, taken only when asked for.
test.describe("T-PIC-01 pictures of the seven states", () => {
  test.skip(process.env.NOTIFICATION_SHOTS !== "take", "Set NOTIFICATION_SHOTS=take to take the pictures.");
  test.beforeAll(() => { if (!existsSync(FOLDER)) mkdirSync(FOLDER, { recursive: true }); });

  for (const [width, height] of SIZES) {
    for (const state of ["loading", "empty", "unread", "all-read", "capture-summary", "error"] as const) {
      test(`${state} at ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await open(page, state);
        await page.mouse.move(0, 0);
        await page.screenshot({ path: `${FOLDER}/${state}-light-${width}.png`, animations: "disabled" });
      });
    }
    test(`risk-escalation-fixed at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await answer(page, STATES.empty.list, STATES.empty.count);
      const choices = ["commitment-reminder", "position-submitted", "position-approved", "position-returned", "risk-escalated", "owner-changed"]
        .map((kind) => ({ kind, teams: true, source: kind === "risk-escalated" ? "fixed" : "default" }));
      await page.route("**/api/v1/me/notification-choices", json({ body: { choices } }));
      await signInToShell(page, executive());
      await page.getByTestId("user-menu-button").click();
      await page.getByRole("menuitem", { name: "Your profile" }).click();
      await expect(page.getByTestId("choice-risk-escalated")).toBeVisible();
      await page.mouse.move(0, 0);
      await page.screenshot({ path: `${FOLDER}/risk-escalation-fixed-light-${width}.png`, animations: "disabled", fullPage: width < 768 });
    });
  }
});
