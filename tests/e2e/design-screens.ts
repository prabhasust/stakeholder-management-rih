// T003 (F-050 FR-042, FR-046, SC-014): the list of every merged screen and state that the design system re-themes.
// One entry per screen: how to reach it, who signs in, and what shows when it is ready. The screenshot spec, the
// accessibility spec and the brand-switch spec all read this one list, so a screen added here is photographed,
// scanned and brand-checked with no other change. F-051 adds the screens of its own families to this list.
import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { moveTo, signInAsSeeded } from "./framework-support";
import { acceptPrivacyNoticeIfShown, signInButtonName } from "./support";

/** The three value sets of the token package; the shell picks one from the Teams `theme` value. */
export const VALUE_SETS = ["light", "dark", "contrast"] as const;
export type ValueSet = (typeof VALUE_SETS)[number];

/** The theme value of the address that makes the shell use a value set (F-010 FR-028). */
const THEME_OF_SET: Record<ValueSet, string> = { light: "default", dark: "dark", contrast: "contrast" };

export interface DesignScreen {
  /** File-name safe, unique: it names the screenshot file. */
  id: string;
  /** Which merged feature owns the screen, for the evidence list. */
  feature: "F-010" | "F-013" | "F-014";
  /** A seeded user id (register answer key) who signs in, or null for a screen that shows before sign-in. */
  user: string | null;
  /** Gets the page to the screen, after sign-in. Returns when the screen is showing. */
  open: (page: Page) => Promise<void>;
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

/** Opens the stakeholder list and returns when its cards are showing. */
async function openStakeholders(page: Page): Promise<void> {
  await moveTo(page, "/stakeholders");
  const list = page.getByTestId("stakeholder-list");
  await expect(list.locator("[data-stakeholder-id]").first()).toBeVisible();
}

const shellPage = (path: string, ready: string) => async (page: Page): Promise<void> => {
  await moveTo(page, path);
  await expect(page.getByTestId(ready)).toBeVisible();
};

export const DESIGN_SCREENS: readonly DesignScreen[] = [
  // F-010 shell: sign-in, the hub, and the pages the shell answers with.
  { id: "shell-sign-in", feature: "F-010", user: null, open: async (page) => { await expect(page.getByRole("button", { name: signInButtonName })).toBeVisible(); } },
  { id: "shell-home", feature: "F-010", user: REGISTER_USER, open: shellPage("/", "hub-content") },
  { id: "shell-cannot-open", feature: "F-010", user: REGISTER_USER, open: async (page) => { await moveTo(page, "/admin"); await expect(page.getByTestId("page-area")).toContainText(/can.t open/i); } },
  { id: "shell-cannot-find", feature: "F-010", user: REGISTER_USER, open: async (page) => { await moveTo(page, "/no-such-page"); await expect(page.getByTestId("page-area")).toContainText(/can.t find/i); } },
  // F-013 framework proving screens.
  { id: "framework-list", feature: "F-013", user: REGISTER_USER, open: async (page) => { await moveTo(page, "/framework/records/issue"); await expect(page.getByTestId("page-area")).toBeVisible(); await expect(page.getByTestId("page-title")).toBeVisible(); } },
  { id: "framework-organisation-page", feature: "F-013", user: REGISTER_USER, open: async (page) => { await moveTo(page, `/framework/records/organisation/${REGISTER_ORGANISATION}`); await expect(page.getByTestId("record-header")).toBeVisible(); } },
  // F-014 register screens.
  { id: "register-stakeholder-list", feature: "F-014", user: REGISTER_USER, open: openStakeholders },
  { id: "register-organisation-list", feature: "F-014", user: REGISTER_USER, open: async (page) => { await moveTo(page, "/organisations"); await expect(page.getByTestId("page-area")).toBeVisible(); await expect(page.getByTestId("page-title")).toBeVisible(); } },
  { id: "register-person-page", feature: "F-014", user: PERSON.user, open: async (page) => { await moveTo(page, `/stakeholders/people/${PERSON.id}`); await expect(page.getByTestId("person-page")).toBeVisible(); } },
  { id: "register-organisation-page", feature: "F-014", user: ORGANISATION.user, open: async (page) => { await moveTo(page, `/stakeholders/organisations/${ORGANISATION.id}`); await expect(page.getByTestId("organisation-page")).toBeVisible(); } },
  { id: "register-new-person-form", feature: "F-014", user: REGISTER_USER, open: async (page) => { await moveTo(page, "/stakeholders/people/new"); await expect(page.getByRole("form").or(page.locator("form")).first()).toBeVisible(); } },
  { id: "register-new-organisation-form", feature: "F-014", user: REGISTER_USER, open: async (page) => { await moveTo(page, "/stakeholders/organisations/new"); await expect(page.locator("form").first()).toBeVisible(); } },
];

/**
 * Signs in (when the screen needs a user) with the value set chosen, opens the screen and waits for the
 * SIMULATED DATA tag, which must be in view on every screen while the mode is not live (FR-019, SIM-PRN-08).
 */
/** Shows a screen again in a page that has shown it: a full load signs the cached account in again (support.ts openSignedIn). */
export async function reshowScreen(page: Page, screen: DesignScreen, set: ValueSet): Promise<void> {
  await page.goto(`/?host=teams&theme=${THEME_OF_SET[set]}`);
  if (screen.user !== null) await acceptPrivacyNoticeIfShown(page);
  await screen.open(page);
  await expect(page.getByTestId("simulated-data-marker")).toBeInViewport();
}

export async function showScreen(page: Page, screen: DesignScreen, set: ValueSet): Promise<void> {
  await page.goto(`/?host=teams&theme=${THEME_OF_SET[set]}`);
  if (screen.user !== null) {
    await signInAsSeeded(page, screen.user);
    await acceptPrivacyNoticeIfShown(page);
  }
  await screen.open(page);
  await expect(page.getByTestId("simulated-data-marker")).toBeInViewport();
}
