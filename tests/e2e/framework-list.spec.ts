// T024 (TS-10 to TS-14, TS-31; FR-008 to FR-015, FR-042, FS-REG-01, BRU-10, NFR-PERF-10): the list building block on the
// simulated-only proving page of the started web app, compared with the framework answer key. The test compares what the
// page shows with the key; it never works an order or a page out itself (G3 item 9).
//
// TS-31 runs only in a web build whose profile is not simulated (`npm run test:e2e:mode-sandbox`); everything else runs
// only in the simulated build.
import { expect, test, type Page } from "@playwright/test";
import { frameworkKey, pageIds, provingList, userWithMostRecords } from "../helpers/framework-key";
import {
  captureRecordRequests, everyPage, moveTo, openProvingList, setRecordsFault, shownIds, signInAsSeeded, turnPage,
  waitForList, webMode,
} from "./framework-support";

const READ_FAILURE = "Something went wrong getting these records. Try again.";
const KEYWORD_LIMIT = "Enter 1 to 100 characters.";
const COLUMNS: Record<string, string[]> = { issue: ["title", "status"], commitment: ["title", "status", "dueDate"] };
const PROVING_TABLES = ["issue", "commitment"] as const;

const simulated = webMode() === "simulated";

/** The ids of a user's pages in the key, in order. */
function keyPages(table: string, user: string): string[][] {
  const entry = provingList(table).users.find((candidate) => candidate.user === user)!;
  const count = Math.max(...entry.visible.map((row) => row.page), 0);
  return Array.from({ length: count }, (_, index) => pageIds(entry, index + 1));
}

async function signInAndOpen(page: Page, user: string, table: string): Promise<void> {
  await signInAsSeeded(page, user);
  await openProvingList(page, table);
}

/** Searches the list for a keyword and waits for the result. */
async function search(page: Page, keyword: string): Promise<void> {
  await page.getByRole("searchbox").fill(keyword);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByTestId("search-words")).toBeVisible();
  await waitForList(page);
}

/** Sorts by a column until its header states the wanted direction. */
async function sortTo(page: Page, label: string, order: "asc" | "desc"): Promise<void> {
  const wanted = order === "asc" ? "ascending" : "descending";
  const header = page.getByRole("columnheader", { name: label });
  for (let press = 0; press < 2; press += 1) {
    await header.getByRole("button").click();
    await waitForList(page);
    if (await header.getAttribute("aria-sort") === wanted) return;
  }
  await expect(header).toHaveAttribute("aria-sort", wanted);
}

test.describe("TS-10 paging against the answer key", () => {
  test.skip(!simulated, "The proving pages exist in the simulated build only.");
  test.afterEach(async ({ request }) => { await setRecordsFault(request, "none"); });

  for (const table of PROVING_TABLES) {
    for (const entry of provingList(table).users) {
      test(`${table} list as ${entry.user}: every page equals the key and asks for the shown columns only`, async ({ page }) => {
        const requests = captureRecordRequests(page);
        await signInAndOpen(page, entry.user, table);
        const expected = keyPages(table, entry.user);
        if (expected.length === 0) {
          await expect(page.getByTestId("empty-state")).toBeVisible();
          await expect(page.getByTestId("list-showing")).toHaveCount(0);
          return;
        }
        await expect(page.getByTestId("list-showing")).toHaveText(`Showing 1 to ${expected[0].length}`);
        await expect(page.getByRole("button", { name: "Previous", exact: true })).toHaveCount(0);
        // Every page, then Next is gone on the last one: a list ending on exactly 25 has no Next.
        expect(await everyPage(page)).toEqual(expected);
        await expect(page.getByRole("button", { name: "Next", exact: true })).toHaveCount(0);
        if (expected.length > 1) {
          await turnPage(page, "Previous");
          expect(await shownIds(page)).toEqual(expected[expected.length - 2]);
        }
        // FR-008, NFR-PERF-10: each list request asks for exactly the columns the list shows.
        const lists = requests.filter((request) => request.method() === "GET");
        expect(lists.length).toBeGreaterThan(0);
        for (const request of lists) expect(new URL(request.url()).searchParams.get("fields")?.split(",")).toEqual(COLUMNS[table]);
      });
    }
  }

  test("page 2 states where it sits, focus moves to the list heading and the page is announced", async ({ page }) => {
    const entry = userWithMostRecords("issue");
    await signInAndOpen(page, entry.user, "issue");
    await turnPage(page, "Next");
    await expect(page.getByTestId("list-showing")).toHaveText("Showing 26 to 50");
    await expect(page.getByTestId("list-heading")).toBeFocused();
    await expect(page.getByTestId("list-announcement")).toHaveText("Showing 26 to 50");
  });

  test("the mock's duplicate fault shows each record once", async ({ page, request }) => {
    const entry = userWithMostRecords("issue");
    await signInAsSeeded(page, entry.user);
    await setRecordsFault(request, "duplicate");
    await openProvingList(page, "issue");
    const ids = await shownIds(page);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(pageIds(entry, 1));
  });

  test("a bad-data fault shows the read failure and no partial page", async ({ page, request }) => {
    const entry = userWithMostRecords("issue");
    await signInAsSeeded(page, entry.user);
    await setRecordsFault(request, "bad_data");
    await openProvingList(page, "issue");
    await expect(page.getByRole("alert")).toContainText(READ_FAILURE);
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
    expect(await shownIds(page)).toEqual([]);
    await expect(page.getByTestId("list-showing")).toHaveCount(0);
  });
});

test.describe("TS-11 sort", () => {
  test.skip(!simulated, "The proving pages exist in the simulated build only.");

  for (const table of PROVING_TABLES) {
    const entry = userWithMostRecords(table);
    for (const sorted of entry.sortedBy) {
      test(`${table} sorted by ${sorted.field} ${sorted.order} gives page 1 in the key's order, stated in words`, async ({ page }) => {
        await signInAndOpen(page, entry.user, table);
        const label = { title: "Title", status: "Status", dueDate: "Due" }[sorted.field] ?? sorted.field;
        await sortTo(page, label, sorted.order);
        await expect(page.getByTestId("list-showing")).toHaveText(/^Showing 1 to /);
        expect(await shownIds(page)).toEqual(sorted.ids.slice(0, frameworkKey().pageSize));
        const words = sorted.order === "asc" ? "ascending" : "descending";
        await expect(page.getByTestId("sort-words")).toHaveText(`sorted by ${label}, ${words}`);
      });
    }
  }

  test("a new sort goes back to page 1", async ({ page }) => {
    const entry = userWithMostRecords("issue");
    await signInAndOpen(page, entry.user, "issue");
    await turnPage(page, "Next");
    await sortTo(page, "Status", "asc");
    await expect(page.getByTestId("list-showing")).toHaveText(/^Showing 1 to /);
  });
});

test.describe("TS-12 filters and slots", () => {
  test.skip(!simulated, "The proving pages exist in the simulated build only.");

  test("two filters combine, are stated in words, and Clear filters restores the default view", async ({ page }) => {
    const entry = userWithMostRecords("issue");
    await signInAndOpen(page, entry.user, "issue");
    await page.getByLabel("Filter by status").selectOption("open");
    await waitForList(page);
    await page.getByLabel("Filter by type").selectOption("issue");
    await waitForList(page);
    await expect(page.getByTestId("active-filters")).toHaveText("Showing: status Open, type Issue");
    const statuses = await page.getByTestId("list-table").locator("tbody tr td:nth-of-type(1)").allTextContents();
    expect(statuses.length).toBeGreaterThan(0);
    for (const status of statuses) expect(status).toBe("open");
    await page.getByRole("button", { name: "Clear filters" }).click();
    await waitForList(page);
    await expect(page.getByTestId("active-filters")).toHaveCount(0);
    expect(await shownIds(page)).toEqual(pageIds(entry, 1));
  });

  test("the role filter, personal filter, chart and export places are not shown when unfilled", async ({ page }) => {
    await signInAndOpen(page, userWithMostRecords("issue").user, "issue");
    await expect(page.getByTestId("list-slots")).toHaveCount(0);
  });
});

test.describe("TS-13 search", () => {
  test.skip(!simulated, "The proving pages exist in the simulated build only.");

  for (const term of frameworkKey().searchTerms.filter((candidate) => candidate.table === "issue")) {
    test(`${term.termId} shows exactly the key's hits for each user`, async ({ page }) => {
      test.setTimeout(180_000);
      const entry = userWithMostRecords("issue");
      await signInAndOpen(page, entry.user, "issue");
      await search(page, term.term);
      const expected = entry.searchHits[term.termId] ?? [];
      if (expected.length === 0) {
        // A match on hidden records only looks the same as no match: the empty state and no count.
        await expect(page.getByTestId("empty-state")).toBeVisible();
        await expect(page.getByTestId("list-showing")).toHaveCount(0);
        return;
      }
      expect((await everyPage(page)).flat()).toEqual(expected);
    });
  }

  test("a term that matches only hidden records shows the empty state and no count", async ({ page }) => {
    const term = frameworkKey().searchTerms.find((candidate) => candidate.table === "issue" && candidate.matchesOnlyHiddenFor.length > 0);
    test.skip(term === undefined, "The key has no hidden-only term for the issue list.");
    await signInAndOpen(page, term!.matchesOnlyHiddenFor[0], "issue");
    await search(page, term!.term);
    await expect(page.getByTestId("empty-state")).toBeVisible();
    await expect(page.getByTestId("list-showing")).toHaveCount(0);
  });

  for (const [name, keyword] of [["0", ""], ["101", "x".repeat(101)]] as const) {
    test(`${name} characters send no request and say "${KEYWORD_LIMIT}"`, async ({ page }) => {
      await signInAndOpen(page, userWithMostRecords("issue").user, "issue");
      const requests = captureRecordRequests(page);
      await page.getByRole("searchbox").fill(keyword);
      await page.getByRole("button", { name: "Search", exact: true }).click();
      await expect(page.getByTestId("keyword-limit")).toHaveText(KEYWORD_LIMIT);
      await expect(page.getByRole("searchbox")).toHaveAttribute("aria-describedby", /.+/);
      expect(requests.filter((request) => request.url().endsWith("/search"))).toEqual([]);
    });
  }
});

test.describe("TS-14 archived, empty state, coming back and the view toggle", () => {
  test.skip(!simulated, "The proving pages exist in the simulated build only.");

  test("archived records are hidden by default; Show archived adds them marked Archived", async ({ page }) => {
    test.setTimeout(180_000);
    const entry = provingList("issue").users.find((candidate) => candidate.archivedVisibleWithOption.length > 0)!;
    await signInAndOpen(page, entry.user, "issue");
    const withoutOption = (await everyPage(page)).flat();
    for (const id of entry.archivedVisibleWithOption) expect(withoutOption).not.toContain(id);
    await openProvingList(page, "commitment");
    await openProvingList(page, "issue");
    await page.getByLabel("Show archived").check();
    await waitForList(page);
    const withOption = (await everyPage(page)).flat();
    expect([...withOption].sort()).toEqual([...entry.visible.map((row) => row.id), ...entry.archivedVisibleWithOption].sort());
    // Each archived record says so in words, on whichever page it sits.
    await page.getByLabel("Show archived").uncheck();
    await waitForList(page);
    await page.getByLabel("Show archived").check();
    await waitForList(page);
    let marked = 0;
    for (;;) {
      for (const id of entry.archivedVisibleWithOption) {
        const row = page.locator(`[data-record-id='${id}']`);
        if (await row.count() > 0) {
          await expect(row.getByTestId("archived-marker")).toHaveText("(Archived)");
          marked += 1;
        }
      }
      if (await page.getByRole("button", { name: "Next", exact: true }).count() === 0) break;
      await turnPage(page, "Next");
    }
    expect(marked).toBe(entry.archivedVisibleWithOption.length);
  });

  test("an empty list shows its sentence and no action", async ({ page }) => {
    // A user who sees no commitment, if the pack has one; otherwise a keyword no record holds empties the list.
    const entry = provingList("commitment").users.find((candidate) => candidate.visible.length === 0);
    await signInAndOpen(page, entry?.user ?? userWithMostRecords("commitment").user, "commitment");
    if (entry === undefined) await search(page, "zzqx no such commitment");
    await expect(page.getByTestId("empty-state")).toHaveText("There are no commitments to show.");
    await expect(page.getByTestId("message-action")).toBeEmpty();
  });

  test("coming back from a record opened on page 3 of a filtered list shows the same view, with nothing in the address", async ({ page }) => {
    const entry = userWithMostRecords("issue");
    await signInAndOpen(page, entry.user, "issue");
    await page.getByLabel("Filter by status").selectOption("open");
    await waitForList(page);
    await turnPage(page, "Next");
    await turnPage(page, "Next");
    const before = await shownIds(page);
    await expect(page.getByTestId("list-showing")).toHaveText("Showing 51 to 75");
    expect(new URL(page.url()).search).toBe("");
    await page.locator(`[data-record-id='${before[0]}']`).getByRole("link").click();
    await expect(page).toHaveURL(new RegExp(`/framework/records/issue/${before[0]}$`));
    await page.goBack();
    await waitForList(page);
    expect(new URL(page.url()).pathname).toBe("/framework/records/issue");
    expect(new URL(page.url()).search).toBe("");
    await expect(page.getByTestId("active-filters")).toHaveText("Showing: status Open");
    await expect(page.getByTestId("list-showing")).toHaveText("Showing 51 to 75");
    expect(await shownIds(page)).toEqual(before);
  });

  test("the table and cards toggle keeps the same records and states the view in words", async ({ page }) => {
    const entry = userWithMostRecords("issue");
    await signInAndOpen(page, entry.user, "issue");
    const inTable = await shownIds(page);
    await expect(page.getByTestId("view-words")).toHaveText("Showing as a table");
    await page.getByRole("button", { name: "Cards", exact: true }).click();
    await expect(page.getByTestId("list-cards")).toBeVisible();
    await expect(page.getByTestId("view-words")).toHaveText("Showing as cards");
    await expect(page.getByRole("button", { name: "Cards", exact: true })).toHaveAttribute("aria-pressed", "true");
    expect(await shownIds(page)).toEqual(inTable);
  });
});

test.describe("TS-21 the palette on a list page (T039, FR-044, Story 3 scenario 10)", () => {
  test.skip(!simulated, "The proving pages exist in the simulated build only.");

  test("Ctrl+K on a list page lists Go to record for each record on the shown page, and one opens the same record as its row's link", async ({ page }) => {
    const entry = userWithMostRecords("issue");
    await signInAndOpen(page, entry.user, "issue");
    const shown = pageIds(entry, 1);
    expect(await shownIds(page)).toEqual(shown);
    await page.keyboard.press("Control+k");
    const options = (await page.getByTestId("command-palette-option").allTextContents()).filter((option) => option.startsWith("Go to record:"));
    expect(options).toHaveLength(shown.length);

    const firstRowLink = page.locator(`[data-record-id='${shown[0]}'] a`).first();
    const name = (await firstRowLink.textContent()) ?? "";
    await page.getByTestId("command-palette-option").filter({ hasText: `Go to record: ${name}` }).first().click();
    await expect(page).toHaveURL(new RegExp(`/framework/records/issue/${shown[0]}$`));
    await expect(page.getByTestId("record-header")).toBeVisible();
  });
});

test.describe("TS-31 the proving pages exist in the simulated build only", () => {
  test.skip(simulated, "Runs with a sandbox or live web build: npm run test:e2e:mode-sandbox.");

  // A non-simulated web build against the mocks fails closed at sign-in (F-010, shell-marker.spec.ts), so the shell
  // never opens here. The browser part checks that the proving address shows no list and asks for no record; the shell's
  // not-found decision for these addresses in a sandbox or live build is in tests/unit/records/proving-routes.test.ts.
  test("a sandbox or live build shows no proving page and asks for no record at /framework/records/...", async ({ page }) => {
    const requests = captureRecordRequests(page);
    for (const path of ["/framework/records/issue", `/framework/records/issue/${pageIds(userWithMostRecords("issue"), 1)[0]}`]) {
      await page.goto(path);
      await expect(page.getByRole("button", { name: "Sign in with your organisation account" })).toBeVisible();
      await expect(page.getByTestId("record-list")).toHaveCount(0);
    }
    expect(requests).toEqual([]);
  });
});
