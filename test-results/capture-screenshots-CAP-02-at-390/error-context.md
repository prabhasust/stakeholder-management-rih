# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: capture-screenshots.spec.ts >> CAP-02 at 390
- Location: tests/e2e/capture-screenshots.spec.ts:310:5

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText(/^Nothing to confirm\./)
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText(/^Nothing to confirm\./) with timeout 5000ms
  - waiting for getByText(/^Nothing to confirm\./)

```

```yaml
- link "Skip to main content":
  - /url: "#main-content"
- banner:
  - button "Search people, records and topics"
  - status "Environment":
    - text: "Mode: simulated"
    - note:
      - img "Simulated": "!"
      - text: SIMULATED DATA
  - button "Ask"
  - link "Capture inbox 1":
    - /url: /capture-inbox
  - button "Create"
  - button "User menu, Claire Hastings": Claire Hastings
- main:
  - heading "Capture inbox" [level=1]
  - button "Add notes"
  - button "Import from OneNote"
  - listbox "Items to confirm":
    - option "Joint working group preparation Meeting · 19 Dec 2024"
- navigation "Quick":
  - link "Home":
    - /url: /
  - link "Capture":
    - /url: /capture-inbox
  - button "Ask"
  - button "More"
- contentinfo:
  - paragraph:
    - text: "Help Placeholder Placeholder support contact: support@hub-sim.example Placeholder"
    - button "Privacy notice"
    - text: Version local
  - paragraph: Placeholder acknowledgement of Country. The client sets the real text. Placeholder
  - paragraph: Placeholder text; the client sets these.
```

# Test source

```ts
  1   | // F-018 T074 (TS-41; FR-032): the review pictures, CAP-01 to CAP-18 of contracts/capture-screens-ui.md §3, at 1440 by
  2   | // 900 and 390 by 844, with CAP-03, CAP-04 and CAP-15 also in dark and contrast. `npm run test:e2e:shots-capture` runs it
  3   | // twice: with calendar matching switched on (CAP-01 to CAP-17), then as shipped (CAP-18). A normal run skips it.
  4   | // States a working system does not reach by itself are answered for the page here. Synthetic data only.
  5   | import { randomUUID } from "node:crypto";
  6   | import { mkdirSync, readFileSync } from "node:fs";
  7   | import { expect, test, type Page } from "@playwright/test";
  8   | import { applyTokens } from "../../apps/web/src/shared/theme/apply-tokens";
  9   | import { offerNoMeetings, saveEmail, signInAsCaptureUser, userOf } from "./capture-support";
  10  | import { waitUntilLoaded } from "./design-screens";
  11  | import { moveTo, webMode } from "./framework-support";
  12  | import { webOrigin } from "./support";
  13  | 
  14  | const folder = "specs/018-capture/evidence/pictures";
  15  | const RUN = process.env.CAPTURE_SHOTS;
  16  | const SIZES = [[1440, 900], [390, 844]] as const;
  17  | 
  18  | test.skip(!RUN || webMode() !== "simulated", "Set CAPTURE_SHOTS to take the review pictures.");
  19  | test.beforeAll(() => mkdirSync(folder, { recursive: true }));
  20  | 
  21  | const ENGAGER = "CAP-C01-letter-from-known-stakeholder";
  22  | const LEAD = "CAP-C35-se-lead-inbox-at-T";
  23  | const SECOND_ATTENDEE = () => userOf("CAP-C16-two-opted-in-first-links-everyone", 1);
  24  | 
  25  | const plan = JSON.parse(readFileSync("data/synthetic/config/capture-plan.json", "utf8")) as {
  26  |   notes: Array<{ noteId: string; text: string }>;
  27  | };
  28  | /** The pack's good meeting note. */
  29  | const GOOD_NOTE = plan.notes.find((note) => note.noteId === "CAP-NOTE-GOOD")!.text;
  30  | 
  31  | /** Signs a user in with the session tick offering nothing, so the inbox holds only what the state needs. */
  32  | async function signInQuietly(page: Page, userId: string): Promise<string> {
  33  |   await offerNoMeetings(page);
  34  |   return signInAsCaptureUser(page, userId);
  35  | }
  36  | 
  37  | async function waitForReview(page: Page): Promise<void> {
  38  |   await expect(page.getByTestId("capture-review")).toBeVisible();
  39  |   await expect(page.getByText("Opening the original…")).toHaveCount(0);
  40  |   await expect(page.getByText(/Loading (the )?(roles|types)/)).toHaveCount(0);
  41  | }
  42  | 
  43  | /** Saves a seeded email as its owner and opens its review. */
  44  | async function openEmail(page: Page, caseId = ENGAGER): Promise<void> {
  45  |   const authorization = await signInQuietly(page, userOf(caseId));
  46  |   await moveTo(page, `/capture-inbox/${await saveEmail(page, authorization, caseId)}`);
  47  |   await waitForReview(page);
  48  | }
  49  | 
  50  | interface Listed { id: string; title: string }
  51  | 
  52  | async function listedItems(page: Page, authorization: string): Promise<Listed[]> {
  53  |   const reply = await page.request.get(`${webOrigin}/api/v1/capture/items`, { headers: { authorization }, ignoreHTTPSErrors: true });
  54  |   return ((await reply.json()) as { items: Listed[] }).items;
  55  | }
  56  | 
  57  | /** The ids of items found by title, kept so that the second size can reopen one that the first size closed. */
  58  | const foundIds = new Map<string, string>();
  59  | 
  60  | async function openByTitle(page: Page, authorization: string, title: string): Promise<void> {
  61  |   const id = foundIds.get(title) ?? (await listedItems(page, authorization)).find((item) => item.title === title)!.id;
  62  |   foundIds.set(title, id);
  63  |   await moveTo(page, `/capture-inbox/${id}`);
  64  | }
  65  | 
  66  | /** Adds the pack's good meeting note and returns the item's id. */
  67  | async function addNote(page: Page, authorization: string): Promise<string> {
  68  |   const reply = await page.request.post(`${webOrigin}/api/v1/capture/notes`, {
  69  |     headers: { authorization, "idempotency-key": randomUUID() },
  70  |     data: { text: GOOD_NOTE }, ignoreHTTPSErrors: true,
  71  |   });
  72  |   return ((await reply.json()) as { itemId: string }).itemId;
  73  | }
  74  | 
  75  | /** Adds a colleague and gives each person a role, choosing the sensitivity too. */
  76  | async function completeThePeople(page: Page): Promise<void> {
  77  |   const form = page.getByRole("region", { name: "Review record" });
  78  |   await form.getByLabel("Add someone").fill("Synth Internal");
  79  |   await form.getByRole("button", { name: "Search", exact: true }).click();
  80  |   await form.getByRole("button", { name: /^Add Synth Internal/ }).first().click();
  81  |   await form.getByLabel(/^Role for Synth Internal/).selectOption({ label: "Distributor" });
  82  |   await form.getByLabel("Sensitivity (Required)").selectOption("general");
  83  | }
  84  | 
  85  | /** One state of §3: its picture id, how to reach it, and whether the whole page is pictured as well. */
  86  | interface State {
  87  |   id: string;
  88  |   reach: (page: Page) => Promise<void>;
  89  |   wholePageToo?: boolean;
  90  |   alsoDarkAndContrast?: boolean;
  91  | }
  92  | 
  93  | const STATES: State[] = [
  94  |   // The empty inbox comes first: the engager has no item yet.
  95  |   {
  96  |     id: "CAP-02", reach: async (page) => {
  97  |       await signInQuietly(page, userOf(ENGAGER));
  98  |       await moveTo(page, "/capture-inbox");
> 99  |       await expect(page.getByText(/^Nothing to confirm\./)).toBeVisible();
      |                                                             ^ Error: expect(locator).toBeVisible() failed
  100 |     },
  101 |   },
  102 |   {
  103 |     id: "CAP-01", reach: async (page) => {
  104 |       await signInQuietly(page, userOf(LEAD));
  105 |       // The list never answers, so the page stays loading.
  106 |       await page.route("**/api/v1/capture/items?*", () => undefined);
  107 |       await moveTo(page, "/capture-inbox");
  108 |       await expect(page.getByText("Loading your capture inbox…")).toBeVisible();
  109 |     },
  110 |   },
  111 |   {
  112 |     id: "CAP-inbox", reach: async (page) => {
  113 |       await signInQuietly(page, userOf(LEAD));
  114 |       await moveTo(page, "/capture-inbox");
  115 |       await expect(page.getByRole("option").first()).toBeVisible();
  116 |       if (page.viewportSize()!.width >= 1024) await waitForReview(page);
  117 |     },
  118 |   },
  119 |   { id: "CAP-03", wholePageToo: true, alsoDarkAndContrast: true, reach: (page) => openEmail(page) },
  120 |   {
  121 |     id: "CAP-04", wholePageToo: true, alsoDarkAndContrast: true, reach: async (page) => {
  122 |       // The one state that lets calendar matching run: the opted-in engager is offered the meeting.
  123 |       const ran = page.waitForResponse((reply) => reply.url().endsWith("/calendar-matching/runs"));
  124 |       const authorization = await signInAsCaptureUser(page, userOf("CAP-C14-it07-opted-in-and-not"));
  125 |       await ran;
  126 |       await openByTitle(page, authorization, "Feeder constraint working session");
  127 |       await waitForReview(page);
  128 |     },
  129 |   },
  130 |   {
  131 |     id: "CAP-05", wholePageToo: true, reach: async (page) => {
  132 |       const authorization = await signInQuietly(page, userOf(ENGAGER));
  133 |       await moveTo(page, `/capture-inbox/${await addNote(page, authorization)}`);
  134 |       await waitForReview(page);
  135 |     },
  136 |   },
  137 |   {
  138 |     id: "CAP-06", reach: async (page) => {
  139 |       await signInQuietly(page, userOf(ENGAGER));
  140 |       await moveTo(page, "/capture-inbox");
  141 |       await page.getByRole("button", { name: "Add notes" }).click();
  142 |       await page.getByRole("dialog").getByLabel("Notes").fill(GOOD_NOTE);
  143 |     },
  144 |   },
  145 |   {
  146 |     id: "CAP-07", reach: async (page) => {
  147 |       await openEmail(page);
  148 |       await page.getByLabel("Sensitivity (Required)").selectOption("general");
  149 |       await page.getByRole("button", { name: "Confirm and save" }).click();
  150 |       await expect(page.getByTestId("field-error").first()).toBeVisible();
  151 |       await page.getByTestId("field-error").first().scrollIntoViewIfNeeded();
  152 |     },
  153 |   },
  154 |   {
  155 |     id: "CAP-08", reach: async (page) => {
  156 |       await page.route("**/api/v1/interactions/types", async (route) => {
  157 |         const reply = await route.fetch();
  158 |         await route.fulfill({ response: reply, json: { ...(await reply.json()), hiddenFields: ["notes", "stakeholderViews"] } });
  159 |       });
  160 |       await openEmail(page);
  161 |       await page.getByTestId("masked-value").last().evaluate((element) => element.scrollIntoView({ block: "center" }));
  162 |     },
  163 |   },
  164 |   {
  165 |     id: "CAP-09", reach: async (page) => {
  166 |       await page.route("**/api/v1/capture/items/*/source", (route) => route.fulfill({ json: { outcome: "unavailable" } }));
  167 |       await openEmail(page);
  168 |       await expect(page.getByText(/The original can't be opened right now/)).toBeVisible();
  169 |     },
  170 |   },
  171 |   {
  172 |     id: "CAP-10", reach: async (page) => {
  173 |       const authorization = await signInQuietly(page, userOf(ENGAGER));
  174 |       await moveTo(page, `/capture-inbox/${await addNote(page, authorization)}`);
  175 |       await waitForReview(page);
  176 |       await page.getByLabel("Title (Required)").fill("Depot connection staging catch-up");
  177 |       await page.getByLabel("Type (Required)").selectOption({ label: "Call" });
  178 |       await completeThePeople(page);
  179 |       await page.getByRole("region", { name: "Review record" }).getByLabel("Add someone").fill("Faraday");
  180 |       await page.getByRole("button", { name: "Search", exact: true }).click();
  181 |       await page.getByRole("button", { name: /^Add Cecily Faraday/ }).first().click();
  182 |       await page.getByLabel(/^Role for Cecily Faraday/).selectOption({ index: 1 });
  183 |       await page.getByRole("button", { name: "Confirm and save" }).click();
  184 |       await expect(page.getByText("Saved as an interaction.")).toBeVisible();
  185 |     },
  186 |   },
  187 |   {
  188 |     id: "CAP-11", reach: async (page) => {
  189 |       await openByTitle(page, await signInQuietly(page, SECOND_ATTENDEE()), "Household program coordination");
  190 |       await expect(page.getByText(/^Already recorded\./)).toBeVisible();
  191 |     },
  192 |   },
  193 |   {
  194 |     id: "CAP-11b", reach: async (page) => {
  195 |       await openByTitle(page, await signInQuietly(page, SECOND_ATTENDEE()), "Hardship program design review");
  196 |       await waitForReview(page);
  197 |       await expect(page.getByText(/^Already recorded by/)).toBeVisible();
  198 |     },
  199 |   },
```