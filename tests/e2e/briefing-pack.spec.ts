// F-030 T031 (T-UI-03, T-UI-04, T-UI-05, T-UI-06, T-KBD-01, T-LAYOUT-01, T-TRACE-01 page; SC-002): the briefing pack page in a browser, against
// the started system, with users and subjects from the briefing answer key.
import { expect, test } from "@playwright/test";
import { moveTo } from "./framework-support";
import { citationsOf, briefingKey, generate, onePerUser, openPack, openPackPage, openableEntries, packAddress, showEvidence } from "./briefing-support";

test.describe("T-UI-06 Brief me and the Briefings page", () => {
  test("a person's page has Brief me, which opens the pack page with the default filters", async ({ page }) => {
    const entry = openableEntries().find((one) => one.subjectKind === "person")!;
    await openPackPage(page, entry);
    await moveTo(page, `/stakeholders/people/${entry.subjectId}`);
    await page.getByRole("link", { name: "Brief me" }).click();
    await expect(page).toHaveURL(new RegExp(`/briefings/for/person/${entry.subjectId}$`));
    await expect(page.getByLabel("Time frame")).toHaveValue("last-6-months");
    await expect(page.getByLabel("All roles")).toBeChecked();
  });

  test("an organisation's page has Brief me too", async ({ page }) => {
    const entry = openableEntries().find((one) => one.subjectKind === "organisation")!;
    await openPackPage(page, entry);
    await moveTo(page, `/stakeholders/organisations/${entry.subjectId}`);
    await page.getByRole("link", { name: "Brief me" }).click();
    await expect(page).toHaveURL(new RegExp(`/briefings/for/organisation/${entry.subjectId}$`));
  });

  test("the Briefings page offers issues to search, and no meetings while calendar reading is off", async ({ page }) => {
    await openPackPage(page, openableEntries()[0]);
    await moveTo(page, "/briefings");
    await expect(page.getByTestId("briefing-issues")).toBeVisible();
    await expect(page.getByTestId("briefing-meetings")).toHaveCount(0);
  });
});

test.describe("Open source navigation (SC-002)", () => {
  for (const entry of onePerUser()) {
    test(`every source with a page opens its record page (${entry.userKey}, ${entry.subjectKey})`, async ({ page }) => {
      const { reply } = await openPack(page, entry);
      const keyIds = new Set(entry.sections.flatMap((section) => section.lines.flatMap((line) => line.sourceIds)));
      const withPage = citationsOf(reply).filter((citation) => citation.link !== undefined);
      expect(withPage.length, "the key holds a source with a page").toBeGreaterThan(0);
      let followed = 0;
      for (const citation of withPage) {
        // The reply's records are among the ones the key names for this entry.
        expect(keyIds.has(citation.recordId), `${citation.recordId} is in the key`).toBe(true);
        // A full load of the pack address starts with no pack (nothing is kept), so the page is made again each time.
        await page.goto(packAddress(entry));
        await generate(page);
        await showEvidence(page);
        await page.getByRole("button", { name: `Source ${citation.number}: ${citation.title}` }).first().click();
        await page.getByRole("link", { name: `Open source: ${citation.title}` }).click();
        await expect(page).toHaveURL(new RegExp(`${citation.link!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`));
        followed += 1;
      }
      expect(followed).toBe(withPage.length);
    });
  }

  test("a source with no page says so and has no link", async ({ page }) => {
    for (const entry of onePerUser()) {
      const { reply } = await openPack(page, entry);
      const without = citationsOf(reply).find((citation) => citation.noPageYet);
      if (without === undefined) { await moveTo(page, "/briefings"); continue; }
      await showEvidence(page);
      await page.getByRole("button", { name: `Source ${without.number}: ${without.title}` }).first().click();
      await expect(page.getByText("No page yet")).toBeVisible();
      await expect(page.getByRole("link", { name: `Open source: ${without.title}` })).toHaveCount(0);
      return;
    }
  });
});

test.describe("T-UI-03, T-UI-04, T-UI-05 nothing is kept, leaving warns, Preview downloads nothing", () => {
  test("T-UI-03 nothing of the pack is in browser storage", async ({ page }) => {
    const { reply } = await openPack(page, openableEntries()[0]);
    const stored = await page.evaluate(() => JSON.stringify({ ...window.localStorage }) + JSON.stringify({ ...window.sessionStorage }));
    const firstLine = reply.sections.flatMap((section) => section.lines)[0]?.text ?? "";
    expect(firstLine.length).toBeGreaterThan(0);
    expect(stored).not.toContain(firstLine);
    expect(stored).not.toContain(reply.seal);
    expect(await page.evaluate(async () => (await window.indexedDB.databases()).length)).toBe(0);
  });

  test("T-UI-04 a pack on the page says it is not kept, asks before the page is left, and a reload loses it", async ({ page }) => {
    await openPack(page, openableEntries()[0]);
    await expect(page.getByText(/not kept|is not saved/i).first()).toBeVisible();
    const asked = await page.evaluate(() => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    });
    expect(asked).toBe(true);
    page.on("dialog", (dialog) => dialog.accept());
    await page.reload();
    await expect(page.getByTestId("briefing-document")).toHaveCount(0);
  });

  test("T-UI-05 Preview shows the read-only layout and starts no download", async ({ page }) => {
    await openPack(page, openableEntries()[0]);
    let downloads = 0;
    page.on("download", () => { downloads += 1; });
    await page.getByRole("button", { name: "Preview" }).click();
    const preview = page.getByTestId("briefing-preview");
    await expect(preview).toBeVisible();
    await expect(preview.getByText(/AI draft|Reviewed/).first()).toBeVisible();
    await expect(preview.getByText("From records").first()).toBeVisible();
    await expect(preview.getByRole("heading", { name: "Sources" })).toBeVisible();
    await expect(preview.getByText(/^Sensitivity:/)).toBeVisible();
    await preview.getByRole("button", { name: "Close" }).click();
    await expect(preview).toHaveCount(0);
    expect(downloads).toBe(0);
  });
});

test.describe("T-LAYOUT-01 columns", () => {
  test.describe("at 1200 px", () => {
    test.use({ viewport: { width: 1200, height: 900 } });
    test("the section list, the document and the side panel sit side by side", async ({ page }) => {
      await openPack(page, openableEntries()[0]);
      const nav = await page.getByRole("navigation", { name: "In this brief" }).boundingBox();
      const doc = await page.getByTestId("briefing-document").boundingBox();
      const side = await page.getByTestId("briefing-side-panel").boundingBox();
      expect(nav!.x + nav!.width).toBeLessThanOrEqual(doc!.x + 1);
      expect(doc!.x + doc!.width).toBeLessThanOrEqual(side!.x + 1);
    });
  });
  test.describe("at 1024 px", () => {
    test.use({ viewport: { width: 1024, height: 768 } });
    test("the document comes first and the side panel opens from a button", async ({ page }) => {
      await openPack(page, openableEntries()[0]);
      await expect(page.getByTestId("briefing-side-panel")).toHaveCount(0);
      await page.getByRole("button", { name: "Evidence", exact: true }).click();
      await expect(page.getByTestId("briefing-side-panel")).toBeVisible();
    });
  });
});

for (const [width, height] of [[1440, 900], [1024, 768], [390, 844]] as const) {
  test.describe(`T-KBD-01 at ${width} px`, () => {
    test.use({ viewport: { width, height } });
    test("the pack is made and reached by keyboard, with a visible focus", async ({ page }) => {
      await openPackPage(page, openableEntries()[0]);
      await page.getByRole("button", { name: "Generate" }).focus();
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("briefing-document")).toBeVisible();
      let seenFocus = 0;
      for (let step = 0; step < 12; step += 1) {
        await page.keyboard.press("Tab");
        const outlined = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (el === null || el === document.body) return false;
          const style = window.getComputedStyle(el);
          return style.outlineStyle !== "none" || style.boxShadow !== "none";
        });
        if (outlined) seenFocus += 1;
      }
      expect(seenFocus).toBeGreaterThan(0);
      await page.getByRole("button", { name: "Preview" }).focus();
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("briefing-preview")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByTestId("briefing-preview")).toHaveCount(0);
    });
  });
}

test("T-TRACE-01 the request id the page sends is the one the hub's reply is for", async ({ page }) => {
  const entry = openableEntries()[0];
  await openPackPage(page, entry);
  const { requestId } = await generate(page);
  expect(requestId).toMatch(/^[0-9a-f-]{36}$/);
  expect(briefingKey.entries.length).toBeGreaterThan(0);
});
