// F-020 T066, T067 (TS T-SCR-01, T-SCR-02; FR-032; UI contract section 2): the thirteen states of the AI parts of the review, AIC-01
// to AIC-13, and how a browser reaches each. The accessibility spec and the pictures spec both use this one list, so a state is
// named in one place. A state the working system does not reach by itself is answered for the page, as F-018's pictures do; the
// reply is then what the key says that user is shown. Synthetic data only. Browser-side test code only.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, type APIRequestContext, type Locator, type Page } from "@playwright/test";
import { aiKey, captureRowsById } from "../support/ai-capture-pack";
import { SHOWCASE_CASE, expectedFor, itemOwnedBy, openReviewAs, showcaseUser } from "./ai-capture-support";
import { webOrigin } from "./support";
import { signInAsCaptureUser } from "./capture-support";
import { moveTo } from "./framework-support";

/** The proposal arrives after the review is shown, so each wait is longer than F-018's. */
export const PROPOSAL_WAIT = { timeout: 25_000 };

export const AIC_IDS = ["AIC-01", "AIC-02", "AIC-03", "AIC-04", "AIC-05", "AIC-06", "AIC-07", "AIC-08", "AIC-09", "AIC-10", "AIC-11", "AIC-12", "AIC-13"] as const;
export type AicId = typeof AIC_IDS[number];

/** The two pictures sizes of every state, and the two states that are also drawn in the dark and contrast sets (contract section 4). */
export const PICTURE_SIZES = [[1440, 900], [390, 844]] as const;
export const ALSO_DARK_AND_CONTRAST: readonly AicId[] = ["AIC-02", "AIC-06"];
export const PICTURE_FOLDER = "specs/020-ai-capture-inbound/evidence/screens";

/** The files one state must have: both sizes in light, and for AIC-02 and AIC-06 dark and contrast at 1440. */
export function picturesOf(id: AicId): string[] {
  const light = PICTURE_SIZES.map(([width]) => `${id}-light-${width}.png`);
  return ALSO_DARK_AND_CONTRAST.includes(id) ? [...light, `${id}-dark-1440.png`, `${id}-contrast-1440.png`] : light;
}

const admin = () => ({ authorization: `Bearer ${process.env.SRIH_E2E_ADMIN_TOKEN}` });

export async function setAssistantFault(request: APIRequestContext, mode: "none" | "down" | "slow"): Promise<void> {
  const reply = await request.put(`${process.env.SRIH_E2E_CONTROL_URL}/v1/mock-runs/${process.env.SRIH_E2E_ASSISTANT_RUN_ID}/fault`, {
    headers: { authorization: `Bearer ${process.env.SRIH_E2E_ASSISTANT_CREDENTIAL}` }, data: { mode },
  });
  expect(reply.status()).toBe(204);
}

export async function setAiSwitch(request: APIRequestContext, enabled: boolean): Promise<void> {
  const reply = await request.put(`${process.env.SRIH_E2E_BFF_URL}/api/v1/ai/switch`, { headers: admin(), data: { enabled } });
  expect(reply.status()).toBe(200);
}

/** The review of the showcase email, with the suggested record shown. */
export async function openShowcase(page: Page): Promise<void> {
  const user = showcaseUser();
  await openReviewAs(page, user, itemOwnedBy(SHOWCASE_CASE, user));
  await expect(page.getByRole("region", { name: "Review suggested record" })).toBeVisible(PROPOSAL_WAIT);
}

/** The reply a proposal door gives for a state with no value. */
const noValues = (proposalState: string) => ({ proposalState, requestId: null, values: [], notKnownNames: [], mayCreateCommitments: true });

/** Opens the showcase email while the proposal door answers with `reply`, and waits until its words are on the screen. */
async function openWithReply(page: Page, reply: unknown, words: string): Promise<void> {
  await page.route("**/api/v1/capture/items/*/proposal", (route) => route.fulfill({ json: reply }));
  const user = showcaseUser();
  await openReviewAs(page, user, itemOwnedBy(SHOWCASE_CASE, user));
  await expect(page.getByText(words)).toBeVisible(PROPOSAL_WAIT);
}

/** The case for AIC-13: the showcase email if the key gives its user a name that is no known stakeholder, else the first case of the user that does. */
function caseWithNotKnownNames(user: string): string {
  if (expectedFor(SHOWCASE_CASE, user).expectedNotKnownNames.length > 0) return SHOWCASE_CASE;
  const rows = captureRowsById();
  const found = aiKey().cases.find((entry) => entry.perUser.some((one) => one.hubUserId === user && one.expectedProposalState === "shown" && one.expectedNotKnownNames.length > 0)
    && entry.itemIds.some((itemId) => String(rows.get(itemId)?._srih_user_value) === user));
  if (found === undefined) throw new Error("The key gives the showcase user no item with a name that is not a known stakeholder.");
  return found.caseId;
}

/** The pack's good meeting note, which a person may paste (a note is never sent to the assistant). */
function goodNote(): string {
  const plan = JSON.parse(readFileSync("data/synthetic/config/capture-plan.json", "utf8")) as { notes: Array<{ noteId: string; text: string }> };
  return plan.notes.find((note) => note.noteId === "CAP-NOTE-GOOD")!.text;
}

export interface AicState {
  id: AicId;
  /** Gets the page to the state and waits until it is on the screen. */
  reach: (page: Page, request: APIRequestContext) => Promise<void>;
}

/** The rows of one kind of value, found by the words the screen puts before it. */
export const valueRows = (page: Page, kind: string) =>
  page.getByRole("region", { name: "Review suggested record" }).getByTestId("ai-value").filter({ hasText: new RegExp(`^${kind}:`) });

export const AIC_STATES: readonly AicState[] = [
  { id: "AIC-01", reach: async (page) => {
    // The proposal never arrives, so the review stays as F-018 built it with the line "Preparing AI suggestions…".
    await page.route("**/api/v1/capture/items/*/proposal", () => undefined);
    const user = showcaseUser();
    await openReviewAs(page, user, itemOwnedBy(SHOWCASE_CASE, user));
    await expect(page.getByText("Preparing AI suggestions…").first()).toBeVisible(PROPOSAL_WAIT);
  } },
  { id: "AIC-02", reach: openShowcase },
  { id: "AIC-03", reach: async (page) => {
    await openShowcase(page);
    const card = page.getByRole("region", { name: "Review suggested record" });
    // One value of each outcome, so the three marks are pictured together: Accepted, Edited and Rejected.
    await valueRows(page, "Topic").first().getByRole("button", { name: /^Accept/ }).click();
    await valueRows(page, "Organisation").first().getByRole("button", { name: /^Reject/ }).click();
    const summary = valueRows(page, "Summary").first();
    await summary.getByRole("button", { name: /^Edit/ }).click();
    await summary.getByRole("textbox", { name: /^Edit/ }).fill("The summary in the person's own words.");
    await summary.getByRole("button", { name: "Save edit" }).click();
    for (const mark of ["Accepted", "Edited", "Rejected"]) await expect(card.getByTestId("ai-mark").filter({ hasText: mark })).toHaveCount(1);
  } },
  { id: "AIC-04", reach: async (page) => {
    await openShowcase(page);
    await page.getByLabel("Sensitivity (Required)").selectOption("general");
    await page.getByRole("button", { name: "Confirm and save" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Decide on each AI suggestion before saving" })).toBeVisible();
  } },
  { id: "AIC-05", reach: async (page) => {
    await openShowcase(page);
    const draft = valueRows(page, "Draft commitment").first();
    await expect(draft).toContainText("Add a due date and an owner to accept this commitment");
    await draft.scrollIntoViewIfNeeded();
  } },
  { id: "AIC-06", reach: async (page) => {
    await openShowcase(page);
    const sentiment = valueRows(page, "Sentiment").first();
    await expect(sentiment.getByText("Sentiment about people must be professional and factual.")).toBeVisible();
    await sentiment.scrollIntoViewIfNeeded();
  } },
  { id: "AIC-07", reach: async (page) => {
    // The hub never sends a sentiment to a user without the column profile (FR-022): the screen is given the showcase reply without it.
    await page.route("**/api/v1/capture/items/*/proposal", async (route) => {
      const reply = await route.fetch();
      const view = (await reply.json()) as { values: Array<{ field: string }> };
      await route.fulfill({ response: reply, json: { ...view, values: view.values.filter((value) => value.field !== "sentiment") } });
    });
    await openShowcase(page);
    await expect(valueRows(page, "Sentiment")).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Review suggested record" })).not.toContainText(/sentiment/i);
  } },
  { id: "AIC-08", reach: async (page, request) => {
    await setAiSwitch(request, false);
    const user = showcaseUser();
    await openReviewAs(page, user, itemOwnedBy(SHOWCASE_CASE, user));
    await expect(page.getByText("AI suggestions are switched off")).toBeVisible(PROPOSAL_WAIT);
  } },
  { id: "AIC-09", reach: async (page, request) => {
    await setAssistantFault(request, "down");
    const user = showcaseUser();
    await openReviewAs(page, user, itemOwnedBy(SHOWCASE_CASE, user));
    await expect(page.getByText("AI suggestions are not available now")).toBeVisible(PROPOSAL_WAIT);
  } },
  { id: "AIC-10", reach: async (page) => {
    // A pasted note: the hub answers `not_for_notes` by itself, nothing is asked of the assistant.
    const authorization = await signInAsCaptureUser(page, showcaseUser());
    const added = await page.request.post(`${webOrigin}/api/v1/capture/notes`, {
      headers: { authorization, "idempotency-key": randomUUID() }, data: { text: goodNote() }, ignoreHTTPSErrors: true,
    });
    expect([200, 201]).toContain(added.status());
    await moveTo(page, `/capture-inbox/${((await added.json()) as { itemId: string }).itemId}`);
    await expect(page.getByText("AI suggestions are not available for pasted notes")).toBeVisible(PROPOSAL_WAIT);
  } },
  { id: "AIC-11", reach: (page) => openWithReply(page, noValues("opted_out"), "AI suggestions are not available because calendar matching is off for you") },
  { id: "AIC-12", reach: (page) => openWithReply(page, noValues("source_gone"), "The original is not available, so there are no AI suggestions") },
  { id: "AIC-13", reach: async (page) => {
    const user = showcaseUser();
    await openReviewAs(page, user, itemOwnedBy(caseWithNotKnownNames(user), user));
    await expect(page.getByRole("region", { name: "Review suggested record" })).toBeVisible(PROPOSAL_WAIT);
    // The names the assistant found that match nobody the user may open: a list of its own, plain text, no action.
    await expect(page.getByRole("list", { name: "Not a known stakeholder" })).toBeVisible(PROPOSAL_WAIT);
  } },
];

/** What each picture is about, so that a picture of a long page at 390 wide shows the state and not only the top of the page. */
export const WHAT_THE_PICTURE_SHOWS: Record<AicId, (page: Page) => Locator> = {
  "AIC-01": (page) => page.getByText("Preparing AI suggestions…").first(),
  "AIC-02": (page) => page.getByRole("region", { name: "Review suggested record" }),
  "AIC-03": (page) => page.getByTestId("ai-mark").first(),
  "AIC-04": (page) => page.getByRole("alert").filter({ hasText: "Decide on each AI suggestion before saving" }),
  "AIC-05": (page) => valueRows(page, "Draft commitment").first(),
  "AIC-06": (page) => valueRows(page, "Sentiment").first(),
  "AIC-07": (page) => page.getByRole("region", { name: "Review suggested record" }),
  "AIC-08": (page) => page.getByText("AI suggestions are switched off"),
  "AIC-09": (page) => page.getByText("AI suggestions are not available now"),
  "AIC-10": (page) => page.getByText("AI suggestions are not available for pasted notes"),
  "AIC-11": (page) => page.getByText("AI suggestions are not available because calendar matching is off for you"),
  "AIC-12": (page) => page.getByText("The original is not available, so there are no AI suggestions"),
  "AIC-13": (page) => page.getByRole("list", { name: "Not a known stakeholder" }),
};
