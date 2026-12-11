# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: capture-screenshots.spec.ts >> CAP-12 at 1440
- Location: tests/e2e/capture-screenshots.spec.ts:310:5

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: getByRole('region', { name: 'Documents' })
Expected substring: "Not stored yet"
Error: strict mode violation: getByRole('region', { name: 'Documents' }) resolved to 2 elements:
    1) <section aria-label="Documents" class="theme-card interaction-card">…</section> aka getByRole('region', { name: 'Documents', exact: true })
    2) <section class="theme-card" aria-labelledby="_r_5_" data-testid="documents-tab">…</section> aka getByTestId('documents-tab')

Call log:
  - Expect "toContainText" getByRole('region', { name: 'Documents' }) with timeout 5000ms
  - waiting for getByRole('region', { name: 'Documents' })

```

# Page snapshot

```yaml
- generic [ref=f2e3]:
  - link "Skip to main content" [ref=f2e4] [cursor=pointer]:
    - /url: "#main-content"
  - banner [ref=f2e5]:
    - paragraph [ref=f2e6]:
      - text: Workspace /
      - strong [ref=f2e7]: Interaction
    - button "Search people, records and topics" [ref=f2e8]
    - status "Environment" [ref=f2e14]:
      - generic [ref=f2e15]: "Mode: simulated"
      - note [ref=f2e16]:
        - img "Simulated" [ref=f2e17]: "!"
        - generic [ref=f2e18]: SIMULATED DATA
    - button "Ask" [ref=f2e19]
    - link "Capture inbox 28" [ref=f2e25] [cursor=pointer]:
      - /url: /capture-inbox
      - text: Capture inbox
      - generic [ref=f2e26]: "28"
    - button "Create" [ref=f2e28]: + Create
    - button "User menu, Shan Zhu" [ref=f2e30]:
      - generic [aria-hidden] [ref=f2e31]: SZ
      - generic [ref=f2e32]: Shan Zhu
  - generic [ref=f2e33]:
    - generic [ref=f2e34]:
      - img "Placeholder logo" [ref=f2e35]: S
      - generic [ref=f2e36]:
        - generic [ref=f2e37]: Stakeholder Hub (placeholder)
        - generic [ref=f2e38]: Relationship intelligence
    - navigation "Main" [ref=f2e39]:
      - button "Collapse menu" [expanded] [ref=f2e40]
      - generic [ref=f2e41]:
        - heading [level=2] [ref=f2e42]:
          - button "My work" [expanded] [ref=f2e43]
        - list [ref=f2e47]:
          - listitem [ref=f2e48]:
            - link "Home" [ref=f2e49] [cursor=pointer]:
              - /url: /
          - listitem [ref=f2e55]:
            - link "Capture inbox" [ref=f2e56] [cursor=pointer]:
              - /url: /capture-inbox
          - listitem [ref=f2e62]:
            - link "Commitments" [ref=f2e63] [cursor=pointer]:
              - /url: /my-commitments
          - listitem [ref=f2e69]:
            - link "Activity feed" [ref=f2e70] [cursor=pointer]:
              - /url: /feed
      - generic [ref=f2e76]:
        - heading [level=2] [ref=f2e77]:
          - button "Relationships" [expanded] [ref=f2e78]
        - list [ref=f2e82]:
          - listitem [ref=f2e83]:
            - link "Stakeholders" [ref=f2e84] [cursor=pointer]:
              - /url: /stakeholders
          - listitem [ref=f2e90]:
            - link "Organisations" [ref=f2e91] [cursor=pointer]:
              - /url: /organisations
          - listitem [ref=f2e97]:
            - link "Priority map" [ref=f2e98] [cursor=pointer]:
              - /url: /priority-map
      - generic [ref=f2e104]:
        - heading [level=2] [ref=f2e105]:
          - button "Engagement" [expanded] [ref=f2e106]
        - list [ref=f2e110]:
          - listitem [ref=f2e111]:
            - link "Interactions" [ref=f2e112] [cursor=pointer]:
              - /url: /interactions
          - listitem [ref=f2e118]:
            - link "Issues" [ref=f2e119] [cursor=pointer]:
              - /url: /issues
          - listitem [ref=f2e125]:
            - link "Positions" [ref=f2e126] [cursor=pointer]:
              - /url: /positions
          - listitem [ref=f2e132]:
            - link "Risks" [ref=f2e133] [cursor=pointer]:
              - /url: /risks
          - listitem [ref=f2e139]:
            - link "Accountability" [ref=f2e140] [cursor=pointer]:
              - /url: /accountability
      - generic [ref=f2e146]:
        - heading [level=2] [ref=f2e147]:
          - button "Insight" [expanded] [ref=f2e148]
        - list [ref=f2e152]:
          - listitem [ref=f2e153]:
            - link "Dashboards" [ref=f2e154] [cursor=pointer]:
              - /url: /dashboards
          - listitem [ref=f2e160]:
            - link "Briefings" [ref=f2e161] [cursor=pointer]:
              - /url: /briefings
    - button "Your account, Shan Zhu, SRIH Engager" [ref=f2e168]:
      - generic [aria-hidden] [ref=f2e169]: SZ
      - generic [ref=f2e170]:
        - generic [ref=f2e171]: Shan Zhu
        - generic [ref=f2e172]: SRIH Engager
  - main [ref=f2e173]:
    - heading "Interaction" [active] [level=1] [ref=f2e174]
    - article [ref=f2e175]:
      - generic [ref=f2e176]:
        - generic [ref=f2e182]:
          - heading "Household program coordination" [level=2] [ref=f2e183]:
            - generic [ref=f2e184]:
              - text: Household program coordination
              - generic [ref=f2e185]: Household program coordination
          - paragraph [ref=f2e186]:
            - generic [ref=f2e187]: Briefing
            - generic [ref=f2e188]: Confirmed
          - generic [ref=f2e194]:
            - generic [ref=f2e195]:
              - term [ref=f2e196]: "Date and time:"
              - definition [ref=f2e197]: 8 Dec 2026, 11:00 am
            - generic [ref=f2e198]:
              - term [ref=f2e199]: "Owner:"
              - definition [ref=f2e200]: Anh Lawson
        - region "Follow-up work" [ref=f2e202]:
          - button "Add commitment" [ref=f2e203]
      - generic [ref=f2e204]:
        - heading "People" [level=3] [ref=f2e205]
        - generic [ref=f2e206]:
          - table "Participants and roles" [ref=f2e208]:
            - caption [ref=f2e209]: Participants and roles
            - rowgroup [ref=f2e210]:
              - row [ref=f2e211]:
                - columnheader "Participant" [ref=f2e212]
                - columnheader "Organisation" [ref=f2e213]
                - columnheader "Role in this interaction" [ref=f2e214]
            - rowgroup [ref=f2e215]:
              - row [ref=f2e216]:
                - rowheader "Amelia Colbert" [ref=f2e217]
                - cell "Fleet Transition Branch" [ref=f2e218]
                - cell "Policy setter" [ref=f2e219]
              - row [ref=f2e222]:
                - rowheader "Synth InternalRET" [ref=f2e223]
                - cell [ref=f2e224]
                - cell "Distributor" [ref=f2e225]
          - paragraph [ref=f2e228]: Roles apply to this interaction.
      - generic [ref=f2e229]:
        - heading "Summary" [level=3] [ref=f2e230]
        - paragraph [ref=f2e231]: Coordination of the household program, recorded from the capture inbox.
      - generic [ref=f2e232]:
        - heading "Notes" [level=3] [ref=f2e233]
        - text: Nothing recorded.
      - generic [ref=f2e234]:
        - heading "Decisions" [level=3] [ref=f2e235]
        - text: Nothing recorded.
      - generic [ref=f2e236]:
        - heading "Outcomes" [level=3] [ref=f2e237]
        - text: Nothing recorded.
      - generic [ref=f2e238]:
        - heading "Stakeholder views" [level=3] [ref=f2e239]
        - text: Nothing recorded.
      - generic [ref=f2e240]:
        - heading "Source" [level=3] [ref=f2e241]
        - paragraph [ref=f2e242]: Calendar event
        - button "View source" [ref=f2e244]
      - region "Documents" [ref=f2e245]:
        - heading "Documents" [level=3] [ref=f2e246]
        - list [ref=f2e247]:
          - listitem [ref=f2e248]: "letter-depot-connection-staging.txt: Not stored yet. It will be stored while you are signed in."
          - listitem [ref=f2e249]: "12 more files: Not stored yet."
      - region "Documents (0)" [ref=f2e250]:
        - generic [ref=f2e251]:
          - heading "Documents (0)" [level=2] [ref=f2e252]
          - generic [ref=f2e253]:
            - button "Upload" [ref=f2e254]
            - button "Link a document" [ref=f2e255]
        - generic [ref=f2e256]:
          - generic [ref=f2e257]:
            - generic [ref=f2e258]: Search titles
            - searchbox "Search titles" [ref=f2e262]
          - generic [ref=f2e263]:
            - generic [ref=f2e264]: Document type
            - combobox "Document type" [ref=f2e265]:
              - option "Any" [selected]
          - generic [ref=f2e266]:
            - generic [ref=f2e267]: Topic
            - combobox "Topic" [ref=f2e268]:
              - option "Any" [selected]
          - generic [ref=f2e269]:
            - generic [ref=f2e270]: Role
            - combobox "Role" [ref=f2e271]:
              - option "Any" [selected]
          - generic [ref=f2e272]:
            - generic [ref=f2e273]: Document date from
            - textbox "Document date from" [ref=f2e274]
          - generic [ref=f2e275]:
            - generic [ref=f2e276]: Document date to
            - textbox "Document date to" [ref=f2e277]
          - generic [ref=f2e278]:
            - switch "Include archived" [ref=f2e279]
            - generic [ref=f2e280]: Include archived
            - generic [aria-hidden] [ref=f2e281]: "Off"
        - paragraph [ref=f2e287]: No documents yet.
  - contentinfo [ref=f2e288]:
    - paragraph [ref=f2e289]:
      - generic [ref=f2e290]:
        - text: Help
        - generic [ref=f2e291]: Placeholder
      - generic [aria-hidden] [ref=f2e292]: ·
      - generic [ref=f2e293]:
        - text: "Placeholder support contact: support@hub-sim.example"
        - generic [ref=f2e294]: Placeholder
      - generic [aria-hidden] [ref=f2e295]: ·
      - button "Privacy notice" [ref=f2e296]
      - generic [aria-hidden] [ref=f2e297]: ·
      - generic [ref=f2e298]: Version local
    - paragraph [ref=f2e299]:
      - text: Placeholder acknowledgement of Country. The client sets the real text.
      - generic [ref=f2e300]: Placeholder
    - paragraph [ref=f2e301]: Placeholder text; the client sets these.
```

# Test source

```ts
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
  200 |   {
  201 |     id: "CAP-12", reach: async (page) => {
  202 |       await page.route("**/api/v1/capture/interactions/*/attachment-status", (route) => route.fulfill({
  203 |         json: { attachments: [{ name: "letter-depot-connection-staging.txt", state: "waiting" }], moreFiles: { count: 12, state: "waiting" } },
  204 |       }));
  205 |       await openByTitle(page, await signInQuietly(page, SECOND_ATTENDEE()), "Household program coordination");
  206 |       await page.getByRole("link", { name: "Open the interaction" }).click();
  207 |       const documents = page.getByRole("region", { name: "Documents" });
> 208 |       await expect(documents).toContainText("Not stored yet");
      |                               ^ Error: expect(locator).toContainText(expected) failed
  209 |       await documents.scrollIntoViewIfNeeded();
  210 |     },
  211 |   },
  212 |   {
  213 |     id: "CAP-13", reach: async (page) => {
  214 |       await page.route("**/api/v1/capture/notes", (route) => route.fulfill({
  215 |         status: 403, contentType: "application/problem+json",
  216 |         json: { type: "urn:srih:problem:not_allowed", status: 403, field: "notes_not_allowed", detail: "Your role cannot add notes." },
  217 |       }));
  218 |       await signInQuietly(page, userOf(ENGAGER));
  219 |       await moveTo(page, "/capture-inbox");
  220 |       await page.getByRole("button", { name: "Add notes" }).click();
  221 |       const dialog = page.getByRole("dialog");
  222 |       await dialog.getByLabel("Notes").fill("Met the depot team.");
  223 |       await dialog.getByRole("button", { name: "Add to capture inbox" }).click();
  224 |       await expect(dialog.getByRole("alert")).toBeVisible();
  225 |     },
  226 |   },
  227 |   {
  228 |     id: "CAP-14", reach: async (page) => {
  229 |       await page.route("**/api/v1/capture/items/*/review", async (route) => {
  230 |         const reply = await route.fetch();
  231 |         const review = await reply.json() as { marks: string[] };
  232 |         await route.fulfill({ response: reply, json: { ...review, noteText: null, canConfirm: false, marks: [...review.marks, "note_masked"] } });
  233 |       });
  234 |       const authorization = await signInQuietly(page, userOf(ENGAGER));
  235 |       await moveTo(page, `/capture-inbox/${await addNote(page, authorization)}`);
  236 |       await waitForReview(page);
  237 |     },
  238 |   },
  239 |   {
  240 |     id: "CAP-15", wholePageToo: true, alsoDarkAndContrast: true, reach: async (page) => {
  241 |       // §3 pictures the card with matching off. The user with a rate history is opted in, so the page is told "off".
  242 |       await page.route("**/api/v1/capture/calendar-matching", async (route) => {
  243 |         // Only the state: the hub sends no "on since" date for matching that is off.
  244 |         await route.fulfill({ response: await route.fetch(), json: { state: "off" } });
  245 |       });
  246 |       await signInQuietly(page, userOf("CAP-C34-capture-history-for-rate", 1));
  247 |       await moveTo(page, "/profile");
  248 |       await expect(page.getByRole("region", { name: "Your capture rate" })).toContainText("Matched");
  249 |     },
  250 |   },
  251 |   {
  252 |     id: "CAP-16", reach: async (page) => {
  253 |       await openEmail(page, "CAP-C05-automatic-reply");
  254 |     },
  255 |   },
  256 |   { id: "CAP-16b", reach: (page) => openEmail(page, "CAP-C06-non-stakeholder-email") },
  257 |   {
  258 |     id: "CAP-17", reach: async (page) => {
  259 |       await page.route("**/api/v1/capture/items/*/review", async (route) => {
  260 |         const reply = await route.fetch();
  261 |         const review = await reply.json() as { marks: string[] };
  262 |         await route.fulfill({ response: reply, json: { ...review, marks: [...review.marks, "meeting_cancelled"] } });
  263 |       });
  264 |       const authorization = await signInQuietly(page, userOf(LEAD));
  265 |       await openByTitle(page, authorization, "Regulatory timetable review");
  266 |       await waitForReview(page);
  267 |     },
  268 |   },
  269 | ];
  270 | 
  271 | const SHIPPED_STATES: State[] = [
  272 |   {
  273 |     id: "CAP-18", reach: async (page) => {
  274 |       await signInAsCaptureUser(page, userOf(ENGAGER));
  275 |       await moveTo(page, "/profile");
  276 |       await expect(page.getByText(/^Calendar matching is not switched on yet/)).toBeVisible();
  277 |     },
  278 |   },
  279 | ];
  280 | 
  281 | async function shoot(page: Page, name: string): Promise<void> {
  282 |   await page.mouse.move(0, 0);
  283 |   await page.screenshot({ path: `${folder}/${name}.png`, animations: "disabled" });
  284 | }
  285 | 
  286 | /**
  287 |  * The whole page in one picture. The window is made as tall as the page, so the bars fixed at the foot sit at the foot
  288 |  * and not half way down, as a browser's own full-page picture draws them.
  289 |  */
  290 | async function shootWholePage(page: Page, name: string): Promise<void> {
  291 |   const size = page.viewportSize()!;
  292 |   const height = await page.evaluate(() => document.documentElement.scrollHeight);
  293 |   await page.setViewportSize({ width: size.width, height });
  294 |   await shoot(page, name);
  295 |   await page.setViewportSize(size);
  296 | }
  297 | 
  298 | /** The app draws dark and contrast only inside a Teams tab (F-010 FR-028), so the picture applies the same values. */
  299 | async function wearValueSet(page: Page, set: "dark" | "contrast"): Promise<void> {
  300 |   const values: Record<string, string> = {};
  301 |   const collector = { style: { setProperty: (name: string, value: string) => { values[name] = value; } } };
  302 |   applyTokens(set, {}, collector as unknown as HTMLElement);
  303 |   await page.evaluate((properties) => {
  304 |     for (const [name, value] of Object.entries(properties)) document.documentElement.style.setProperty(name, value);
  305 |   }, values);
  306 | }
  307 | 
  308 | for (const state of RUN === "shipped" ? SHIPPED_STATES : STATES) {
```