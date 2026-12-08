// T028 (TS-16 to TS-21; FR-016 to FR-021, FR-043, FR-044, FS-ACC-02, FS-ACC-04, FS-ACC-05): the record page building
// block on the simulated-only proving record page of the started web app. What the page shows is checked against the
// record door's own reply (captured from the network) and the seeds' answer keys, never against values typed here.
import { expect, test, type Page, type Response } from "@playwright/test";
import { frameworkKey, pageIds, provingList, userWithMaskedFields, userWithMostRecords } from "../helpers/framework-key";
import { userWithoutColumnProfile } from "../helpers/record-doors";
import { moveTo, readerOf, seedRows, signInAsSeeded, webMode } from "./framework-support";

test.skip(webMode() !== "simulated", "The proving pages exist in the simulated build only.");

const NOT_FOUND = "We can't find that record. It may have been removed, or the address may be wrong.";
const SENSITIVITY_CODE = { general: 100000000, sensitive: 100000001, restricted: 100000002 } as const;
const reader = () => userWithMostRecords("issue");

interface ReadRecord { allowedActions: string[]; maskedFields: string[]; sensitivity: string; fields: Record<string, unknown> }

/** Opens a record page and returns the record door's reply the page used. */
async function openRecord(page: Page, table: string, id: string): Promise<ReadRecord> {
  const reply = page.waitForResponse((response) => new URL(response.url()).pathname === `/api/v1/records/${table}/${id}` && response.request().method() === "GET");
  await moveTo(page, `/framework/records/${table}/${id}`);
  const body = await (await reply).json() as ReadRecord;
  await expect(page.getByTestId("record-header")).toBeVisible();
  return body;
}

/** An issue a key user sees at the given sensitivity, with that user. */
function issueAt(level: keyof typeof SENSITIVITY_CODE): { user: string; id: string } | undefined {
  const codes = new Map(seedRows("srih_issues").map((row) => [String(row.srih_issueid), row.srih_sensitivity]));
  for (const entry of provingList("issue").users) {
    const id = entry.visible.map((row) => row.id).find((candidate) => codes.get(candidate) === SENSITIVITY_CODE[level]);
    if (id !== undefined) return { user: entry.user, id };
  }
  return undefined;
}

test.describe("TS-16 header, action bar, tabs, sections, status bar and layout", () => {
  test("the header shows icon or initials, name, type, status in icon and word, and at most 4 facts", async ({ page }) => {
    await signInAsSeeded(page, reader().user);
    await openRecord(page, "issue", pageIds(reader(), 1)[0]);
    const header = page.getByTestId("record-header");
    await expect(header.getByTestId("record-icon")).toBeVisible();
    await expect(header.getByTestId("record-name")).not.toBeEmpty();
    await expect(header.getByTestId("record-type")).toHaveText("Issue");
    await expect(header.getByTestId("record-status").locator("[data-icon]")).toHaveCount(1);
    await expect(header.getByTestId("record-status")).toHaveText(/[A-Z][a-z]+/);
    expect(await header.getByTestId("record-fact").count()).toBeLessThanOrEqual(4);
    await expect(page.getByTestId("record-actions")).toBeVisible();
  });

  test("the 200-character organisation name is shortened in the header, with the full name on focus and for a screen reader", async ({ page }) => {
    const longest = seedRows("accounts").sort((a, b) => String(b.name).length - String(a.name).length)[0];
    const name = String(longest.name);
    expect(name.length).toBe(200);
    const user = readerOf(String(longest.accountid));
    expect(user, "a seeded reader of the long-named organisation").toBeDefined();
    await signInAsSeeded(page, user!);
    await openRecord(page, "organisation", String(longest.accountid));
    const shown = page.getByTestId("record-name").getByTestId("truncated-visible");
    await expect(shown).toHaveText(/…$/);
    await expect(page.getByTestId("record-name").getByTestId("truncated-full")).toHaveText(name);
    await page.getByTestId("record-name").getByTestId("truncated-text").focus();
    await expect(shown).toHaveText(name);
  });

  test("Summary is the first tab; sections collapse and expand by keyboard and pointer; fields sit in two columns", async ({ page }) => {
    await signInAsSeeded(page, reader().user);
    await openRecord(page, "issue", pageIds(reader(), 1)[0]);
    const tabs = page.getByRole("tab");
    await expect(tabs.first()).toHaveText("Summary");
    expect(await tabs.count()).toBeGreaterThan(1);
    await tabs.nth(1).click();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    await tabs.first().click();

    const toggle = page.getByTestId("detail-section-toggle").first();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Space");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("Enter");

    const fields = page.getByTestId("detail-section").first().getByTestId("detail-field");
    const first = await fields.nth(0).boundingBox();
    const second = await fields.nth(1).boundingBox();
    expect(Math.abs(first!.y - second!.y)).toBeLessThan(2);
    expect(second!.x).toBeGreaterThan(first!.x);
  });

  test("the status bar sits at the foot and holds the save indicator", async ({ page }) => {
    await signInAsSeeded(page, reader().user);
    await openRecord(page, "issue", pageIds(reader(), 1)[0]);
    const bar = page.getByTestId("record-status-bar");
    await expect(bar.getByTestId("save-status")).toBeAttached();
    const barBox = await bar.boundingBox();
    const sectionsBox = await page.getByTestId("detail-section").last().boundingBox();
    expect(barBox!.y).toBeGreaterThan(sectionsBox!.y);
  });

  test("under 768 pixels the summary columns stack: key details, timeline, assistant", async ({ page }) => {
    await page.setViewportSize({ width: 700, height: 900 });
    await signInAsSeeded(page, reader().user);
    await openRecord(page, "issue", pageIds(reader(), 1)[0]);
    const boxes = [];
    for (const column of ["key-details", "timeline", "assistant"]) boxes.push(await page.getByTestId(`summary-column-${column}`).boundingBox());
    expect(boxes[1]!.y).toBeGreaterThan(boxes[0]!.y);
    expect(boxes[2]!.y).toBeGreaterThan(boxes[1]!.y);
  });

  test("an unfilled column is not shown", async ({ page }) => {
    const organisation = seedRows("accounts")[0];
    const user = readerOf(String(organisation.accountid))!;
    await signInAsSeeded(page, user);
    await openRecord(page, "organisation", String(organisation.accountid));
    await expect(page.getByTestId("summary-column-key-details")).toBeVisible();
    // F-016 (FR-008) fills the organisation's timeline column.
    await expect(page.getByTestId("summary-column-timeline")).toHaveCount(1);
    await expect(page.getByTestId("summary-column-assistant")).toHaveCount(0);
    // So the empty timeline column is checked on an interaction's record, which no feature fills.
    const interaction = seedRows("srih_interactions").find((row) => readerOf(String(row.srih_interactionid), (candidate) => candidate.hubUserId === user) !== undefined)!;
    await openRecord(page, "interaction", String(interaction.srih_interactionid));
    await expect(page.getByTestId("summary-column-key-details")).toBeVisible();
    await expect(page.getByTestId("summary-column-timeline")).toHaveCount(0);
    await expect(page.getByTestId("summary-column-assistant")).toHaveCount(0);
  });
});

test.describe("TS-17 actions only from allowedActions", () => {
  for (const entry of frameworkKey().lists.find((list) => list.table === "issue")!.users) {
    test(`as ${entry.user}, Edit and Export show exactly when the record's allowedActions hold them`, async ({ page }) => {
      test.skip(entry.visible.length === 0, "This user sees no issue.");
      await signInAsSeeded(page, entry.user);
      const record = await openRecord(page, "issue", entry.visible[0].id);
      const actions = page.getByTestId("record-actions");
      await expect(actions.getByRole("button", { name: "Edit", exact: true })).toHaveCount(record.allowedActions.includes("edit") ? 1 : 0);
      await expect(actions.getByRole("button", { name: "Export", exact: true })).toHaveCount(record.allowedActions.includes("export") ? 1 : 0);
    });
  }
  // The same view-only user's direct call to the proving door's edit is refused: tests/system/framework-form.test.ts
  // (TS-17 door call, T030), which starts the system with the proving door.
});

test.describe("TS-18 sensitivity", () => {
  for (const level of ["sensitive", "restricted"] as const) {
    test(`a ${level} record shows the badge with a lock and the level name`, async ({ page }) => {
      const found = issueAt(level);
      test.skip(found === undefined, `No key user sees a ${level} issue.`);
      await signInAsSeeded(page, found!.user);
      await openRecord(page, "issue", found!.id);
      const badge = page.getByTestId("record-header").getByTestId("sensitivity-badge");
      await expect(badge.locator("[data-icon='lock']")).toHaveCount(1);
      await expect(badge).toContainText(level === "sensitive" ? "Sensitive" : "Ministerial – restricted");
      await expect(page.getByTestId("record-sensitivity")).toHaveText(level === "sensitive" ? "Sensitive" : "Ministerial – restricted");
    });
  }

  test("a general record shows no badge and its level as text", async ({ page }) => {
    const found = issueAt("general")!;
    await signInAsSeeded(page, found.user);
    await openRecord(page, "issue", found.id);
    await expect(page.getByTestId("record-header").getByTestId("sensitivity-badge")).toHaveCount(0);
    await expect(page.getByTestId("record-sensitivity")).toHaveText("General");
  });
});

/** The label the proving issue page gives each field it shows (ProvingRecordPage.tsx). */
const ISSUE_FIELD_LABELS: Record<string, string> = { title: "Title", issueType: "Type", status: "Status", stateOfPlay: "State of play", description: "Description" };

test.describe("TS-19 masked fields", () => {
  test("Story 3 scenario 2: the key's user without the column profile sees each of the key's masked fields as Hidden, a lock and the sentence; the value never reaches the browser", async ({ page }) => {
    // PR feedback 1 B7: the masked fields and the user come from the framework answer key, not from this file.
    const entry = userWithMaskedFields("issue");
    const rows = new Map(seedRows("srih_issues").map((row) => [String(row.srih_issueid), row]));
    const id = entry.visible.map((row) => row.id).find((candidate) => typeof rows.get(candidate)?.srih_description === "string" && String(rows.get(candidate)?.srih_description).length > 8);
    expect(id, "an issue with a description the key's user may see").toBeDefined();
    const replies: string[] = [];
    page.on("response", (response: Response) => {
      if (new URL(response.url()).pathname.startsWith("/api/")) void response.text().then((text) => replies.push(text), () => undefined);
    });
    await signInAsSeeded(page, entry.user);
    const record = await openRecord(page, "issue", id!);
    expect([...record.maskedFields].sort()).toEqual(entry.maskedFields);
    for (const field of entry.maskedFields) {
      const shown = page.getByTestId("detail-field").filter({ hasText: ISSUE_FIELD_LABELS[field] });
      await expect(shown.getByTestId("masked-value"), field).toContainText("Hidden");
      await expect(shown.getByTestId("masked-value"), field).toContainText("You don't have access to this field.");
      await expect(shown.locator("[data-icon='lock']"), field).toHaveCount(1);
    }
    for (const text of replies) expect(text).not.toContain(String(rows.get(id!)?.srih_description));
  });

  test("for a user without the column profile each masked opinion field shows Hidden, a lock and the sentence; the value never reaches the browser", async ({ page }) => {
    const user = userWithoutColumnProfile();
    const interaction = seedRows("srih_interactions").find((row) =>
      typeof row.srih_notes === "string" && row.srih_notes.length > 8 && readerOf(String(row.srih_interactionid), (candidate) => candidate.hubUserId === user.hubUserId) !== undefined);
    expect(interaction, "an interaction with notes the user may see").toBeDefined();
    const replies: string[] = [];
    page.on("response", (response: Response) => {
      if (new URL(response.url()).pathname.startsWith("/api/")) void response.text().then((text) => replies.push(text), () => undefined);
    });
    await signInAsSeeded(page, user.hubUserId);
    const record = await openRecord(page, "interaction", String(interaction!.srih_interactionid));
    expect(record.maskedFields).toEqual(expect.arrayContaining(["notes"]));
    const notes = page.getByTestId("detail-field").filter({ hasText: "Notes" });
    await expect(notes.getByTestId("masked-value")).toContainText("Hidden");
    await expect(notes.getByTestId("masked-value")).toContainText("You don't have access to this field.");
    await expect(notes.locator("[data-icon='lock']")).toHaveCount(1);
    for (const text of replies) expect(text).not.toContain(String(interaction!.srih_notes));
  });
});

test.describe("TS-20 refused and missing", () => {
  test("a refused record and a random id by direct address show the same message with a link to Home", async ({ page }) => {
    const entry = provingList("issue").users.find((candidate) => candidate.mayNotOpen.length > 0)!;
    await signInAsSeeded(page, entry.user);
    const shown: string[] = [];
    for (const id of [entry.mayNotOpen[0], crypto.randomUUID()]) {
      await page.goto(`/framework/records/issue/${id}`);
      const message = page.getByTestId("record-not-found");
      await expect(message).toBeVisible();
      await expect(message).toContainText(NOT_FOUND);
      await expect(message.getByRole("link", { name: "Go to Home" })).toHaveAttribute("href", "/");
      shown.push(await message.innerText());
    }
    expect(shown[0]).toBe(shown[1]);
  });
});

test.describe("TS-21 quick create, why I can see this, and the palette", () => {
  test("quick create lists the allowed create actions and is hidden with none", async ({ page }) => {
    await signInAsSeeded(page, reader().user);
    // The proving entry is registered only while a proving page is shown, so open one.
    const access = page.waitForResponse((response) => new URL(response.url()).pathname === "/api/v1/me/access");
    await openRecord(page, "issue", pageIds(reader(), 1)[0]);
    const body = await (await access).json() as { actions: Record<string, string[]> };
    const mayCreate = body.actions.business?.includes("create") === true;
    await expect(page.getByTestId("quick-create")).toHaveCount(mayCreate ? 1 : 0);
    if (mayCreate) {
      await page.getByRole("button", { name: "Create" }).click();
      // The register adds "Person" and "Organisation" (F-014 CR-F014-03), listed under the same business `create` right.
      // F-016 CR-F016-04 adds "Log an interaction" and F-023 "Risk", under the same right.
      await expect(page.getByRole("menuitem")).toHaveText(["Person", "Organisation", "Log an interaction", "Risk", "New issue (proving)"]);
    }
  });

  test("Why can I see this? shows after the record's actions only when filled", async ({ page }) => {
    await signInAsSeeded(page, reader().user);
    await openRecord(page, "issue", pageIds(reader(), 1)[0]);
    const why = page.getByTestId("why-can-i-see-this");
    await expect(why).toBeVisible();
    // After the actions: later in the page's order, which is also the reading and Tab order.
    const order = await page.evaluate(() => {
      const actions = document.querySelector("[data-testid='record-actions']")!;
      const reason = document.querySelector("[data-testid='why-can-i-see-this']")!;
      return actions.compareDocumentPosition(reason) & Node.DOCUMENT_POSITION_FOLLOWING;
    });
    expect(order).toBeTruthy();
  });

  test("Why can I see this? is not shown where no feature fills it", async ({ page }) => {
    const organisation = seedRows("accounts")[0];
    await signInAsSeeded(page, readerOf(String(organisation.accountid))!);
    await openRecord(page, "organisation", String(organisation.accountid));
    await expect(page.getByTestId("why-can-i-see-this")).toHaveCount(0);
  });

  test("Ctrl+K adds Go to record and only the allowed actions; a palette action sends the same request as its button", async ({ page }) => {
    await signInAsSeeded(page, reader().user);
    const id = pageIds(reader(), 1)[0];
    const record = await openRecord(page, "issue", id);
    const buttons = await page.getByTestId("record-actions").getByRole("button").allTextContents();
    await page.keyboard.press("Control+k");
    const options = await page.getByTestId("command-palette-option").allTextContents();
    expect(options.some((option) => option.startsWith("Go to record:"))).toBe(true);
    for (const label of buttons) expect(options).toContain(label);
    if (!record.allowedActions.includes("edit")) expect(options).not.toContain("Edit");

    // Refresh by the palette, then by its button: the same request each time.
    const viaPalette = page.waitForRequest((request) => new URL(request.url()).pathname === `/api/v1/records/issue/${id}`);
    await page.getByTestId("command-palette-option").filter({ hasText: /^Refresh$/ }).click();
    const paletteRequest = await viaPalette;
    await expect(page.getByTestId("record-header")).toBeVisible();
    const viaButton = page.waitForRequest((request) => new URL(request.url()).pathname === `/api/v1/records/issue/${id}`);
    await page.getByTestId("record-actions").getByRole("button", { name: "Refresh", exact: true }).click();
    const buttonRequest = await viaButton;
    expect(buttonRequest.method()).toBe(paletteRequest.method());
    expect(buttonRequest.url()).toBe(paletteRequest.url());
  });
});
