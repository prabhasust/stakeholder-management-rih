// F-022 T076 to T084 (T-PIC-01; P21; NFR-002, NFR-UX-01): one picture of each named state of each F-022 screen, at each viewport (1440, 1024, 390) in the light theme
// and at 1440 and 390 in the dark and contrast themes, signed in as the seeded user the pack names for that state. One test for each screen (`S1 pictures` to
// `S9 pictures`), run in this order. A test fails when a picture is not produced, a named state cannot be reached (it says which), or the page shows an error
// instead of the state. Every state's data comes from the pack's layout and answer key, never from a hand-made record. Pictures are written to
// `specs/022-issues-positions-and-message/evidence/screenshots/`.
// A state whose data the pack does not hold, or which a read-only picture run cannot reach without changing the data for the pictures after it, is reached
// by answering one call with the reply the answer key names (answerWith, changeReply). Each such state says so in a comment beside it and in the T085 table.
import { mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { applyTokens } from "../../apps/web/src/shared/theme/apply-tokens";
import { laidIssue, messageLayout } from "../support/issue-doors";
import { laidPosition } from "../support/position-doors";
import { APPROVAL_WORDS, REFUSAL_WORDS } from "../../apps/web/src/features/message-library/library-messages";
import { acceptPrivacyNoticeIfShown } from "./support";
import { moveTo, signInAsSeeded } from "./framework-support";

const OUT = "specs/022-issues-positions-and-message/evidence/screenshots";
const THEME = { light: "default", dark: "dark", contrast: "contrast" } as const;
type Theme = keyof typeof THEME;
const SIZES: Array<[number, number, Theme]> = [
  [1440, 900, "light"], [1024, 800, "light"], [390, 800, "light"], [1440, 900, "dark"], [390, 800, "dark"], [1440, 900, "contrast"], [390, 800, "contrast"],
];

interface State {
  /** File-name safe. */
  id: string;
  /** The seeded user (hub user id) the state is shown to. */
  user: () => string;
  /** Gets the page to the state; returns when it is showing. Throws `Unreachable` when the pack holds no data for it. */
  open: (page: Page) => Promise<void>;
}

const ids = () => messageLayout().userIds;
const owner = () => ids().owner;
const shown = async (page: Page, testId: string): Promise<void> => {
  await expect(page.getByTestId(testId).first()).toBeVisible({ timeout: 30_000 });
  // The screen's own part is on the page before its content has arrived: a loaded picture waits for the grey placeholders to go.
  // The loading state asks for the placeholders themselves, so it is not held back.
  if (testId !== "skeleton") await expect(page.getByTestId("skeleton")).toHaveCount(0, { timeout: 30_000 });
};
const noError = (page: Page) => expect(page.getByTestId("save-problem")).toHaveCount(0);

/** The page at a path, showing this part. */
const at = (path: () => string, testId: string): State["open"] => async (page) => { await moveTo(page, path()); await shown(page, testId); await noError(page); };
/** The same, with the reply of one door held back (loading), emptied or failed (error), as the F-050 and F-023 pictures do. */
// The list reads are asked with or without a query string, so a list route is a pattern that takes both.
const LIST_OF = (name: "issues" | "positions") => new RegExp(`/api/v1/${name}(\\?.*)?$`);
const withReply = (route: string | RegExp, how: "hold" | "empty" | "error", path: () => string, testId: string): State["open"] => async (page) => {
  await page.route(route, async (request) => {
    if (how === "hold") { await new Promise((resolve) => setTimeout(resolve, 60_000)); return request.continue(); }
    if (how === "error") return request.fulfill({ status: 503, contentType: "application/problem+json", body: JSON.stringify({ type: "urn:srih:problem:unavailable" }) });
    return request.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ items: [], total: 0 }) });
  });
  await page.goto(path());
  // A failed read shows the shared error panel (a role="alert" with no test id), not the screen's own part.
  if (how === "error") await expect(page.getByRole("alert").first()).toBeVisible({ timeout: 30_000 }); else await shown(page, testId);
};

/**
 * Answers the next call of one kind with a reply the hub gives in the named case of the answer key (a 409 `refused` with its reason, a 412,
 * a 503). Used where the state cannot be reached without changing the seeded data for the pictures after it (one started system serves
 * the whole run), or needs two users at once. The page is real; only the one reply is the key's.
 */
const answerWith = (route: string | RegExp, method: string, status: number, body: object, hold = false): ((page: Page) => Promise<void>) => async (page) => {
  await page.route(route, async (request) => {
    if (request.request().method() !== method) return request.fallback();
    if (hold) await new Promise((resolve) => setTimeout(resolve, 60_000));
    return request.fulfill({ status, contentType: "application/problem+json", body: JSON.stringify(body) });
  });
};
const refusedBecause = (reason: string, extra: object = {}) => ({ type: "urn:srih:problem:refused", reason, ...extra });
/** A real reply with one change, so the page is the user's own and only the named part differs (a masked field, no linked issue). */
const changeReply = (route: string | RegExp, change: (body: Record<string, unknown>) => void): ((page: Page) => Promise<void>) => async (page) => {
  await page.route(route, async (request) => {
    const reply = await request.fetch();
    const body = await reply.json() as Record<string, unknown>;
    change(body);
    await request.fulfill({ response: reply, json: body });
  });
};
const showsText = async (page: Page, text: string): Promise<void> => { await expect(page.getByText(text).first()).toBeVisible({ timeout: 30_000 }); };
const issueOf = (caseId: string) => laidIssue(caseId).id;
// The person page's lists (with its linked issues) come in the person's own read; `linked-records` is asked only when a role lens is chosen.
const PERSON_READ = new RegExp(`/api/v1/register/people/${laidIssue("ML-101").links[0].personId}(\\?.*)?$`);
/** Types the wording field and saves, so the editor has a change to send (an unchanged draft is closed without a call). */
const saveAChange = async (page: Page): Promise<void> => {
  await page.getByTestId("version-editor").getByLabel("Wording").fill("Synthetic wording changed for the picture.");
  await page.getByRole("button", { name: APPROVAL_WORDS.saveDraft }).click();
};

const S1: State[] = [
  { id: "s1-loaded", user: owner, open: at(() => "/issues", "issue-list") },
  { id: "s1-loading", user: owner, open: withReply(LIST_OF("issues"), "hold", () => "/issues", "skeleton") },
  { id: "s1-empty", user: owner, open: withReply(LIST_OF("issues"), "empty", () => "/issues", "issue-list") },
  { id: "s1-error", user: owner, open: withReply(LIST_OF("issues"), "error", () => "/issues", "issue-list") },
  { id: "s1-closed", user: owner, open: at(() => `/issues?status=closed`, "issue-list") },
  { id: "s1-no-match", user: owner, open: at(() => `/issues?q=zzzz-no-such-issue`, "issue-list") },
];
const S2: State[] = [
  { id: "s2-open", user: owner, open: at(() => `/issues/${laidIssue("ML-101").id}`, "issue-page") },
  { id: "s2-closed", user: owner, open: at(() => `/issues/${messageLayout().issues.find((issue) => issue.status === "closed")!.id}`, "issue-page") },
  { id: "s2-loading", user: owner, open: withReply(`**/api/v1/issues/${laidIssue("ML-101").id}*`, "hold", () => `/issues/${laidIssue("ML-101").id}`, "skeleton") },
  { id: "s2-error", user: owner, open: withReply(`**/api/v1/issues/${laidIssue("ML-101").id}*`, "error", () => `/issues/${laidIssue("ML-101").id}`, "issue-page") },
  { id: "s2-not-found", user: owner, open: at(() => "/issues/00000000-0000-4000-8000-000000000000", "record-not-found") },
  // ML-101 is linked only to ML-202, a position that has a Draft and no approved version: its row says "No approved version yet".
  { id: "s2-proposed-position", user: owner, open: async (page) => { await at(() => `/issues/${issueOf("ML-101")}`, "issue-positions")(page); await showsText(page, "No approved version yet"); } },
  // The hidden-field setting is a hub setting a person changes; the picture takes the page's own reply with the one field masked (null), as the door sends it.
  { id: "s2-masked-state-of-play", user: owner, open: async (page) => {
    await changeReply(new RegExp(`/api/v1/issues/${issueOf("ML-101")}(\\?.*)?$`), (body) => { body.stateOfPlay = null; })(page);
    await at(() => `/issues/${issueOf("ML-101")}`, "issue-page")(page);
  } },
];
const S3: State[] = [
  { id: "s3-new-empty", user: owner, open: at(() => "/issues/new", "issue-form") },
  { id: "s3-edit", user: owner, open: at(() => `/issues/${laidIssue("ML-101").id}/edit`, "issue-form") },
  { id: "s3-required-missing", user: owner, open: async (page) => { await at(() => "/issues/new", "issue-form")(page); await page.getByRole("button", { name: "Save", exact: true }).click(); await showsText(page, "Enter a title."); } },
  // A second editor's change between load and save: the save is answered 412, as the key's conflict case is.
  { id: "s3-conflict-412", user: owner, open: async (page) => {
    await answerWith(new RegExp(`/api/v1/issues/${issueOf("ML-101")}$`), "PATCH", 412, { type: "urn:srih:problem:conflict" })(page);
    await at(() => `/issues/${issueOf("ML-101")}/edit`, "issue-form")(page);
    await page.getByLabel("Title").first().fill("Timing of connection works (edited)");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await showsText(page, "Someone changed this first. Nothing was changed.");
  } },
];
const S4: State[] = [
  { id: "s4-open", user: owner, open: async (page) => { await at(() => `/issues/${laidIssue("ML-101").id}`, "issue-page")(page); await page.getByRole("button", { name: "More actions" }).click(); await page.getByRole("menuitem", { name: /link a person/i }).click(); await shown(page, "issue-link-dialog"); } },
  // The pack's large meeting (INT-L, 11 people) raises a new issue: the form lists every attendee to link (B9, R-19). No seeded issue is raised from it.
  { id: "s4-large-meeting", user: owner, open: at(() => `/issues/new?interaction=${messageLayout().interactions.find((meeting) => meeting.key === "INT-L")!.id}`, "issue-prefill-people") },
];
const S5: State[] = [
  { id: "s5-loaded", user: owner, open: at(() => "/positions", "library") },
  { id: "s5-loading", user: owner, open: withReply(LIST_OF("positions"), "hold", () => "/positions", "skeleton") },
  { id: "s5-empty", user: owner, open: withReply(LIST_OF("positions"), "empty", () => "/positions", "library") },
  { id: "s5-error", user: owner, open: withReply(LIST_OF("positions"), "error", () => "/positions", "library") },
  { id: "s5-no-match", user: owner, open: at(() => "/positions?q=zzzz-no-such-position", "library") },
  { id: "s5-markers", user: owner, open: at(() => "/positions", "open-version-marker") },
  { id: "s5-review-overdue", user: owner, open: at(() => "/positions", "review-overdue") },
  { id: "s5-discarded-filter", user: owner, open: at(() => "/positions?status=discarded", "library") },
];
const positionPage = (caseId: string, user: () => string = owner): State["open"] => at(() => `/positions/${laidPosition(caseId).id}`, "position-page");
const S6: State[] = [
  { id: "s6-approved", user: owner, open: positionPage("ML-208") },
  { id: "s6-approved-with-draft", user: owner, open: positionPage("ML-203") },
  { id: "s6-in-review", user: owner, open: positionPage("ML-201") },
  { id: "s6-never-approved-draft", user: owner, open: positionPage("ML-204") },
  // ML-204's Draft was returned by its named approver with a comment; the owner reads it.
  { id: "s6-returned-with-comment", user: owner, open: at(() => `/positions/${laidPosition("ML-204").id}`, "return-comment") },
  { id: "s6-retired", user: owner, open: positionPage("ML-207") },
  { id: "s6-discarded", user: owner, open: positionPage("ML-206") },
  // The same refusal as below, answered the way the key does for a user who may set the Draft aside: `discardPossible` is true, so the
  // screen adds the offer after the message. (The page alone, which this state showed before, was not the blocked state.)
  { id: "s6-blocked-with-offer", user: () => ids().lead, open: async (page) => {
    await answerWith(/\/api\/v1\/positions\/[0-9a-f-]{36}\/versions$/, "POST", 409, refusedBecause("change_in_progress", { discardPossible: true }))(page);
    await positionPage("ML-203")(page);
    await page.getByRole("button", { name: APPROVAL_WORDS.newVersion }).click();
    await shown(page, "version-editor");
    await saveAChange(page);
    await showsText(page, REFUSAL_WORDS.change_in_progress);
  } },
  // The lead starts a new version on ML-203, which holds a Draft the lead cannot see: the store answers change_in_progress. The key's reply for a
  // user who may not set the Draft aside carries no `discardPossible`, so the picture answers that way.
  { id: "s6-blocked-without-offer", user: () => ids().lead, open: async (page) => {
    await answerWith(/\/api\/v1\/positions\/[0-9a-f-]{36}\/versions$/, "POST", 409, refusedBecause("change_in_progress"))(page);
    await positionPage("ML-203")(page);
    await page.getByRole("button", { name: APPROVAL_WORDS.newVersion }).click();
    await shown(page, "version-editor");
    await saveAChange(page);
    await showsText(page, REFUSAL_WORDS.change_in_progress);
  } },
  { id: "s6-loading", user: owner, open: withReply(`**/api/v1/positions/${laidPosition("ML-208").id}*`, "hold", () => `/positions/${laidPosition("ML-208").id}`, "skeleton") },
  { id: "s6-error", user: owner, open: withReply(`**/api/v1/positions/${laidPosition("ML-208").id}*`, "error", () => `/positions/${laidPosition("ML-208").id}`, "position-page") },
  { id: "s6-not-found", user: owner, open: at(() => "/positions/00000000-0000-4000-8000-000000000000", "record-not-found") },
  { id: "s6-approved-mark", user: owner, open: at(() => `/positions/${laidPosition("ML-208").id}`, "approved-mark") },
];
const editor = (caseId: string, then?: (page: Page) => Promise<void>): State["open"] => async (page) => {
  await positionPage(caseId)(page);
  await page.getByRole("button", { name: /edit draft|new version/i }).click();
  await shown(page, "version-editor");
  await then?.(page);
};
const VERSION_CALL = /\/api\/v1\/positions\/[0-9a-f-]{36}\/versions\/[0-9a-f-]{36}$/;
const S7: State[] = [
  { id: "s7-new-blank", user: owner, open: editor("ML-208") },
  { id: "s7-editing-draft", user: owner, open: editor("ML-204") },
  { id: "s7-required-missing", user: owner, open: editor("ML-204", async (page) => {
    await page.getByTestId("version-editor").getByLabel("Wording").fill(""); await page.getByRole("button", { name: APPROVAL_WORDS.saveDraft }).click(); await showsText(page, APPROVAL_WORDS.wordingRequired);
  }) },
  // The save call of the version in the editor, answered as the key's cases are (or held, for the saving state).
  { id: "s7-saving", user: owner, open: async (page) => {
    await answerWith(VERSION_CALL, "PATCH", 503, { type: "urn:srih:problem:unavailable" }, true)(page);
    await editor("ML-204", async (editing) => { await saveAChange(editing); await showsText(editing, APPROVAL_WORDS.working); })(page);
  } },
  { id: "s7-version-locked", user: owner, open: async (page) => {
    await answerWith(VERSION_CALL, "PATCH", 409, refusedBecause("version_locked"))(page);
    await editor("ML-204", async (editing) => { await saveAChange(editing); await showsText(editing, REFUSAL_WORDS.version_locked); })(page);
  } },
  { id: "s7-content-changed", user: owner, open: async (page) => {
    await answerWith(VERSION_CALL, "PATCH", 409, refusedBecause("content_changed"))(page);
    await editor("ML-204", async (editing) => { await saveAChange(editing); await showsText(editing, REFUSAL_WORDS.content_changed); })(page);
  } },
];
const decision = (caseId: string, user: () => string, button: RegExp): State["open"] => async (page) => {
  await positionPage(caseId, user)(page);
  await page.getByRole("button", { name: button }).first().click();
  await shown(page, "decision-dialog");
};
const APPROVE_CALL = /\/api\/v1\/positions\/[0-9a-f-]{36}\/versions\/[0-9a-f-]{36}\/approve$/;
/** The named approver opens Approve on ML-201, confirms, and the approve call is answered with this reply; waits for the words it brings. */
const confirmedWith = (status: number, body: object, words: string): State["open"] => async (page) => {
  await answerWith(APPROVE_CALL, "POST", status, body)(page);
  await decision("ML-201", () => ids().approverNamed, /^approve$/i)(page);
  await page.getByTestId("decision-dialog").getByRole("button", { name: APPROVAL_WORDS.approveConfirm }).click();
  await showsText(page, words);
};
const S8: State[] = [
  { id: "s8-approve", user: () => ids().approverNamed, open: decision("ML-201", () => ids().approverNamed, /^approve$/i) },
  { id: "s8-return-no-comment", user: () => ids().approverNamed, open: decision("ML-201", () => ids().approverNamed, /^return$/i) },
  { id: "s8-return-to-draft", user: owner, open: decision("ML-201", owner, /return to draft/i) },
  // The screen never offers Approve to the users of these key cases (see f022-approval.spec.ts), so the picture is the named approver's own
  // dialog, confirmed, with the approve call answered as the key's case is. Nothing is approved, so ML-201 stays In review for the pictures after.
  { id: "s8-own-draft", user: () => ids().approverNamed, open: confirmedWith(409, refusedBecause("own_draft"), REFUSAL_WORDS.own_draft) },
  { id: "s8-not-named-approver", user: () => ids().approverNamed, open: confirmedWith(409, refusedBecause("not_named_approver"), REFUSAL_WORDS.not_named_approver) },
  { id: "s8-store-busy", user: () => ids().approverNamed, open: confirmedWith(503, { type: "urn:srih:problem:unavailable" }, "Try again") },
];
const personPath = () => `/stakeholders/people/${laidIssue("ML-101").links[0].personId}`;
const S9: State[] = [
  { id: "s9-with-issues", user: owner, open: async (page) => { await moveTo(page, personPath()); await shown(page, "linked-issues"); } },
  // The person's own page, with the linked-records reply changed in the one place the state is about, or held, or failed.
  { id: "s9-none", user: owner, open: async (page) => {
    await changeReply(PERSON_READ,(body) => { (body.linked as { issues: unknown[] }).issues = []; })(page);
    await moveTo(page, personPath()); await shown(page, "linked-issues"); await showsText(page, "No issues are linked.");
  } },
  { id: "s9-masked", user: owner, open: async (page) => {
    await changeReply(PERSON_READ,(body) => { for (const issue of (body.linked as { issues: Array<Record<string, unknown>> }).issues) issue.stateOfPlay = null; })(page);
    await moveTo(page, personPath()); await shown(page, "linked-issues");
  } },
  { id: "s9-loading", user: owner, open: async (page) => {
    await answerWith(PERSON_READ,"GET", 503, { type: "urn:srih:problem:unavailable" }, true)(page);
    await moveTo(page, personPath()); await shown(page, "skeleton");
  } },
  { id: "s9-error", user: owner, open: async (page) => {
    await answerWith(PERSON_READ,"GET", 503, { type: "urn:srih:problem:unavailable" })(page);
    await moveTo(page, personPath()); await expect(page.getByRole("alert").first()).toBeVisible({ timeout: 30_000 });
  } },
];

/** Signs in with the theme chosen, opens the state, waits for the loaded page, and writes the picture. */
async function shoot(page: Page, state: State, width: number, height: number, theme: Theme): Promise<void> {
  await page.setViewportSize({ width, height });
  await signInAsSeeded(page, state.user());
  await acceptPrivacyNoticeIfShown(page);
  await state.open(page);
  if (theme !== "light") await wearValueSet(page, theme);
  await page.screenshot({ path: `${OUT}/${state.id}-${width}-${theme}.png`, fullPage: true });
}

/** The app draws dark and contrast only inside a Teams tab (F-010 FR-028), so the picture applies the same values (as risk-screenshots.spec.ts does). */
async function wearValueSet(page: Page, set: "dark" | "contrast"): Promise<void> {
  const values: Record<string, string> = {};
  const collector = { style: { setProperty: (name: string, value: string) => { values[name] = value; } } };
  applyTokens(set, {}, collector as unknown as HTMLElement);
  await page.evaluate((properties) => {
    for (const [name, value] of Object.entries(properties)) document.documentElement.style.setProperty(name, value);
  }, values);
}

const SCREENS: Array<[string, State[]]> = [["S1", S1], ["S2", S2], ["S3", S3], ["S4", S4], ["S5", S5], ["S6", S6], ["S7", S7], ["S8", S8], ["S9", S9]];

// Not serial: one picture that cannot be taken must not stop the rest, so the failures that remain are the gap list.
test.beforeAll(() => { mkdirSync(OUT, { recursive: true }); });

// One test for each picture, each on a fresh page: a page that stays signed in has no sign-in button for the next picture, and one stuck
// picture would otherwise take the rest of the screen's pictures with it. A state that cannot be reached fails by name: that is the T085 gap list.
for (const [name, states] of SCREENS) {
  test(`${name} has states`, () => { expect(states.length).toBeGreaterThan(0); });
  for (const state of states) {
    for (const [width, height, theme] of SIZES) {
      test(`${name} pictures: ${state.id} at ${width} ${theme}`, async ({ page }) => {
        test.setTimeout(120_000);
        await shoot(page, state, width, height, theme);
      });
    }
  }
}
