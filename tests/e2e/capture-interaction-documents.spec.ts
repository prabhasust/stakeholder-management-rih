// F-018 T057, T059 (TS-33 and TS-49 screen words; FR-021, FR-024, NFR-UX-04): the documents of an interaction on its
// page, and, to the user who confirmed, the words for each file that is not stored. The stored file comes from the
// started system; the states a working system does not reach are answered for the page by the spec.
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { PLACEHOLDER_CLIENT_ROLE_ID, POLICY_SETTER_ROLE_ID } from "../../data/synthetic/hub-records";
import { saveEmail, signInAsCaptureUser, userOf } from "./capture-support";
import { moveTo, resetRecords, seedRows, webMode } from "./framework-support";
import { webOrigin } from "./support";

test.skip(webMode() !== "simulated", "The simulated system and its pack are needed.");
test.use({ viewport: { width: 1440, height: 900 } });
test.beforeEach(async ({ request }) => resetRecords(request));

const LETTER = "CAP-C01-letter-from-known-stakeholder";
const LETTER_FILE = "letter-depot-connection-staging.txt";

interface Review {
  id: string;
  version: string;
  title: string;
  interactionType: string;
  occurredAt: string;
  scopeChoices: string[];
  people: Array<{ personId?: string; personType?: string }>;
  attachments: Array<{ attachmentKey: string; storable: boolean }>;
}

/** Confirms the letter email through the backend, keeping its file or not, and returns the new interaction's id. */
async function confirmLetter(page: Page, keep: boolean): Promise<string> {
  const authorization = await signInAsCaptureUser(page, userOf(LETTER));
  const itemId = await saveEmail(page, authorization, LETTER);
  const send = (path: string, headers: Record<string, string>, data?: object) => page.request.post(
    `${webOrigin}/api/v1/capture/items/${itemId}/${path}`, { headers: { authorization, ...headers }, data, ignoreHTTPSErrors: true },
  );
  const review = (await (await send("review", {})).json()) as Review;
  // A confirm needs someone of our organisation; the seed's first internal person is one.
  const colleague = seedRows("contacts").find((row) => row.srih_persontype === "internal")!;
  const matched = review.people.filter((person) => person.personId !== undefined && person.personType !== "internal");
  const reply = await send("confirm", { "idempotency-key": randomUUID(), "if-match": review.version }, {
    type: review.interactionType, occurredAt: review.occurredAt, subject: review.title, scope: review.scopeChoices[0],
    sensitivity: "general",
    people: [
      ...matched.map((person) => ({ person: person.personId, role: POLICY_SETTER_ROLE_ID })),
      { person: colleague.contactid, role: PLACEHOLDER_CLIENT_ROLE_ID },
    ],
    attachments: review.attachments.filter((file) => file.storable).map((file) => ({ attachmentKey: file.attachmentKey, keep })),
  });
  expect(reply.status(), await reply.text()).toBe(201);
  return ((await reply.json()) as { interactionId: string }).interactionId;
}

const documentsOf = (page: Page) => page.getByRole("region", { name: "Documents" });

test("a stored file is listed on the interaction with a link to it", async ({ page }) => {
  const interactionId = await confirmLetter(page, true);
  await moveTo(page, `/interactions/${interactionId}`);

  const link = documentsOf(page).getByRole("link", { name: LETTER_FILE });
  await expect(link).toBeVisible();
  // F-024 CR-F024-06: the stored file opens its document page in the hub.
  await expect(link).toHaveAttribute("href", /^\/documents\/[^/]+\/[^/]+$/);
  await expect(documentsOf(page)).not.toContainText("Not stored yet");});

test("an interaction with no document has no Documents section", async ({ page }) => {
  const interactionId = await confirmLetter(page, false);
  await moveTo(page, `/interactions/${interactionId}`);

  await expect(page.getByTestId("record-page")).toBeVisible();
  await expect(documentsOf(page)).toHaveCount(0);
});

test("the user who confirmed sees each file that is not stored, in words", async ({ page }) => {
  await page.route("**/api/v1/capture/interactions/*/attachment-status", (route) => route.fulfill({
    json: {
      attachments: [
        { name: "waiting.txt", state: "waiting" },
        { name: "unlabelled.txt", state: "label_not_applied" },
        { name: "gone.txt", state: "email_gone" },
        { name: "refused.txt", state: "retries_used_up" },
        { name: "closed.txt", state: "interaction_closed" },
        { name: "stored.txt", state: "stored" },
      ],
      moreFiles: { count: 12, state: "waiting" },
    },
  }));
  const interactionId = await confirmLetter(page, false);
  await moveTo(page, `/interactions/${interactionId}`);

  await expect(documentsOf(page).getByRole("listitem")).toHaveText([
    "waiting.txt: Not stored yet. It will be stored while you are signed in.",
    "unlabelled.txt: Stored, label not applied",
    "gone.txt: Could not be stored: the email has left your mailbox",
    "refused.txt: Could not be stored",
    "12 more files: Not stored yet.",
  ]);
});

test("files that never got a name and cannot be stored are counted", async ({ page }) => {
  await page.route("**/api/v1/capture/interactions/*/attachment-status", (route) => route.fulfill({
    json: { attachments: [], moreFiles: { count: 3, state: "retries_used_up" } },
  }));
  const interactionId = await confirmLetter(page, false);
  await moveTo(page, `/interactions/${interactionId}`);

  await expect(documentsOf(page)).toContainText("3 more files could not be stored.");
});
