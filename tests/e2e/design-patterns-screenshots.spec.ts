// T034 (F-050 FR-046, FR-047, SC-014, SC-015; TS-21): one picture of each pattern of FR-053 to FR-063 on the style guide, in
// the light, dark and contrast sets, with the SIMULATED DATA tag in view when the page opens. The images go to
// specs/050-design-system-and-modern/evidence/patterns/<key>.<set>.png and `index.md` lists each against its FR id.
// FR-063 is the "not to take" rule: its picture is the whole page, so a reviewer can see it holds no stage bar, no deal
// probability and no score. The spec fails if the count of images or of rows differs, so a pattern that cannot be reached is a
// failure and never a missing picture. The family patterns of F-051 are photographed by F-051.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { moveTo } from "./framework-support";
import { VALUE_SETS } from "./design-screens";
import { hubUser, hubUserName, signInToShell } from "./support";

const FOLDER = "specs/050-design-system-and-modern/evidence/patterns";
const SET_LABEL = { light: "Light", dark: "Dark", contrast: "Contrast" } as const;

/** The eleven rows: the requirement, what is photographed and its test id on the style guide (null: the whole page). */
const PATTERNS = [
  { fr: "FR-053", name: "Title row", key: "title-row" },
  { fr: "FR-054", name: "Chips row", key: "chips-row" },
  { fr: "FR-055", name: "Quick-link row", key: "quick-link-row" },
  { fr: "FR-056", name: "Profile card", key: "profile-card" },
  { fr: "FR-057", name: "Count tiles", key: "count-tiles" },
  { fr: "FR-058", name: "Grouped section", key: "grouped-section" },
  { fr: "FR-059", name: "Record tabs", key: "record-tabs" },
  { fr: "FR-060", name: "Assistant panel", key: "assistant-panel" },
  { fr: "FR-061", name: "Conversation list", key: "conversation-list" },
  { fr: "FR-062", name: "Dashboard look", key: "dashboard-look" },
  { fr: "FR-063", name: "The whole style guide (nothing it must not show)", key: null },
] as const;

test.use({ viewport: { width: 1280, height: 900 } });
test.describe.configure({ mode: "serial" });
// Like design-screenshots.spec.ts, it writes evidence files, so a plain `npm run test:e2e` leaves them alone.
test.skip(process.env.DESIGN_SHOTS !== "after", "Set DESIGN_SHOTS=after to take the pattern pictures.");

async function openStyleGuide(page: Page, set: (typeof VALUE_SETS)[number]): Promise<void> {
  await signInToShell(page, { userPrincipalName: hubUser, displayName: hubUserName });
  await moveTo(page, "/design-system");
  await expect(page.getByRole("heading", { level: 1, name: "Design system" })).toBeVisible();
  await expect(page.getByTestId("simulated-data-marker").first()).toBeInViewport();
  await page.getByRole("radiogroup", { name: "Value set" }).getByRole("radio", { name: SET_LABEL[set], exact: true }).check();
  await expect(page.getByTestId("style-guide-preview")).toHaveAttribute("data-set", set);
}

test.beforeAll(() => {
  rmSync(FOLDER, { recursive: true, force: true });
  mkdirSync(FOLDER, { recursive: true });
});

for (const set of VALUE_SETS) {
  test(`patterns in ${set}`, async ({ page }) => {
    await openStyleGuide(page, set);
    for (const pattern of PATTERNS) {
      const path = `${FOLDER}/${pattern.fr}-${pattern.key ?? "whole-page"}.${set}.png`;
      if (pattern.key === null) await page.getByTestId("style-guide-preview").screenshot({ path });
      else await page.getByTestId(`pattern-${pattern.key}`).screenshot({ path });
    }
  });
}

test("one picture of every pattern in every set, and one index row for each", () => {
  const written = readdirSync(FOLDER).filter((name) => name.endsWith(".png"));
  expect(written.length, `${written.length} files written, expected ${PATTERNS.length * VALUE_SETS.length}`).toBe(PATTERNS.length * VALUE_SETS.length);
  const rows = PATTERNS.map((pattern) => {
    const images = VALUE_SETS.map((set) => `![${pattern.name}, ${set}](${pattern.fr}-${pattern.key ?? "whole-page"}.${set}.png)`);
    return `| ${pattern.fr} | ${pattern.name} | ${images.join(" ")} |`;
  });
  expect(rows).toHaveLength(11);
  writeFileSync(
    `${FOLDER}/index.md`,
    ["# Pattern pictures (F-050 FR-053 to FR-063)", "", "Taken from the style guide at `/design-system` by `tests/e2e/design-patterns-screenshots.spec.ts`, in the light, dark and contrast sets.", "", "| Requirement | Pattern | Light, dark, contrast |", "|---|---|---|", ...rows, ""].join("\n"),
  );
});
