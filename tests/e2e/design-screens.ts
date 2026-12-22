// T003 (F-050 FR-042, FR-046, SC-014) and F-051 T016 (TS-14; FR-044, FR-056): the list of every screen and state the
// design system themes. One entry per state: its row of the "Screens" table in F-051's plan.md, who signs in, and how
// the app is brought to it. The screenshot, accessibility, brand-switch and density specs all read this one list, so a
// screen added here is photographed, scanned and brand-checked with no other change.
// tests/unit/design-screen-list.test.ts fails when a row or a named state of the table has no entry.
import { readFileSync } from "node:fs";
import { expect, type Locator, type Page } from "@playwright/test";
import type { Situation } from "../../apps/web/src/shared/situation";
import { NAVIGATION_CATALOGUE } from "../../packages/navigation-catalogue";
import { FIXED_VIEWERS } from "../../data/synthetic/reports-answer-key";
import { pageIds, userWithMostRecords } from "../helpers/framework-key";
import { keyPersonTimelines, keyTimelines } from "../support/interaction-doors";
import { laidIssue, messageLayout } from "../support/issue-doors";
import { laidPosition } from "../support/position-doors";
import { keyRemovalCases, openedSourceCase } from "../support/interaction-writes";
import {
  archiveDialog, confirmDialog, duplicateWarningDialog, moveDialog, openAccessRefused, openCommandPalette,
  openHubUnavailable, openMorePanel, openPrivacyNotice, openSignInMessage, openUserMenu, ownerPickerDialog, userWithRole,
  openEditForm, openEditFormWithError, openFormWithErrors, openHistory, openHistoryEmpty, openHistoryError, openHistoryNoMatch,
  openLogFormRefused, openMissingInteraction, openRemoveConfirmation, openRemovedListEmpty, openSourcePanel,
  openStakeholderPanel, openStakeholdersEmpty, openStakeholdersError, openStakeholdersLoading, openStakeholdersNoMatch,
  type DialogCase,
} from "./design-screen-states";
import { userOf } from "./capture-support";
import { moveTo, signInAsSeeded } from "./framework-support";
import { RISK_DIALOGS } from "./risk-screen-list";
import { packRisk, riskPack } from "./risk-support";
import { acceptPrivacyNoticeIfShown, signInButtonName } from "./support";
import { ADMIN_STATES, userOfState } from "./admin-screen-states";

/** The three value sets of the token package; the shell picks one from the Teams `theme` value. */
export const VALUE_SETS = ["light", "dark", "contrast"] as const;
export type ValueSet = (typeof VALUE_SETS)[number];

/** The theme value of the address that makes the shell use a value set (F-010 FR-028). */
const THEME_OF_SET: Record<ValueSet, string> = { light: "default", dark: "dark", contrast: "contrast" };

export interface DesignScreen {
  /** File-name safe, unique: it names the screenshot file. */
  id: string;
  /** The row of the "Screens" table in F-051's plan.md. */
  row: number;
  /** The states of that row this entry shows (a record page shows several sections at once). */
  states: readonly string[];
  /** Which merged feature owns the screen, for the evidence list. */
  feature: "F-004" | "F-010" | "F-013" | "F-014" | "F-016" | "F-018" | "F-022" | "F-023" | "F-027" | "F-028" | "F-034" | "F-050";
  /** A seeded user id (register answer key) who signs in, or null for a screen that shows before sign-in. */
  user: string | null;
  /** Gets the page to the screen, after sign-in. Returns when the screen is showing. */
  open: (page: Page) => Promise<void>;
  /** True when something covers or replaces the header's user menu, so a spec cannot choose from it here. */
  userMenuCovered?: boolean;
  /** True when every control of the screen is switched off while it waits, so the keyboard has nowhere to go. */
  nothingToFocus?: boolean;
  /** True when the screen is the wait itself: its loading bars never go, so no spec waits for them to. */
  staysLoading?: boolean;
  /** Opening the screen drives the browser clock, so a caller must not fix the time first. */
  ownClock?: boolean;
  /** What to do once the SIMULATED DATA tag has been seen, when the part to look at is further down the page. */
  thenScroll?: (page: Page) => Promise<void>;
}

interface RegisterKeyEntry { caseId: string; seededUser: string; tree?: { focus: string } }

/** The seeded user and the organisation of F-014's tree case REG-1-1: an engager who can open a small tree. */
function registerCase(): { user: string; organisation: string } {
  const entries = (JSON.parse(readFileSync("data/synthetic/answer-key/register-answer-key.json", "utf8")) as { entries: RegisterKeyEntry[] }).entries;
  const entry = entries.find((candidate) => candidate.caseId === "REG-1-1" && candidate.tree)!;
  return { user: entry.seededUser, organisation: entry.tree!.focus };
}

const { user: REGISTER_USER, organisation: REGISTER_ORGANISATION } = registerCase();

interface RecordCase { caseId: string; seededUser: string; record?: { id: string; found?: boolean } }

/** A record the answer key says its seeded user can open: a person (a contact in the records seed) or an organisation. */
function openableRecord(kind: "person" | "organisation"): { user: string; id: string } {
  const contacts = new Set(
    (JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<{ itemId: string; mockSeedForm: Record<string, unknown> }> })
      .records.filter((row) => !row.itemId.startsWith("FAULT-") && row.mockSeedForm["@srih.entitySet"] === "contacts")
      .map((row) => String(row.mockSeedForm.contactid)),
  );
  const entries = (JSON.parse(readFileSync("data/synthetic/answer-key/register-answer-key.json", "utf8")) as { entries: RecordCase[] }).entries;
  const found = entries.find((entry) => entry.record?.found === true && contacts.has(entry.record.id) === (kind === "person"))!;
  return { user: found.seededUser, id: found.record!.id };
}

const PERSON = openableRecord("person");
const ORGANISATION = openableRecord("organisation");
const ISSUE = { user: userWithMostRecords("issue").user, id: pageIds(userWithMostRecords("issue"), 1)[0] };

// A picture is of the finished page, not a speed check (WVR-PERF-01): the local stakeholder list can take about 6 s
// while its three filter-option reads run beside it, so the list helpers wait up to 15 s for the first record.
const LIST_WAIT = { timeout: 15_000 };

/** Opens the stakeholder list and returns when its records are showing. */
async function openStakeholders(page: Page): Promise<void> {
  await moveTo(page, "/stakeholders");
  const list = page.getByTestId("stakeholder-list");
  await expect(list.locator("[data-stakeholder-id]").first()).toBeVisible(LIST_WAIT);
}

const cardView = (path: string) => async (page: Page): Promise<void> => {
  await moveTo(page, path);
  await page.getByTestId("view-toggle").getByRole("button", { name: "Cards", exact: true }).click();
  await expect(page.getByTestId("stakeholder-list").locator("[data-stakeholder-id]").first()).toBeVisible(LIST_WAIT);
};

async function openPersonPage(page: Page): Promise<void> {
  await moveTo(page, `/stakeholders/people/${PERSON.id}`);
  await expect(page.getByTestId("person-page")).toBeVisible();
}

const personTab = (tab: string, shown: string) => async (page: Page): Promise<void> => {
  await openPersonPage(page);
  await page.getByRole("tab", { name: tab, exact: true }).click();
  await expect(page.getByTestId(shown)).toBeVisible();
  // Pressing a tab scrolls a narrow window down to it: back to the top, where the SIMULATED DATA tag is.
  await page.evaluate(() => window.scrollTo(0, 0));
};

const shellPage = (path: string, ready: string) => async (page: Page): Promise<void> => {
  await moveTo(page, path);
  await expect(page.getByTestId(ready)).toBeVisible();
};

/** F-050's own screens stay first and in order, because its specs pick them by position. */
const F050_ENTRIES: readonly DesignScreen[] = [
  // F-010 shell: sign-in, the hub, and the pages the shell answers with.
  { id: "shell-sign-in", row: 1, states: ["first visit"], feature: "F-010", user: null, open: async (page) => { await expect(page.getByRole("button", { name: signInButtonName })).toBeVisible(); } },
  { id: "shell-home", row: 3, states: ["home"], feature: "F-010", user: REGISTER_USER, open: shellPage("/", "hub-content") },
  { id: "shell-cannot-open", row: 5, states: ["refused"], feature: "F-010", user: REGISTER_USER, open: async (page) => { await moveTo(page, "/admin"); await expect(page.getByTestId("page-area")).toContainText(/can.t open/i); } },
  { id: "shell-cannot-find", row: 4, states: ["not found"], feature: "F-010", user: REGISTER_USER, open: async (page) => { await moveTo(page, "/no-such-page"); await expect(page.getByTestId("page-area")).toContainText(/can.t find/i); } },
  // F-013 framework proving screens.
  { id: "framework-list", row: 24, states: ["list"], feature: "F-013", user: REGISTER_USER, open: async (page) => { await moveTo(page, "/framework/records/issue"); await expect(page.getByTestId("page-area")).toBeVisible(); await expect(page.getByTestId("page-title")).toBeVisible(); } },
  { id: "framework-organisation-page", row: 24, states: ["page"], feature: "F-013", user: REGISTER_USER, open: async (page) => { await moveTo(page, `/framework/records/organisation/${REGISTER_ORGANISATION}`); await expect(page.getByTestId("record-header")).toBeVisible(); } },
  // F-014 register screens.
  { id: "register-stakeholder-list", row: 12, states: ["table view"], feature: "F-014", user: REGISTER_USER, open: openStakeholders },
  { id: "register-organisation-list", row: 13, states: ["table view"], feature: "F-014", user: REGISTER_USER, open: async (page) => { await moveTo(page, "/organisations"); await expect(page.getByTestId("page-area")).toBeVisible(); await expect(page.getByTestId("page-title")).toBeVisible(); } },
  { id: "register-person-page", row: 14, states: ["summary", "linked records", "owners"], feature: "F-014", user: PERSON.user, open: async (page) => { await openPersonPage(page); await expect(page.getByTestId("owners")).toBeVisible(); } },
  {
    id: "register-organisation-page", row: 15, states: ["people", "tree", "owners"], feature: "F-014", user: ORGANISATION.user,
    open: async (page) => {
      await moveTo(page, `/stakeholders/organisations/${ORGANISATION.id}`);
      for (const section of ["organisation-page", "organisation-tree", "organisation-people", "owners"]) await expect(page.getByTestId(section)).toBeVisible();
    },
  },
  { id: "register-new-person-form", row: 16, states: ["empty form"], feature: "F-014", user: REGISTER_USER, open: async (page) => { await moveTo(page, "/stakeholders/people/new"); await expect(page.getByRole("form").or(page.locator("form")).first()).toBeVisible(); } },
  { id: "register-new-organisation-form", row: 17, states: ["empty form"], feature: "F-014", user: REGISTER_USER, open: async (page) => { await moveTo(page, "/stakeholders/organisations/new"); await expect(page.locator("form").first()).toBeVisible(); } },
];

/** One entry for each sign-in message; `duplicate` and `guest_account` show the same words as their neighbour. */
const SIGN_IN_MESSAGES: ReadonlyArray<readonly [Situation, ...Situation[]]> = [
  ["cancelled"], ["not_signed_in"], ["not_allowed", "guest_account"], ["down"], ["identity_unavailable"], ["throttled"],
  ["bad_data", "duplicate"], ["slow_notice"], ["time_limit"], ["session_timeout"], ["teams_failed"],
];

const SIGN_IN_ENTRIES: readonly DesignScreen[] = [
  ...SIGN_IN_MESSAGES.map((situations): DesignScreen => ({
    id: `sign-in-${situations[0].replaceAll("_", "-")}`, row: 1, states: situations, feature: "F-004", user: null,
    open: (page) => openSignInMessage(page, situations[0]),
    // While the slow notice shows, sign-in is still going on and its one button is switched off.
    nothingToFocus: situations[0] === "slow_notice",
  })),
  { id: "sign-in-access-refused", row: 2, states: ["access refused"], feature: "F-004", user: null, open: openAccessRefused },
];

/** Each menu item whose feature is not built, opened by someone its roles allow. */
const NOT_READY_ENTRIES: readonly DesignScreen[] = NAVIGATION_CATALOGUE.filter((item) => !item.built).map((item): DesignScreen => ({
  id: `shell-not-ready-${item.itemKey}`, row: 6, states: [item.itemKey], feature: "F-010",
  user: userWithRole(item.itemKey === "admin" ? "hub_administrator" : "se_lead"),
  open: async (page) => { await moveTo(page, item.path); await expect(page.getByTestId("page-title")).toHaveText(item.title); },
}));

const shellState = (id: string, row: number, state: string, open: DesignScreen["open"]): DesignScreen =>
  ({ id, row, states: [state], feature: "F-010", user: REGISTER_USER, open, userMenuCovered: true });

const SHELL_ENTRIES: readonly DesignScreen[] = [
  { ...shellState("shell-hub-unavailable", 7, "hub unavailable", openHubUnavailable), ownClock: true },
  shellState("shell-privacy-notice", 8, "privacy notice", openPrivacyNotice),
  shellState("shell-more-panel", 9, "more panel", openMorePanel),
  shellState("shell-user-menu", 10, "user menu", openUserMenu),
  shellState("shell-command-palette", 11, "command palette", openCommandPalette),
];

const dialog = (id: string, row: number, state: string, { user, open }: DialogCase): DesignScreen =>
  ({ id, row, states: [state], feature: "F-014", user, open, userMenuCovered: true });

const REGISTER_ENTRIES: readonly DesignScreen[] = [
  { id: "register-stakeholder-cards", row: 12, states: ["card view"], feature: "F-014", user: REGISTER_USER, open: cardView("/stakeholders") },
  { id: "register-organisation-cards", row: 13, states: ["card view"], feature: "F-014", user: REGISTER_USER, open: cardView("/organisations") },
  { id: "register-person-details", row: 14, states: ["details"], feature: "F-014", user: PERSON.user, open: personTab("Details", "details") },
  { id: "register-person-roles-seen", row: 14, states: ["roles seen"], feature: "F-014", user: PERSON.user, open: personTab("Roles seen", "roles-seen") },
  dialog("register-archive-dialog", 18, "archive dialog", archiveDialog()),
  dialog("register-confirm-dialog", 19, "confirm dialog", confirmDialog()),
  dialog("register-move-dialog", 20, "move dialog", moveDialog()),
  dialog("register-duplicate-warning", 21, "duplicate warning", duplicateWarningDialog()),
  dialog("register-owner-picker", 22, "owner picker", ownerPickerDialog()),
];

const GUIDE_AND_PROVING_ENTRIES: readonly DesignScreen[] = [
  { id: "style-guide", row: 23, states: ["style guide"], feature: "F-050", user: REGISTER_USER, open: async (page) => { await moveTo(page, "/design-system"); await expect(page.getByRole("heading", { name: "Design system", exact: true })).toBeVisible(); await expect(page.getByTestId("style-guide-preview")).toBeVisible(); } },
  { id: "framework-record", row: 24, states: ["record"], feature: "F-013", user: ISSUE.user, open: async (page) => { await moveTo(page, `/framework/records/issue/${ISSUE.id}`); await expect(page.getByTestId("record-header")).toBeVisible(); } },
];

/** Opens F-028's Ask pane from whichever Ask button this frame and width show. */
async function openAsk(page: Page): Promise<void> {
  await page.locator("button[data-testid$='-ask']:visible").first().click();
  await expect(page.getByTestId("ask-pane")).toBeVisible();
}

async function openAskAnswer(page: Page): Promise<void> {
  await openAsk(page);
  await page.getByTestId("ask-question").fill('What does the hub hold on "Joint working group preparation"?');
  await page.getByTestId("ask-submit").click();
  await expect(page.getByTestId("ask-source").first()).toBeVisible();
}

// The pane covers the user menu below 1200 px.
const ASK_ENTRIES: readonly DesignScreen[] = [
  { id: "ask-pane", row: 25, states: ["empty"], feature: "F-028", user: userWithRole("engager"), open: openAsk, userMenuCovered: true },
  { id: "ask-pane-answer", row: 25, states: ["answer"], feature: "F-028", user: userWithRole("engager"), open: openAskAnswer, userMenuCovered: true },
];

/** An interaction the answer key says its seeded user can open: the first entry of a person's history. */
function openableInteraction(): { user: string; id: string } {
  const timeline = keyPersonTimelines().find((candidate) => candidate.expect === "ok" && candidate.entries.length > 0)!;
  return { user: timeline.seededUser, id: timeline.entries[0].id };
}

const INTERACTION = openableInteraction();

const interactionScreen = (id: string, state: string, user: string, path: string, ready: (page: Page) => Locator): DesignScreen => ({
  id, row: 26, states: [state], feature: "F-016", user,
  open: async (page) => { await moveTo(page, path); await expect(ready(page)).toBeVisible(); },
});

// F-016's four addresses.
const INTERACTION_ENTRIES: readonly DesignScreen[] = [
  // An S&E Lead: the page holds only the restore links a user's rights allow (UI-05), and an Engager has none.
  interactionScreen("interactions-home", "list", userWithRole("se_lead"), "/interactions", (page) => page.getByTestId("interactions-page")),
  interactionScreen("interaction-new-form", "form", userWithRole("engager"), "/interactions/new", (page) => page.getByTestId("interaction-form")),
  interactionScreen("interaction-page", "record", INTERACTION.user, `/interactions/${INTERACTION.id}`, (page) => page.getByTestId("record-page")),
  interactionScreen("interaction-removed-list", "removed", userWithRole("data_steward"), "/interactions/removed?removal=archived",
    (page) => page.getByTestId("removed-interactions").or(page.getByTestId("empty-state"))),
];

// F-052 (FR-013): the remaining states of the stakeholder list, the create forms and F-016's screens.
const register = (id: string, row: number, state: string, open: DesignScreen["open"], extra: Partial<DesignScreen> = {}): DesignScreen =>
  ({ id, row, states: [state], feature: "F-014", user: REGISTER_USER, open, ...extra });

// Below 1280 px the detail panel is a modal over the list, so it covers the user menu.
const REGISTER_STATE_ENTRIES: readonly DesignScreen[] = [
  register("register-stakeholder-panel", 12, "detail panel", (page) => openStakeholderPanel(page, "table"), { userMenuCovered: true }),
  register("register-stakeholder-card-selected", 12, "card selected", (page) => openStakeholderPanel(page, "cards"), { userMenuCovered: true }),
  register("register-stakeholder-loading", 12, "loading", openStakeholdersLoading, { staysLoading: true }),
  register("register-stakeholder-empty", 12, "empty", openStakeholdersEmpty),
  register("register-stakeholder-no-match", 12, "no match", openStakeholdersNoMatch),
  register("register-stakeholder-error", 12, "error", openStakeholdersError),
  register("register-new-person-form-error", 16, "error", openFormWithErrors("/stakeholders/people/new")),
  register("register-new-organisation-form-error", 17, "error", openFormWithErrors("/stakeholders/organisations/new")),
];

const interactionState = (id: string, state: string, user: string, open: DesignScreen["open"], extra: Partial<DesignScreen> = {}): DesignScreen =>
  ({ id, row: 26, states: [state], feature: "F-016", user, open, ...extra });

const SOURCE = openedSourceCase("email");
const REMOVAL = keyRemovalCases().find((entry) => entry.caseId === "INT-14-1")!;
const answeredTimelines = keyPersonTimelines().filter((timeline) => timeline.expect === "ok");
const HISTORY = [...answeredTimelines].sort((a, b) => b.entries.length - a.entries.length)[0];
const NO_HISTORY = answeredTimelines.find((timeline) => timeline.entries.length === 0)!;
const ORGANISATION_HISTORY = keyTimelines().find((timeline) => timeline.recordType === "organisation" && timeline.expect === "ok" && timeline.entries.length > 0)!;
const personPath = (id: string) => `/stakeholders/people/${id}`;
const scrollToFoot = async (page: Page): Promise<void> => { await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); };
const scrollToSource = async (page: Page): Promise<void> => { await page.getByTestId("source-panel").evaluate((panel) => panel.scrollIntoView({ block: "center" })); };

const INTERACTION_STATE_ENTRIES: readonly DesignScreen[] = [
  interactionState("interactions-home-engager", "engager view", userWithRole("engager"),
    async (page) => { await moveTo(page, "/interactions"); await expect(page.getByTestId("page-title")).toHaveText("Interactions"); }),
  interactionState("interaction-new-form-error", "form error", userWithRole("engager"), openFormWithErrors("/interactions/new")),
  interactionState("interaction-new-form-refused", "form refused", userWithRole("engager"), openLogFormRefused),
  interactionState("interaction-new-form-foot", "form foot", userWithRole("engager"),
    async (page) => { await moveTo(page, "/interactions/new"); await expect(page.getByTestId("interaction-form")).toBeVisible(); }, { thenScroll: scrollToFoot }),
  interactionState("interaction-edit-form", "edit form", SOURCE.seededUser, (page) => openEditForm(page, SOURCE.interaction)),
  interactionState("interaction-edit-form-error", "edit form error", SOURCE.seededUser, (page) => openEditFormWithError(page, SOURCE.interaction)),
  interactionState("interaction-remove-confirmation", "remove confirmation", REMOVAL.seededUser,
    (page) => openRemoveConfirmation(page, REMOVAL.steps[0].interaction)),
  interactionState("interaction-removed-list-empty", "removed empty", userWithRole("data_steward"), openRemovedListEmpty),
  interactionState("interaction-source-panel", "source panel", SOURCE.seededUser,
    (page) => openSourcePanel(page, SOURCE.interaction, "opened"), { thenScroll: scrollToSource }),
  interactionState("interaction-source-panel-error", "source panel error", SOURCE.seededUser,
    (page) => openSourcePanel(page, SOURCE.interaction, "error"), { thenScroll: scrollToSource }),
  interactionState("interaction-not-found", "interaction not found", HISTORY.seededUser, openMissingInteraction),
  interactionState("person-history", "person history", HISTORY.seededUser, (page) => openHistory(page, personPath(HISTORY.recordId))),
  interactionState("person-history-empty", "person history empty", NO_HISTORY.seededUser, (page) => openHistoryEmpty(page, personPath(NO_HISTORY.recordId))),
  interactionState("person-history-error", "person history error", HISTORY.seededUser, (page) => openHistoryError(page, personPath(HISTORY.recordId))),
  interactionState("person-history-no-match", "person history no match", HISTORY.seededUser, (page) => openHistoryNoMatch(page, personPath(HISTORY.recordId))),
  interactionState("organisation-history", "organisation history", ORGANISATION_HISTORY.seededUser,
    (page) => openHistory(page, `/stakeholders/organisations/${ORGANISATION_HISTORY.recordId}`)),
];


/** F-023's risk screens, in the table's "any other screen" row. */
const riskScreen = (id: string, state: string, path: () => string, shown: string, extra: Partial<DesignScreen> = {}): DesignScreen => ({
  id, row: 27, states: [state], feature: "F-023", user: riskPack().userIds.lead,
  open: async (page) => { await moveTo(page, path()); await expect(page.getByTestId(shown)).toBeVisible(); },
  ...extra,
});

/** On a phone the matrix is below the first screenful of Home. */
const scrollToRiskMatrix = (page: Page) => page.getByTestId("home-open-risks").evaluate((card) => card.scrollIntoView({ block: "center" }));

const RISK_ENTRIES: readonly DesignScreen[] = [
  riskScreen("risk-register-table", "risk register", () => "/risks", "risk-table"),
  riskScreen("risk-page", "risk page", () => `/risks/${packRisk("RSK-READY").id}`, "risk-page"),
  riskScreen("risk-new-form", "new risk form", () => "/risks/new", "risk-form"),
  riskScreen("home-risk-matrix", "Home risk matrix", () => "/", "home-open-risks", { thenScroll: scrollToRiskMatrix }),
  riskScreen("risk-register-matrix", "risk matrix view", () => "/risks?view=matrix", "risk-matrix-view"),
  riskScreen("risk-escalated-list", "escalated risks", () => "/risks?escalated=true&status=all", "escalated-risks"),
  riskScreen("risk-edit-form", "edit risk form", () => `/risks/${packRisk("RSK-READY").id}/edit`, "risk-form"),
];

/** F-018's capture screens, in the same row: the inbox with a review open, and the user's profile page. */
const captureScreen = (id: string, state: string, open: (page: Page) => Promise<void>): DesignScreen =>
  ({ id, row: 27, states: [state], feature: "F-018", user: userOf("CAP-C35-se-lead-inbox-at-T"), open });

const CAPTURE_ENTRIES: readonly DesignScreen[] = [
  // Choosing an item selects it beside the list on a wide screen and opens its own page on a narrow one.
  captureScreen("capture-inbox-review", "capture review", async (page) => {
    await moveTo(page, "/capture-inbox");
    await page.getByRole("option").first().click();
    await expect(page.getByRole("region", { name: "Review record" })).toBeVisible();
  }),
  captureScreen("capture-profile", "profile", async (page) => {
    await moveTo(page, "/profile");
    await expect(page.getByRole("heading", { name: "Calendar matching" })).toBeVisible();
  }),
];

/** Every risk dialog of F-023's own list, so one added there is themed, scanned and pictured here too. */
const RISK_DIALOG_ENTRIES: readonly DesignScreen[] = RISK_DIALOGS.map((entry): DesignScreen => ({
  id: `risk-${entry.id}`, row: 27, states: [entry.id], feature: "F-023", user: riskPack().userIds.lead, userMenuCovered: true,
  open: async (page) => {
    await moveTo(page, `/risks/${packRisk(entry.caseId).id}`);
    await expect(page.getByTestId("risk-page")).toBeVisible();
    await entry.open(page);
    await expect(page.getByTestId(entry.testId)).toBeVisible();
    // Pressing a button low on the page scrolls to it: back to the top, where the SIMULATED DATA tag is.
    await page.evaluate(() => window.scrollTo(0, 0));
  },
}));

/** F-027's dashboards as an executive first sees them, in the same row; its other states are in dashboards-screenshots.spec.ts. */
const DASHBOARD_ENTRY: DesignScreen = {
  id: "dashboards", row: 27, states: ["executive view"], feature: "F-027", user: FIXED_VIEWERS["V4-EXEC-RES"],
  open: async (page) => {
    await moveTo(page, "/dashboards");
    await expect(page.getByTestId("filter-statement")).toBeVisible();
  },
};

/** F-034's two screens (CR-16): rows 28 and 29 of F-051's Screens table, each opened by the one role that may see it. */
const ADMIN_ENTRIES: readonly DesignScreen[] = [
  {
    id: "admin-area", row: 28, states: ["admin area"], feature: "F-034", user: userWithRole("hub_administrator"),
    open: async (page) => { await moveTo(page, "/admin"); await expect(page.getByTestId("admin-area")).toBeVisible(); },
  },
  {
    id: "access-report", row: 29, states: ["access report"], feature: "F-034", user: userWithRole("compliance_reviewer"),
    open: async (page) => { await moveTo(page, "/access-report"); await expect(page.getByTestId("access-report")).toBeVisible(); },
  },
];

/**
 * Every named state of T039's rows 1 to 5 except loading (CR-16 is not widened: the same two table rows, more entries), so the
 * theme, accessibility and density checks cover them. The loading states are pictured by `admin-screenshots.spec.ts` instead.
 * Row 6 (refused) is the existing `shell-cannot-open` entry.
 */
const ADMIN_STATE_ENTRIES: readonly DesignScreen[] = ADMIN_STATES
  .filter((state) => state.loading !== true && state.row <= 5)
  .map((state): DesignScreen => ({
    id: state.id, row: state.row <= 4 ? 28 : 29, states: [state.state], feature: "F-034", user: userOfState(state), open: state.open,
    userMenuCovered: state.menuCovered,
  }));

/** Rows of the table whose screens are not on this base (A-11); T028 checks again after the rebase. */
/** F-022's issue and message library screens (T065, T066), in the table's "any other screen" row. The seeded user is the plan's owner profile. */
const f022Screen = (id: string, state: string, path: () => string, shown: string): DesignScreen => ({
  id, row: 27, states: [state], feature: "F-022", user: messageLayout().userIds.owner,
  open: async (page) => { await moveTo(page, path()); await expect(page.getByTestId(shown)).toBeVisible(); },
});

const F022_ENTRIES: readonly DesignScreen[] = [
  f022Screen("f022-issue-list", "issue list", () => "/issues", "issue-list"),
  f022Screen("f022-issue-page", "issue page", () => `/issues/${laidIssue("ML-101").id}`, "issue-page"),
  f022Screen("f022-issue-form", "issue form", () => "/issues/new", "issue-form"),
  f022Screen("f022-library", "library", () => "/positions", "library"),
  f022Screen("f022-position-page", "position page", () => `/positions/${laidPosition("ML-208").id}`, "position-page"),
];

export const NOT_ON_THE_BASE: ReadonlyArray<{ row: number; what: string; sourceFolder?: string }> = [
  // Row 6 is one screen for each menu item whose feature is not built. F-030 builds Briefings, the last such item
  // (F-031 built Data quality), so no real item is left and no screen can be opened for this row. NOT_READY_ENTRIES
  // lists an item again as soon as one is marked not built. The page itself is still covered by the shell's
  // unit tests, which use a test-only item (tests/helpers/not-ready-catalogue.ts).
  { row: 6, what: "Not ready yet: no menu item is left without a screen" },
];

export const DESIGN_SCREENS: readonly DesignScreen[] = [
  ...F050_ENTRIES, ...SIGN_IN_ENTRIES, ...NOT_READY_ENTRIES, ...SHELL_ENTRIES, ...REGISTER_ENTRIES, ...GUIDE_AND_PROVING_ENTRIES, ...ASK_ENTRIES,
  ...INTERACTION_ENTRIES, ...REGISTER_STATE_ENTRIES, ...INTERACTION_STATE_ENTRIES, ...RISK_ENTRIES,
  ...RISK_DIALOG_ENTRIES, ...CAPTURE_ENTRIES, DASHBOARD_ENTRY, ...ADMIN_ENTRIES, ...ADMIN_STATE_ENTRIES,
  ...F022_ENTRIES,
];

/**
 * Drops the replies made up for the last visit, or the app would not get back into the hub. The page is left first:
 * dropping a held request releases it, and the app would act on it while the next visit loads.
 */
async function endLastVisit(page: Page): Promise<void> {
  await page.goto("about:blank");
  await page.unrouteAll({ behavior: "ignoreErrors" });
}

/** Opens the screen, waits for the SIMULATED DATA tag, then scrolls to the part the screen is about. */
async function openAndCheck(page: Page, screen: DesignScreen): Promise<void> {
  await screen.open(page);
  await expect(page.getByTestId("simulated-data-marker")).toBeInViewport();
  await screen.thenScroll?.(page);
}

/** Shows a screen again in a page that has shown it: a full load signs the cached account in again (support.ts openSignedIn). */
export async function reshowScreen(page: Page, screen: DesignScreen, set: ValueSet): Promise<void> {
  await endLastVisit(page);
  await page.goto(`/?host=teams&theme=${THEME_OF_SET[set]}`);
  if (screen.user !== null) await acceptPrivacyNoticeIfShown(page);
  await openAndCheck(page, screen);
}

/**
 * Waits until the loading bars of the page are gone. The style guide shows loading bars as a sample, which stay.
 */
export async function waitUntilLoaded(page: Page, screen?: DesignScreen): Promise<void> {
  if (screen?.staysLoading) return;
  await expect(page.locator("[data-testid='skeleton']:not(.style-guide-preview *)")).toHaveCount(0, { timeout: 20_000 });
}

/** The light set in the ordinary browser frame, with the sidebar and its brand (a Teams tab has no brand). */
export async function showInBrowser(page: Page, screen: DesignScreen): Promise<void> {
  await page.goto("/");
  if (screen.user !== null) {
    await signInAsSeeded(page, screen.user);
    await acceptPrivacyNoticeIfShown(page);
  }
  await openAndCheck(page, screen);
}

/**
 * Signs in (when the screen needs a user) with the value set chosen, opens the screen and waits for the
 * SIMULATED DATA tag, which must be in view on every screen while the mode is not live (FR-019, SIM-PRN-08).
 */
export async function showScreen(page: Page, screen: DesignScreen, set: ValueSet): Promise<void> {
  await endLastVisit(page);
  await page.goto(`/?host=teams&theme=${THEME_OF_SET[set]}`);
  if (screen.user !== null) {
    await signInAsSeeded(page, screen.user);
    await acceptPrivacyNoticeIfShown(page);
  }
  await openAndCheck(page, screen);
}
