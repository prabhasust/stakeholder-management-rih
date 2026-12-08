// F-051 T016: how the harder states of the screen list are reached in the running app (simulated mode): each sign-in
// message, the hub-unavailable and privacy-notice screens, and the register's dialogs. A reply the mocks cannot be
// asked for is produced in the browser with `page.route`; the screen itself is always the app's own. Test material only.
import { readFileSync } from "node:fs";
import { expect, type Page, type Route } from "@playwright/test";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { messageFor, type Situation } from "../../apps/web/src/features/sign-in/sign-in-messages";
import { PRIVACY_NOTICE_SEEN_KEY } from "../../apps/web/src/shared/shell/browser-marks";
import { SHELL_MESSAGES } from "../../apps/web/src/shared/shell/shell-messages";
import { moveTo, readerOf, seedRows } from "./framework-support";
import { chooseTeam } from "./register-support";
import { hubUser, noHubGroupUser, signInAs, signInButtonName } from "./support";

/** The two waits of the profile this run's web app was built with, in milliseconds (web-settings.ts). */
function waits(): { signInLimit: number; idleLimit: number } {
  const profile = JSON.parse(readFileSync(process.env.SRIH_PROFILE ?? "tests/fixtures/environment-profiles/simulated.json", "utf8")) as {
    signIn: { timeLimitSeconds: number }; session: { timeoutMinutes: number };
  };
  return { signInLimit: profile.signIn.timeLimitSeconds * 1000, idleLimit: profile.session.timeoutMinutes * 60_000 };
}

// ---- Sign-in -------------------------------------------------------------------------------------------------------

/**
 * Makes one of the app's own timers fire after `after` ms (never, when `after` is null) from the next page load on, so
 * a state that depends on a long wait is reached at once and stays put while it is checked.
 */
async function retime(page: Page, delay: number, after: number | null): Promise<void> {
  await page.addInitScript(([from, to]) => {
    const real = window.setTimeout.bind(window);
    window.setTimeout = ((handler: TimerHandler, ms?: number, ...rest: unknown[]) => {
      if (ms !== from) return real(handler, ms, ...rest);
      return to === null ? 0 : real(handler, to, ...rest);
    }) as typeof window.setTimeout;
  }, [delay, after] as const);
}

/**
 * Loads the sign-in page as a first visit would find it, starts a sign-in and waits for `words`. The sign-in library's
 * own keys go first: an account or a half-done sign-in left by an earlier visit would take another path.
 */
async function signInUntil(page: Page, words: string, start: () => Promise<void>): Promise<void> {
  await page.evaluate(() => Object.keys(window.sessionStorage).filter((key) => key.startsWith("msal.")).forEach((key) => window.sessionStorage.removeItem(key)));
  // The reload also applies the init scripts a situation added.
  await page.reload();
  await start();
  await expect(page.getByText(words, { exact: true })).toBeVisible();
}

/**
 * The identity service takes the app's first question of a sign-in and never answers, so the app waits on its sign-in
 * page. (Holding the page move itself would leave the browser mid-navigation, where nothing can be read.)
 */
const holdIdentityService = (page: Page) => page.route("**/.well-known/openid-configuration*", () => undefined);

/** Situations that end on the way to the identity service: there is no sign-in form to fill in. */
const BUTTON_ONLY: readonly Situation[] = ["cancelled", "slow_notice", "time_limit"];

const answerMe = (page: Page, handler: (route: Route) => unknown) => page.route("**/api/me", handler);
const problem = (status: number, type: string, headers: Record<string, string> = {}) => (route: Route) => route.fulfill({
  status, headers, contentType: "application/problem+json",
  body: JSON.stringify({ type: `urn:srih:problem:${type}`, title: "Refused for the screen list", status }),
});
const THROTTLED_SECONDS = 30;

/** What makes the app end a sign-in in each situation. `duplicate` and `guest_account` arrive as another one's reply. */
const CAUSE: Record<Situation, (page: Page) => Promise<unknown>> = {
  cancelled: (page) => page.route("**/oauth2/v2.0/authorize*", (route) => {
    const asked = new URL(route.request().url()).searchParams;
    return route.fulfill({ status: 302, headers: { location: `${asked.get("redirect_uri")}#error=access_denied&state=${encodeURIComponent(asked.get("state") ?? "")}` } });
  }),
  not_signed_in: (page) => answerMe(page, problem(401, "not_signed_in")),
  not_allowed: (page) => answerMe(page, problem(403, "not_allowed")),
  guest_account: (page) => answerMe(page, problem(403, "not_allowed")),
  down: (page) => answerMe(page, (route) => route.abort("connectionrefused")),
  identity_unavailable: (page) => answerMe(page, problem(503, "identity_unavailable")),
  throttled: (page) => answerMe(page, problem(429, "too_many_requests", { "Retry-After": String(THROTTLED_SECONDS) })),
  bad_data: (page) => answerMe(page, (route) => route.fulfill({ status: 200, contentType: "application/json", body: "[]" })),
  duplicate: (page) => answerMe(page, (route) => route.fulfill({ status: 200, contentType: "application/json", body: "[{},{}]" })),
  // No answer at all: the notice shows, and the time limit is switched off so the screen stays on it.
  slow_notice: async (page) => {
    await retime(page, waits().signInLimit, null);
    await holdIdentityService(page);
  },
  time_limit: async (page) => {
    await retime(page, waits().signInLimit, 200);
    await holdIdentityService(page);
  },
  session_timeout: (page) => retime(page, waits().idleLimit, 500),
  // F-018: a Teams tab whose host says no to every token. The message shows as soon as the tab opens.
  teams_failed: (page) => page.addInitScript(() => {
    let listener: (message: string) => void = () => {};
    (window as { nestedAppAuthBridge?: unknown }).nestedAppAuthBridge = {
      addEventListener: (_name: string, added: (message: string) => void) => { listener = added; },
      removeEventListener: () => {},
      postMessage: (text: string) => {
        const { method, requestId } = JSON.parse(text) as { method: string; requestId: string };
        listener(JSON.stringify(method === "GetInitContext"
          ? { requestId, success: true, initContext: { sdkName: "teams-sim", sdkVersion: "1" } }
          : { requestId, success: false, error: { status: "PERSISTENT_ERROR" } }));
      },
    };
  }),
};

/** The sign-in page showing the message of one situation. */
export async function openSignInMessage(page: Page, situation: Situation): Promise<void> {
  await CAUSE[situation](page);
  if (situation === "teams_failed") {
    await page.goto("/?host=teams");
    await expect(page.getByText(messageFor(situation), { exact: true })).toBeVisible();
    return;
  }
  const start = BUTTON_ONLY.includes(situation)
    ? () => page.getByRole("button", { name: signInButtonName }).click({ noWaitAfter: true })
    : () => signInAs(page, hubUser);
  await signInUntil(page, messageFor(situation, { retryAfterSeconds: THROTTLED_SECONDS }), start);
}

/** The real refusal of an account in no hub group (no reply is made up here). */
export async function openAccessRefused(page: Page): Promise<void> {
  await signInUntil(page, messageFor("not_allowed"), () => signInAs(page, noHubGroupUser));
}

// ---- The shell -----------------------------------------------------------------------------------------------------

/** The hub stops answering after sign-in: a focus more than a minute later replaces the shell (F-010 FR-012). */
export async function openHubUnavailable(page: Page): Promise<void> {
  // The clock must be the test's before the shell notes the time of the last answer, so the page is loaded again.
  await page.clock.install();
  await page.reload();
  await expect(page.getByTestId("hub-content")).toBeVisible();
  await page.route("**/api/me", (route) => route.abort("connectionrefused"));
  await page.clock.fastForward(61_000);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByText(SHELL_MESSAGES.hubUnavailable.text)).toBeVisible();
}

/** The notice as it shows on a browser that has not accepted it. */
export async function openPrivacyNotice(page: Page): Promise<void> {
  await page.evaluate((key) => window.localStorage.removeItem(key), PRIVACY_NOTICE_SEEN_KEY);
  await page.reload();
  await expect(page.getByTestId("privacy-notice")).toBeVisible();
}

export async function openMorePanel(page: Page): Promise<void> {
  // The panel exists at phone width only; a narrower width chosen by a spec is kept.
  if (page.viewportSize()!.width >= 768) await page.setViewportSize({ width: 375, height: 800 });
  await page.getByTestId("bottom-bar-more").click();
  await expect(page.getByTestId("more-panel")).toBeVisible();
}

export async function openUserMenu(page: Page): Promise<void> {
  await page.getByTestId("user-menu-button").click();
  await expect(page.getByRole("menuitemradio", { name: "Compact" })).toBeVisible();
}

export async function openCommandPalette(page: Page): Promise<void> {
  await expect(page.getByTestId("page-title")).toBeVisible();
  await page.keyboard.press("Control+k");
  await expect(page.getByTestId("command-palette-option").first()).toBeVisible();
}

// ---- Register ------------------------------------------------------------------------------------------------------

/** A seeded user holding exactly this role. */
export function userWithRole(role: string): string {
  const found = seededUsers().find((user) => user.roles.length === 1 && user.roles[0] === role);
  if (!found) throw new Error(`No seeded user holds only the role ${role}.`);
  return found.hubUserId;
}

type Row = Record<string, unknown>;
const mayOpen = (user: string, id: string) => readerOf(id, (candidate) => candidate.hubUserId === user) === user;
const openPeople = (user: string) => seedRows("contacts").filter((row) => row.srih_persontype !== "internal" && row.statecode !== 1 && mayOpen(user, String(row.contactid)));

export interface DialogCase { user: string; open: (page: Page) => Promise<void> }

/** Opens a record page and presses one of its actions; the dialog that opens writes nothing until confirmed. */
function actionDialog(path: string, button: string, dialog: string) {
  return async (page: Page): Promise<void> => {
    await moveTo(page, path);
    await page.getByRole("button", { name: button, exact: true }).click();
    await expect(page.getByTestId(dialog)).toBeVisible();
    // The owner picker opens in the page, low down: back to the top, where the SIMULATED DATA tag is.
    await page.evaluate(() => window.scrollTo(0, 0));
  };
}

export function archiveDialog(): DialogCase {
  const user = userWithRole("data_steward");
  // The last such person, so the record is not one another spec changes.
  const person = openPeople(user).at(-1)!;
  return { user, open: actionDialog(`/stakeholders/people/${String(person.contactid)}`, "Archive", "archive-confirm") };
}

export function confirmDialog(): DialogCase {
  const unverified = seedRows("contacts").filter((row) => row.srih_verified === false && row.statecode !== 1).map((row) => String(row.contactid));
  const user = ["data_steward", "se_lead"].map(userWithRole).find((candidate) => unverified.some((id) => mayOpen(candidate, id)))!;
  const id = unverified.find((candidate) => mayOpen(user, candidate))!;
  return { user, open: actionDialog(`/stakeholders/people/${id}`, "Confirm record", "confirm-record") };
}

export function moveDialog(): DialogCase {
  const branch = String(seedRows("accounts").find((row) => row.name === "Energy Policy Branch")!.accountid);
  const user = seededUsers().find((candidate) => (candidate.roles.includes("data_steward") || candidate.roles.includes("se_lead")) && mayOpen(candidate.hubUserId, branch))!.hubUserId;
  return { user, open: actionDialog(`/stakeholders/organisations/${branch}`, "Move", "move-dialog") };
}

export function ownerPickerDialog(): DialogCase {
  const user = userWithRole("se_lead");
  const person = openPeople(user)[0];
  return { user, open: actionDialog(`/stakeholders/people/${String(person.contactid)}`, "Change primary owner", "owner-picker") };
}

/** F-014's case REG-5-1: saving a person whose work email is already in the hub warns before it saves. */
export function duplicateWarningDialog(): DialogCase {
  interface Entry { caseId: string; seededUser: string; duplicate?: { matches: Array<{ id: string }> } }
  const entries = (JSON.parse(readFileSync("data/synthetic/answer-key/register-answer-key.json", "utf8")) as { entries: Entry[] }).entries;
  const entry = entries.find((candidate) => candidate.caseId === "REG-5-1" && (candidate.duplicate?.matches.length ?? 0) > 0)!;
  const like: Row = seedRows("contacts").find((row) => row.contactid === entry.duplicate!.matches[0].id)!;
  return {
    user: entry.seededUser,
    open: async (page) => {
      await moveTo(page, "/stakeholders/people/new");
      const form = page.getByTestId("person-form");
      await form.getByLabel("Given name").fill(String(like.firstname));
      await form.getByLabel(/^Family name/).fill(String(like.lastname));
      await form.getByLabel(/^Organisation/).selectOption(String(like._parentcustomerid_value));
      await form.getByLabel("Work email").fill(String(like.emailaddress1));
      await chooseTeam(form, entry.seededUser);
      await form.getByRole("button", { name: "Save", exact: true }).click();
      await expect(page.getByTestId("duplicate-warning")).toBeVisible();
      // The warning sits under the form: back to the top, where the SIMULATED DATA tag is.
      await page.evaluate(() => window.scrollTo(0, 0));
    },
  };
}
