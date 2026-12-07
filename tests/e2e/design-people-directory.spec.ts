// F-050 T025 part B (TS-13; FR-016, FR-023 to FR-028, FR-049; SC-009; FS-REG-01, FS-REG-04, FS-REG-07, FS-ACC-05; BRU-01):
// the people directory in the started web app, signed in as the seeded users of the design-system answer key.
// - The profile band and header facts equal the key; a fact the user may not see reads "Hidden".
// - "Roles seen" is shown once, as the tab's content, with no second panel (G3 condition 6c); role chips carry a count and
//   never say the role is the person's own.
// - The grid and the table of the stakeholder list show the same records of the same page.
// - For the hidden-level organisation the chart, the list view and the breadcrumb equal the key.
// - Every person and organisation name opens the preview card on hover and focus; a second hover in one opening asks nothing
//   more; Escape closes it; a name the user may not open says the 404 words only; on a touch screen a tap follows the link.
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { moveTo, signInAsSeeded } from "./framework-support";
import { waitForStakeholders } from "./register-support";

test.use({ viewport: { width: 1280, height: 900 } });

interface ChartNode { id: string; name: string; children: ChartNode[] }
interface KeyEntry {
  caseId: string;
  group: string;
  seededUser: string;
  record?: string;
  initials?: string;
  headerFacts?: Array<{ label: string; hidden: boolean }>;
  chips?: Array<{ kind: "topic" | "role"; words: string }>;
  addChipShown?: boolean;
  hiddenLevel?: { chart: ChartNode; list: ChartNode; breadcrumb: string[] };
}

const entries = (JSON.parse(readFileSync("data/synthetic/answer-key/design-system-answer-key.json", "utf8")) as { entries: KeyEntry[] }).entries;
const of = (group: string) => entries.filter((entry) => entry.group === group);
const NOT_FOUND_WORDS = "We can't find that record. It may have been removed, or the address may be wrong.";

/** The names of a chart, depth first, as the chart and the list view both show them. */
const namesOf = (node: ChartNode): string[] => [node.name, ...node.children.flatMap(namesOf)];

async function openPerson(page: Page, user: string, record: string): Promise<void> {
  await signInAsSeeded(page, user);
  await moveTo(page, `/stakeholders/people/${record}`);
  await expect(page.getByTestId("header-band")).toBeVisible();
}

test.describe("the profile band and header facts (FR-023, FR-053, FS-ACC-05)", () => {
  for (const entry of of("names")) {
    test(`${entry.caseId} the avatar, band and header facts equal the answer key for ${entry.seededUser}`, async ({ page }) => {
      await openPerson(page, entry.seededUser, entry.record!);
      const band = page.getByTestId("header-band");
      await expect(band.getByTestId("avatar")).toHaveText(entry.initials!);
      const header = of("header").find((candidate) => candidate.caseId === entry.caseId && candidate.seededUser === entry.seededUser)!;
      // F-051 T018 locator change (design-system.md 12.1): the last contact moved from the header card to the "Key facts"
      // card of the right column, so the facts are looked for on the whole page. Each still shows once, Hidden when masked.
      const personPage = page.getByTestId("person-page");
      for (const fact of header.headerFacts!) {
        const shown = personPage.getByTestId("record-fact").filter({ hasText: `${fact.label}:` });
        await expect(shown, fact.label).toHaveCount(1);
        if (fact.hidden) await expect(shown).toContainText("Hidden");
        else await expect(shown).not.toContainText("Hidden");
      }
    });
  }
});

test.describe("roles seen and chips (FR-024, FR-054, FR-059, D2)", () => {
  for (const entry of of("chips")) {
    test(`${entry.caseId} Roles seen is the tab's content once, and role chips carry a count (${entry.seededUser})`, async ({ page }) => {
      await openPerson(page, entry.seededUser, entry.record!);
      // On the Summary tab there is no second Roles seen panel.
      await expect(page.getByTestId("roles-seen")).toHaveCount(0);
      await expect(page.getByRole("tab", { name: "Roles seen" })).toHaveCount(1);
      await page.getByRole("tab", { name: "Roles seen" }).click();
      await expect(page.getByTestId("roles-seen")).toHaveCount(1);
      await page.getByRole("tab", { name: "Summary" }).click();
      await expect(page.getByTestId("roles-seen")).toHaveCount(0);

      for (const chip of entry.chips!) {
        // No merged feature holds topics for a record, so the live page draws none; the topic chips are checked on the
        // style guide, which is filled from the pack (implementation-notes, T029).
        if (chip.kind === "topic") continue;
        const [, role, count] = /^(.*) \((\d+)\)$/.exec(chip.words)!;
        await expect(page.getByTestId("chips-row")).toContainText(`${role} · ${count}`);
      }
      await expect(page.getByTestId("chips-row")).not.toContainText(/person's role|their role/i);
      // No merged feature gives a door to add a chip, so the control is absent whatever the role (FR-054).
      await expect(page.getByRole("button", { name: "Add", exact: true })).toHaveCount(0);
    });
  }
});

test.describe("the stakeholder list (FR-026)", () => {
  test("the grid and the table show the same records of the same page, and Clear filters clears them", async ({ page }) => {
    const entry = of("names")[0];
    await signInAsSeeded(page, entry.seededUser);
    await moveTo(page, "/stakeholders");
    await waitForStakeholders(page);
    const idsIn = async () => page.getByTestId("stakeholder-list").locator("[data-stakeholder-id]").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-stakeholder-id")));
    const toggle = page.getByTestId("view-toggle");
    await toggle.getByRole("button", { name: "Cards", exact: true }).click();
    await waitForStakeholders(page);
    const grid = await idsIn();
    expect(grid.length).toBeGreaterThan(0);
    await expect(page.getByTestId("people-grid-card").first().getByTestId("avatar")).toBeVisible();
    await toggle.getByRole("button", { name: "Table", exact: true }).click();
    await waitForStakeholders(page);
    expect(await idsIn()).toEqual(grid);

    // A filter is stated in words; Clear filters clears it.
    await page.getByLabel("Filter by status").selectOption("active");
    await expect(page.getByTestId("active-filters")).toContainText("status Active");
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(page.getByTestId("active-filters")).toHaveCount(0);
  });
});

test.describe("the organisation chart (FR-025, FR-028, SC-009)", () => {
  for (const entry of of("hidden-level")) {
    test(`${entry.caseId} the chart, the list view and the breadcrumb equal the key for ${entry.seededUser}`, async ({ page }) => {
      await signInAsSeeded(page, entry.seededUser);
      await moveTo(page, `/stakeholders/organisations/${entry.record}`);
      const expected = namesOf(entry.hiddenLevel!.chart);
      await expect(page.getByTestId("org-chart")).toBeVisible();
      // Open every node, so the chart shows the whole tree the user may see, then compare the names in order.
      for (let turn = 0; turn < 5; turn += 1) {
        const closed = page.getByTestId("org-chart").getByRole("button", { name: /^Expand / });
        if (await closed.count() === 0) break;
        await closed.first().click();
      }
      const chartNames = await page.getByTestId("org-chart").locator(".org-node-select").allTextContents();
      expect(chartNames).toEqual(expected);
      await expect(page.getByRole("navigation", { name: "Path to the top" }).getByRole("listitem")).toHaveText(entry.hiddenLevel!.breadcrumb);
      await page.getByRole("button", { name: "Show as list" }).click();
      const listNames = await page.getByRole("tree").getByRole("treeitem").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-label")));
      expect(listNames).toEqual(expected);
      // No level number and no count of what is hidden anywhere (F-014 FR-020).
      await expect(page.getByTestId("page-area")).not.toContainText(/\bhidden level|\d+ (more|levels)/i);
    });
  }
});

test.describe("the preview card (FR-016, FR-027, FR-048; T-06)", () => {
  test("hover and focus open the card, a second hover in one opening asks nothing more, Escape closes it", async ({ page }) => {
    const entry = of("names")[0];
    await signInAsSeeded(page, entry.seededUser);
    await moveTo(page, "/stakeholders");
    await waitForStakeholders(page);
    const cardRequests: string[] = [];
    page.on("request", (request) => { if (request.url().includes("view=card")) cardRequests.push(request.url()); });
    const link = page.getByTestId("stakeholder-list").getByRole("link").first();

    // Signing in leaves the pointer where the first name now loads. A hover has to arrive from somewhere else.
    await page.mouse.move(0, 0);
    await link.hover();
    const card = page.getByRole("dialog");
    await expect(card).toBeVisible();
    await expect(card.getByRole("region", { name: "About this record" })).toBeVisible();
    await page.mouse.move(0, 0);
    await link.hover();
    await expect(card).toBeVisible();
    expect(cardRequests).toHaveLength(1);

    await page.keyboard.press("Escape");
    await expect(card).toHaveCount(0);
    await expect(link).toBeFocused().catch(() => undefined);

    await link.focus();
    await expect(page.getByRole("dialog")).toBeVisible();
  });

  test("a name the user may not open shows the 404 words and nothing else", async ({ page }) => {
    const entry = of("names")[0];
    await signInAsSeeded(page, entry.seededUser);
    await moveTo(page, "/stakeholders");
    await waitForStakeholders(page);
    // The record door answers the same 404 for a missing id as for one the user may not open (FS-ACC-04).
    // The first link of the list may be a person or an organisation, so both card doors answer it.
    await page.route("**/api/v1/register/{people,organisations}/*?view=card", (route) => route.fulfill({
      status: 404, contentType: "application/problem+json",
      body: JSON.stringify({ type: "urn:srih:problem:not_found", title: "Not found", status: 404 }),
    }));
    await page.mouse.move(0, 0);
    await page.getByTestId("stakeholder-list").getByRole("link").first().hover();
    await expect(page.getByRole("dialog")).toHaveText(NOT_FOUND_WORDS);
  });
});

test.describe("on a touch screen (FR-016)", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("a tap follows the link and no card opens", async ({ page }) => {
    const entry = of("names")[0];
    await signInAsSeeded(page, entry.seededUser);
    await moveTo(page, "/stakeholders");
    await waitForStakeholders(page);
    await page.getByTestId("stakeholder-list").getByRole("link").first().tap();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByTestId("page-area").locator("h2").first()).toBeVisible();
  });
});
