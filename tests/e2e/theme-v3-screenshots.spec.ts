// F-052 T018 and T027 (TS-15; FR-020, FR-024): the pictures a person compares with design/target.html. Evidence only:
// it runs when THEME_V3_SHOTS is "phase1" (`npm run test:e2e:shots-theme-v3-phase1`) or "after" and is skipped
// otherwise. phase1: the shell, Home, the stakeholder list with its panel (table, and card selected) and the person
// page, in the light set. after: every screen of the list in all three sets. Synthetic data only.
import { mkdirSync, writeFileSync } from "node:fs";
import { test, type Page } from "@playwright/test";
import { DESIGN_SCREENS, showInBrowser, showScreen, waitUntilLoaded, type DesignScreen, type ValueSet } from "./design-screens";

const round = process.env.THEME_V3_SHOTS;
const folder = `specs/052-theme-version-3-light/evidence/${round}`;

const VIEWPORTS = [{ width: 1440, height: 900 }, { width: 390, height: 844 }];
const PHASE_1 = ["shell-sign-in", "shell-home", "register-stakeholder-panel", "register-stakeholder-card-selected", "register-person-page"];

const screens = round === "phase1" ? DESIGN_SCREENS.filter((screen) => PHASE_1.includes(screen.id)) : DESIGN_SCREENS;
const sets: ValueSet[] = round === "phase1" ? ["light"] : ["light", "dark", "contrast"];

test.skip(round !== "phase1" && round !== "after", "Set THEME_V3_SHOTS=phase1 or after to take the pictures.");

// The screens a full set of pictures must cover, for `npm run evidence:names`.
test.beforeAll(() => {
  if (round !== "after") return;
  mkdirSync(folder, { recursive: true });
  writeFileSync(`${folder}/screens.json`, `${JSON.stringify(DESIGN_SCREENS.map((screen) => screen.id))}\n`);
});

async function takePicture(page: Page, screen: DesignScreen, set: ValueSet, width: number): Promise<void> {
  // The ordinary browser frame carries the sidebar brand; the other sets are chosen through the Teams frame.
  if (set === "light") await showInBrowser(page, screen);
  else await showScreen(page, screen, set);
  await waitUntilLoaded(page, screen);
  // Cards and panels fill in after their title shows.
  await page.waitForTimeout(600);
  await page.mouse.move(0, 0);
  const picture = `${folder}/${screen.id}-${set}-${width}`;
  await page.screenshot({ path: `${picture}.png` });
  // Beside each picture, who it shows, so `npm run evidence:names` can check every one is from the invented cast.
  writeFileSync(`${picture}.names.json`, `${JSON.stringify(await namesShown(page))}\n`);
}

/** The text of every element that shows a person or an organisation: rows, cards, panels, records, owners, the user. */
async function namesShown(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const onRecord = /^\/stakeholders\/(people|organisations)\/(?!new)/.test(window.location.pathname);
    const selectors = [
      ".sidebar-user-name", ".register-name a", ".people-grid-name a", ".panel-name", ".preview-name", ".conversation-name",
      ".timeline-participants tbody th", "[data-testid='primary-owner']", "[data-testid='secondary-owners'] li",
      "td[data-column='primary-owner']", ...(onRecord ? [".record-header-name", ".title-row-name"] : []),
      // The risk screens: the owner column of the table, and the people linked to a risk.
      "[data-testid='risk-table'] tbody td:nth-of-type(3)", ".risk-entry a",
    ];
    // A risk's header card and its phone card give the owner as a fact under the word "Owner".
    const ownerFacts = [...document.querySelectorAll("dt")].filter((term) => term.textContent === "Owner")
      .map((term) => term.nextElementSibling).filter((value) => value !== null);
    // Words these places hold when there is no name to show ("Hub user" is the app's own word for an unnamed owner).
    const noName = /^(|—|-|Hidden|None|Hub user|No primary owner.*|Not set)$/;
    // A name can be followed by a hidden copy of itself or by a button, so one piece of text is read, never all of it.
    const textsOf = (element: Element) => {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const texts: string[] = [];
      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        const text = (node.textContent ?? "").replace("Primary owner:", "").trim();
        if (text !== "") texts.push(text);
      }
      return texts;
    };
    const names = [...document.querySelectorAll(selectors.join(", ")), ...ownerFacts]
      // The style guide shows its own sample people.
      .filter((element) => element.closest(".style-guide-preview") === null)
      .map((element) => textsOf(element)[0] ?? "")
      .filter((name) => !noName.test(name));
    return [...new Set(names)];
  });
}

for (const viewport of VIEWPORTS) {
  for (const set of sets) {
    for (const screen of screens) {
      test(`${screen.id}, ${set}, ${viewport.width}`, async ({ page }) => {
        test.skip(screen.id === "shell-more-panel" && viewport.width >= 768, "The More panel exists on a phone only.");
        mkdirSync(folder, { recursive: true });
        await page.setViewportSize(viewport);
        await takePicture(page, screen, set, viewport.width);
      });
    }
  }
}

// No screen of the list shows an amber attention pill on its first view, and the phase 1 review asks for one: a person
// who has moved has it, so the stakeholder list is filtered to those.
for (const viewport of VIEWPORTS) {
  test(`attention pill at ${viewport.width}`, async ({ page }) => {
    test.skip(round !== "after", "Part of the full set of pictures.");
    await page.setViewportSize(viewport);
    const list = DESIGN_SCREENS.find((screen) => screen.id === "register-stakeholder-list")!;
    await showInBrowser(page, list);
    await waitUntilLoaded(page, list);
    await page.getByLabel("Filter by status").selectOption({ label: "Moved" });
    // To the middle of the window: at the foot the phone's bottom bar would cover it.
    await page.locator(".status-pill-cooling").first().evaluate((pill) => pill.scrollIntoView({ block: "center", inline: "center" }));
    const picture = `${folder}/attention-pill-light-${viewport.width}`;
    await page.screenshot({ path: `${picture}.png` });
    writeFileSync(`${picture}.names.json`, `${JSON.stringify(await namesShown(page))}\n`);
  });
}

// The More panel is part of the shell and exists only on a phone; the "after" round already has it in its list.
test("the More panel at 390", async ({ page }) => {
  test.skip(round !== "phase1", "In the screen list for the other round.");
  await page.setViewportSize(VIEWPORTS[1]);
  await takePicture(page, DESIGN_SCREENS.find((screen) => screen.id === "shell-more-panel")!, "light", 390);
});
