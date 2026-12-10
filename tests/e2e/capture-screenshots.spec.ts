// F-018 T074 (TS-41; FR-032): the review pictures, CAP-01 to CAP-18 of contracts/capture-screens-ui.md §3, at 1440 by
// 900 and 390 by 844, with CAP-03, CAP-04 and CAP-15 also in dark and contrast. `npm run test:e2e:shots-capture` runs it
// twice: with calendar matching switched on (CAP-01 to CAP-17), then as shipped (CAP-18). A normal run skips it.
// States a working system does not reach by itself are answered for the page here. Synthetic data only.
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { applyTokens } from "../../apps/web/src/shared/theme/apply-tokens";
import { offerNoMeetings, saveEmail, signInAsCaptureUser, userOf } from "./capture-support";
import { waitUntilLoaded } from "./design-screens";
import { moveTo, webMode } from "./framework-support";
import { webOrigin } from "./support";

const folder = "specs/018-capture/evidence/pictures";
const RUN = process.env.CAPTURE_SHOTS;
const SIZES = [[1440, 900], [390, 844]] as const;

test.skip(!RUN || webMode() !== "simulated", "Set CAPTURE_SHOTS to take the review pictures.");
test.beforeAll(() => mkdirSync(folder, { recursive: true }));

const ENGAGER = "CAP-C01-letter-from-known-stakeholder";
const LEAD = "CAP-C35-se-lead-inbox-at-T";
const SECOND_ATTENDEE = () => userOf("CAP-C16-two-opted-in-first-links-everyone", 1);

const plan = JSON.parse(readFileSync("data/synthetic/config/capture-plan.json", "utf8")) as {
  notes: Array<{ noteId: string; text: string }>;
};
/** The pack's good meeting note. */
const GOOD_NOTE = plan.notes.find((note) => note.noteId === "CAP-NOTE-GOOD")!.text;

/** Signs a user in with the session tick offering nothing, so the inbox holds only what the state needs. */
async function signInQuietly(page: Page, userId: string): Promise<string> {
  await offerNoMeetings(page);
  return signInAsCaptureUser(page, userId);
}

async function waitForReview(page: Page): Promise<void> {
  await expect(page.getByTestId("capture-review")).toBeVisible();
  await expect(page.getByText("Opening the original…")).toHaveCount(0);
  await expect(page.getByText(/Loading (the )?(roles|types)/)).toHaveCount(0);
}

/** Saves a seeded email as its owner and opens its review. */
async function openEmail(page: Page, caseId = ENGAGER): Promise<void> {
  const authorization = await signInQuietly(page, userOf(caseId));
  await moveTo(page, `/capture-inbox/${await saveEmail(page, authorization, caseId)}`);
  await waitForReview(page);
}

interface Listed { id: string; title: string }

async function listedItems(page: Page, authorization: string): Promise<Listed[]> {
  const reply = await page.request.get(`${webOrigin}/api/v1/capture/items`, { headers: { authorization }, ignoreHTTPSErrors: true });
  return ((await reply.json()) as { items: Listed[] }).items;
}

/** The ids of items found by title, kept so that the second size can reopen one that the first size closed. */
const foundIds = new Map<string, string>();

async function openByTitle(page: Page, authorization: string, title: string): Promise<void> {
  const id = foundIds.get(title) ?? (await listedItems(page, authorization)).find((item) => item.title === title)!.id;
  foundIds.set(title, id);
  await moveTo(page, `/capture-inbox/${id}`);
}

/** Adds the pack's good meeting note and returns the item's id. */
async function addNote(page: Page, authorization: string): Promise<string> {
  const reply = await page.request.post(`${webOrigin}/api/v1/capture/notes`, {
    headers: { authorization, "idempotency-key": randomUUID() },
    data: { text: GOOD_NOTE }, ignoreHTTPSErrors: true,
  });
  return ((await reply.json()) as { itemId: string }).itemId;
}

/** Adds a colleague and gives each person a role, choosing the sensitivity too. */
async function completeThePeople(page: Page): Promise<void> {
  const form = page.getByRole("region", { name: "Review record" });
  await form.getByLabel("Add someone").fill("Synth Internal");
  await form.getByRole("button", { name: "Search", exact: true }).click();
  await form.getByRole("button", { name: /^Add Synth Internal/ }).first().click();
  await form.getByLabel(/^Role for Synth Internal/).selectOption({ label: "Distributor" });
  await form.getByLabel("Sensitivity (Required)").selectOption("general");
}

/** One state of §3: its picture id, how to reach it, and whether the whole page is pictured as well. */
interface State {
  id: string;
  reach: (page: Page) => Promise<void>;
  wholePageToo?: boolean;
  alsoDarkAndContrast?: boolean;
}

const STATES: State[] = [
  // The empty inbox comes first: the engager has no item yet.
  {
    id: "CAP-02", reach: async (page) => {
      await signInQuietly(page, userOf(ENGAGER));
      await moveTo(page, "/capture-inbox");
      await expect(page.getByText(/^Nothing to confirm\./)).toBeVisible();
    },
  },
  {
    id: "CAP-01", reach: async (page) => {
      await signInQuietly(page, userOf(LEAD));
      // The list never answers, so the page stays loading.
      await page.route("**/api/v1/capture/items?*", () => undefined);
      await moveTo(page, "/capture-inbox");
      await expect(page.getByText("Loading your capture inbox…")).toBeVisible();
    },
  },
  {
    id: "CAP-inbox", reach: async (page) => {
      await signInQuietly(page, userOf(LEAD));
      await moveTo(page, "/capture-inbox");
      await expect(page.getByRole("option").first()).toBeVisible();
      if (page.viewportSize()!.width >= 1024) await waitForReview(page);
    },
  },
  { id: "CAP-03", wholePageToo: true, alsoDarkAndContrast: true, reach: (page) => openEmail(page) },
  {
    id: "CAP-04", wholePageToo: true, alsoDarkAndContrast: true, reach: async (page) => {
      // The one state that lets calendar matching run: the opted-in engager is offered the meeting.
      const ran = page.waitForResponse((reply) => reply.url().endsWith("/calendar-matching/runs"));
      const authorization = await signInAsCaptureUser(page, userOf("CAP-C14-it07-opted-in-and-not"));
      await ran;
      await openByTitle(page, authorization, "Feeder constraint working session");
      await waitForReview(page);
    },
  },
  {
    id: "CAP-05", wholePageToo: true, reach: async (page) => {
      const authorization = await signInQuietly(page, userOf(ENGAGER));
      await moveTo(page, `/capture-inbox/${await addNote(page, authorization)}`);
      await waitForReview(page);
    },
  },
  {
    id: "CAP-06", reach: async (page) => {
      await signInQuietly(page, userOf(ENGAGER));
      await moveTo(page, "/capture-inbox");
      await page.getByRole("button", { name: "Add notes" }).click();
      await page.getByRole("dialog").getByLabel("Notes").fill(GOOD_NOTE);
    },
  },
  {
    id: "CAP-07", reach: async (page) => {
      await openEmail(page);
      await page.getByLabel("Sensitivity (Required)").selectOption("general");
      await page.getByRole("button", { name: "Confirm and save" }).click();
      await expect(page.getByTestId("field-error").first()).toBeVisible();
      await page.getByTestId("field-error").first().scrollIntoViewIfNeeded();
    },
  },
  {
    id: "CAP-08", reach: async (page) => {
      await page.route("**/api/v1/interactions/types", async (route) => {
        const reply = await route.fetch();
        await route.fulfill({ response: reply, json: { ...(await reply.json()), hiddenFields: ["notes", "stakeholderViews"] } });
      });
      await openEmail(page);
      await page.getByTestId("masked-value").last().evaluate((element) => element.scrollIntoView({ block: "center" }));
    },
  },
  {
    id: "CAP-09", reach: async (page) => {
      await page.route("**/api/v1/capture/items/*/source", (route) => route.fulfill({ json: { outcome: "unavailable" } }));
      await openEmail(page);
      await expect(page.getByText(/The original can't be opened right now/)).toBeVisible();
    },
  },
  {
    id: "CAP-10", reach: async (page) => {
      const authorization = await signInQuietly(page, userOf(ENGAGER));
      await moveTo(page, `/capture-inbox/${await addNote(page, authorization)}`);
      await waitForReview(page);
      await page.getByLabel("Title (Required)").fill("Depot connection staging catch-up");
      await page.getByLabel("Type (Required)").selectOption({ label: "Call" });
      await completeThePeople(page);
      await page.getByRole("region", { name: "Review record" }).getByLabel("Add someone").fill("Faraday");
      await page.getByRole("button", { name: "Search", exact: true }).click();
      await page.getByRole("button", { name: /^Add Cecily Faraday/ }).first().click();
      await page.getByLabel(/^Role for Cecily Faraday/).selectOption({ index: 1 });
      await page.getByRole("button", { name: "Confirm and save" }).click();
      await expect(page.getByText("Saved as an interaction.")).toBeVisible();
    },
  },
  {
    id: "CAP-11", reach: async (page) => {
      await openByTitle(page, await signInQuietly(page, SECOND_ATTENDEE()), "Household program coordination");
      await expect(page.getByText(/^Already recorded\./)).toBeVisible();
    },
  },
  {
    id: "CAP-11b", reach: async (page) => {
      await openByTitle(page, await signInQuietly(page, SECOND_ATTENDEE()), "Hardship program design review");
      await waitForReview(page);
      await expect(page.getByText(/^Already recorded by/)).toBeVisible();
    },
  },
  {
    id: "CAP-12", reach: async (page) => {
      await page.route("**/api/v1/capture/interactions/*/attachment-status", (route) => route.fulfill({
        json: { attachments: [{ name: "letter-depot-connection-staging.txt", state: "waiting" }], moreFiles: { count: 12, state: "waiting" } },
      }));
      await openByTitle(page, await signInQuietly(page, SECOND_ATTENDEE()), "Household program coordination");
      await page.getByRole("link", { name: "Open the interaction" }).click();
      const documents = page.getByRole("region", { name: "Documents" });
      await expect(documents).toContainText("Not stored yet");
      await documents.scrollIntoViewIfNeeded();
    },
  },
  {
    id: "CAP-13", reach: async (page) => {
      await page.route("**/api/v1/capture/notes", (route) => route.fulfill({
        status: 403, contentType: "application/problem+json",
        json: { type: "urn:srih:problem:not_allowed", status: 403, field: "notes_not_allowed", detail: "Your role cannot add notes." },
      }));
      await signInQuietly(page, userOf(ENGAGER));
      await moveTo(page, "/capture-inbox");
      await page.getByRole("button", { name: "Add notes" }).click();
      const dialog = page.getByRole("dialog");
      await dialog.getByLabel("Notes").fill("Met the depot team.");
      await dialog.getByRole("button", { name: "Add to capture inbox" }).click();
      await expect(dialog.getByRole("alert")).toBeVisible();
    },
  },
  {
    id: "CAP-14", reach: async (page) => {
      await page.route("**/api/v1/capture/items/*/review", async (route) => {
        const reply = await route.fetch();
        const review = await reply.json() as { marks: string[] };
        await route.fulfill({ response: reply, json: { ...review, noteText: null, canConfirm: false, marks: [...review.marks, "note_masked"] } });
      });
      const authorization = await signInQuietly(page, userOf(ENGAGER));
      await moveTo(page, `/capture-inbox/${await addNote(page, authorization)}`);
      await waitForReview(page);
    },
  },
  {
    id: "CAP-15", wholePageToo: true, alsoDarkAndContrast: true, reach: async (page) => {
      // §3 pictures the card with matching off. The user with a rate history is opted in, so the page is told "off".
      await page.route("**/api/v1/capture/calendar-matching", async (route) => {
        // Only the state: the hub sends no "on since" date for matching that is off.
        await route.fulfill({ response: await route.fetch(), json: { state: "off" } });
      });
      await signInQuietly(page, userOf("CAP-C34-capture-history-for-rate", 1));
      await moveTo(page, "/profile");
      await expect(page.getByRole("region", { name: "Your capture rate" })).toContainText("Matched");
    },
  },
  {
    id: "CAP-16", reach: async (page) => {
      await openEmail(page, "CAP-C05-automatic-reply");
    },
  },
  { id: "CAP-16b", reach: (page) => openEmail(page, "CAP-C06-non-stakeholder-email") },
  {
    id: "CAP-17", reach: async (page) => {
      await page.route("**/api/v1/capture/items/*/review", async (route) => {
        const reply = await route.fetch();
        const review = await reply.json() as { marks: string[] };
        await route.fulfill({ response: reply, json: { ...review, marks: [...review.marks, "meeting_cancelled"] } });
      });
      const authorization = await signInQuietly(page, userOf(LEAD));
      await openByTitle(page, authorization, "Regulatory timetable review");
      await waitForReview(page);
    },
  },
];

const SHIPPED_STATES: State[] = [
  {
    id: "CAP-18", reach: async (page) => {
      await signInAsCaptureUser(page, userOf(ENGAGER));
      await moveTo(page, "/profile");
      await expect(page.getByText(/^Calendar matching is not switched on yet/)).toBeVisible();
    },
  },
];

async function shoot(page: Page, name: string): Promise<void> {
  await page.mouse.move(0, 0);
  await page.screenshot({ path: `${folder}/${name}.png`, animations: "disabled" });
}

/**
 * The whole page in one picture. The window is made as tall as the page, so the bars fixed at the foot sit at the foot
 * and not half way down, as a browser's own full-page picture draws them.
 */
async function shootWholePage(page: Page, name: string): Promise<void> {
  const size = page.viewportSize()!;
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ width: size.width, height });
  await shoot(page, name);
  await page.setViewportSize(size);
}

/** The app draws dark and contrast only inside a Teams tab (F-010 FR-028), so the picture applies the same values. */
async function wearValueSet(page: Page, set: "dark" | "contrast"): Promise<void> {
  const values: Record<string, string> = {};
  const collector = { style: { setProperty: (name: string, value: string) => { values[name] = value; } } };
  applyTokens(set, {}, collector as unknown as HTMLElement);
  await page.evaluate((properties) => {
    for (const [name, value] of Object.entries(properties)) document.documentElement.style.setProperty(name, value);
  }, values);
}

for (const state of RUN === "shipped" ? SHIPPED_STATES : STATES) {
  for (const [width, height] of SIZES) {
    test(`${state.id} at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await state.reach(page);
      if (state.id !== "CAP-01") await waitUntilLoaded(page);
      await page.waitForTimeout(500);
      await shoot(page, `${state.id}-light-${width}`);
      if (state.wholePageToo) await shootWholePage(page, `${state.id}-light-${width}-whole`);
      if (state.alsoDarkAndContrast && width === 1440) {
        for (const set of ["dark", "contrast"] as const) {
          await wearValueSet(page, set);
          await shoot(page, `${state.id}-${set}-${width}`);
        }
      }
    });
  }
}
