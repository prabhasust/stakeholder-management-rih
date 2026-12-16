// F-022 T076 to T084 (T-PIC-01; P21; NFR-002, NFR-UX-01): one picture of each named state of each F-022 screen, at each viewport (1440, 1024, 390) in the light theme
// and at 1440 and 390 in the dark and contrast themes, signed in as the seeded user the pack names for that state. One test for each screen (`S1 pictures` to
// `S9 pictures`), run in this order. A test fails when a picture is not produced, a named state cannot be reached (it says which), or the page shows an error
// instead of the state. Every state's data comes from the pack's layout and answer key, never from a hand-made record. Pictures are written to
// `specs/022-issues-positions-and-message/evidence/screenshots/`.
// NOT RUN in the build session: the started system stops at the GEN-034 review record, which a person writes (implementation-notes.md). So no picture exists
// and the T085 comparison is not done. States whose data the pack does not hold fail with "state not reachable" and name what is missing: that is the T085 list.
import { mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { applyTokens } from "../../apps/web/src/shared/theme/apply-tokens";
import { actionEntries, laidIssue, messageLayout } from "../support/issue-doors";
import { laidPosition } from "../support/position-doors";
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

const unreachable = (what: string): never => { throw new Error(`state not reachable: ${what}`); };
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
  { id: "s2-proposed-position", user: owner, open: () => unreachable("an issue linked only to a position that has a Draft (the pack's issue and the key's state-of-play case)") },
  { id: "s2-masked-state-of-play", user: owner, open: () => unreachable("an issue read with access.hiddenFields set through the pack's settings case") },
];
const S3: State[] = [
  { id: "s3-new-empty", user: owner, open: at(() => "/issues/new", "issue-form") },
  { id: "s3-edit", user: owner, open: at(() => `/issues/${laidIssue("ML-101").id}/edit`, "issue-form") },
  { id: "s3-required-missing", user: owner, open: async (page) => { await at(() => "/issues/new", "issue-form")(page); await page.getByRole("button", { name: /save|create/i }).click(); await shown(page, "issue-form"); } },
  { id: "s3-conflict-412", user: owner, open: () => unreachable("a second editor's change held between load and save (needs a request intercept per the key's conflict case)") },
];
const S4: State[] = [
  { id: "s4-open", user: owner, open: async (page) => { await at(() => `/issues/${laidIssue("ML-101").id}`, "issue-page")(page); await page.getByRole("button", { name: "More actions" }).click(); await page.getByRole("menuitem", { name: /link a person/i }).click(); await shown(page, "issue-link-dialog"); } },
  { id: "s4-large-meeting", user: owner, open: () => unreachable("the issue raised from the large meeting (more than nine people) opened in the link dialog") },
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
  { id: "s6-returned-with-comment", user: owner, open: () => unreachable("the position whose version was returned with a comment (key case; owner)") },
  { id: "s6-retired", user: owner, open: positionPage("ML-207") },
  { id: "s6-discarded", user: owner, open: positionPage("ML-206") },
  { id: "s6-blocked-with-offer", user: () => ids().lead, open: positionPage("ML-203") },
  { id: "s6-blocked-without-offer", user: () => ids().engagerGeneral, open: () => unreachable("the key's change_in_progress case for a user without the discard offer") },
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
const S7: State[] = [
  { id: "s7-new-blank", user: owner, open: editor("ML-208") },
  { id: "s7-editing-draft", user: owner, open: editor("ML-204") },
  { id: "s7-required-missing", user: owner, open: editor("ML-204", async (page) => { await page.getByLabel("Wording").fill(""); await page.getByRole("button", { name: /save draft/i }).click(); }) },
  { id: "s7-saving", user: owner, open: () => unreachable("the saving state (a held reply on the save call)") },
  { id: "s7-version-locked", user: owner, open: () => unreachable("the key's version_locked case shown in the editor") },
  { id: "s7-content-changed", user: owner, open: () => unreachable("the key's content_changed case shown in the editor") },
];
const decision = (caseId: string, user: () => string, button: RegExp): State["open"] => async (page) => {
  await positionPage(caseId, user)(page);
  await page.getByRole("button", { name: button }).first().click();
  await shown(page, "decision-dialog");
};
const S8: State[] = [
  { id: "s8-approve", user: () => ids().approverNamed, open: decision("ML-201", () => ids().approverNamed, /^approve$/i) },
  { id: "s8-return-no-comment", user: () => ids().approverNamed, open: decision("ML-201", () => ids().approverNamed, /^return$/i) },
  { id: "s8-return-to-draft", user: owner, open: decision("ML-201", owner, /return to draft/i) },
  { id: "s8-own-draft", user: () => actionEntries("approvePositionVersion").find((entry) => entry.action!.expected.reason === "own_draft")?.seededUser ?? unreachable("the key's own_draft case"), open: () => unreachable("the key's own_draft case") },
  { id: "s8-not-named-approver", user: () => actionEntries("approvePositionVersion").find((entry) => entry.action!.expected.reason === "not_named_approver")?.seededUser ?? unreachable("the key's not_named_approver case"), open: () => unreachable("the key's not_named_approver case") },
  { id: "s8-store-busy", user: () => ids().approverNamed, open: () => unreachable("the store busy or unavailable state (a failed reply on the approve call)") },
];
const S9: State[] = [
  { id: "s9-with-issues", user: owner, open: async (page) => { await moveTo(page, `/stakeholders/people/${laidIssue("ML-101").links[0].personId}`); await shown(page, "linked-issues"); } },
  { id: "s9-none", user: owner, open: () => unreachable("a person with no linked issues the user may open") },
  { id: "s9-masked", user: owner, open: () => unreachable("a person page with the issue state of play masked (hiddenFields case)") },
  { id: "s9-loading", user: owner, open: () => unreachable("the linked-records read held back") },
  { id: "s9-error", user: owner, open: () => unreachable("the linked-records read failed") },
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
