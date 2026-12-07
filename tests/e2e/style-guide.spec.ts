// T031 (F-050 TS-11; FR-045, FR-052 to FR-063, SC-012, T-07): the style guide at /design-system.
// - Every token (name, set, value, tier), primitive, people directory pattern and each pattern of FR-053 to FR-063 is on the
//   page with its empty state and, where a later feature fills it, its "Filled by F-0NN" note.
// - It works in the three sets and two densities, and shows the SIMULATED DATA tag in each.
// - Every name it shows is a name in style-guide-sample.json (0 names that are not).
// - The build-state control for F-021, F-024, F-030 and F-035 changes only this page.
//
// Test ids and names this spec relies on (the page is built to match them in T032):
//   h1 "Design system"; h2 per section "Tokens", "Primitives", "Common patterns", "People directory".
//   radiogroups "Value set" (Light, Dark, Contrast), "Density" (Comfortable, Compact) and "<F-0NN> build state"
//   (Merged, Not merged). `style-guide-preview` holds everything the controls change and carries data-set and data-density.
//   `token-row` carries data-token, data-tier; its cells are `token-name`, `token-value` and `token-tier`.
//   Each pattern is `pattern-<key>` and holds a `pattern-empty`; one that a later feature fills holds "Filled by F-0NN".
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { BASE_TOKENS, baseValue } from "../../packages/design-tokens/base";
import { COMPONENT_TOKENS, DESIGN_TOKENS, SEMANTIC_TOKEN_NAMES, TOKEN_SET_NAMES, type TokenSetName } from "../../packages/design-tokens";
import { moveTo } from "./framework-support";
import { hubUser, hubUserName, signInToShell } from "./support";

const SAMPLE = JSON.parse(readFileSync("data/synthetic/generated/style-guide-sample.json", "utf8")) as {
  people: { name: string }[];
  organisations: { name: string; units: { name: string }[] }[];
};
const SAMPLE_NAMES = new Set([
  ...SAMPLE.people.map((person) => person.name),
  ...SAMPLE.organisations.flatMap((organisation) => [organisation.name, ...organisation.units.map((unit) => unit.name)]),
]);

const SECTIONS = ["Tokens", "Primitives", "Common patterns", "People directory"];
const PRIMITIVES = ["avatar", "chip", "status-pill", "tabs", "skeleton", "empty-state", "error-state", "primary-button", "secondary-button", "card", "preview-card", "trust-strip"];
/** FR-053 to FR-060 and FR-062: the common patterns. */
const COMMON_PATTERNS = ["title-row", "header-band", "chips-row", "quick-link-row", "profile-card", "count-tiles", "grouped-section", "record-tabs", "assistant-panel", "dashboard-look"];
/** FR-022 to FR-028 and FR-061: the people directory family and the conversation list. */
const PEOPLE_DIRECTORY = ["people-grid", "org-chart", "conversation-list"];
/** The patterns a later feature fills, and who. */
const FILLED_BY: Record<string, string[]> = {
  "quick-link-row": ["F-021", "F-024", "F-030", "F-035"],
  "record-tabs": ["F-016", "F-021", "F-024"],
  "assistant-panel": ["F-028"],
  "conversation-list": ["F-016", "F-018", "F-024"],
};
const SETS = [["Light", "light"], ["Dark", "dark"], ["Contrast", "contrast"]] as const;
const DENSITIES = ["Comfortable", "Compact"] as const;

test.use({ viewport: { width: 1280, height: 900 } });

async function openStyleGuide(page: Page): Promise<void> {
  await signInToShell(page, { userPrincipalName: hubUser, displayName: hubUserName });
  await moveTo(page, "/design-system");
  await expect(page.getByRole("heading", { level: 1, name: "Design system" })).toBeVisible();
}

const choose = (page: Page, group: string, option: string) => page.getByRole("radiogroup", { name: group }).getByRole("radio", { name: option, exact: true }).check();
const preview = (page: Page) => page.getByTestId("style-guide-preview");

test.describe("TS-11 sections and patterns", () => {
  test("sc_012 shows the four sections, each pattern with its empty state, and the 'Filled by' notes", async ({ page }) => {
    await openStyleGuide(page);
    for (const section of SECTIONS) await expect(page.getByRole("heading", { level: 2, name: section, exact: true })).toBeVisible();

    for (const key of [...PRIMITIVES]) await expect(page.getByTestId(`pattern-${key}`), `primitive ${key}`).toBeVisible();
    for (const key of [...COMMON_PATTERNS, ...PEOPLE_DIRECTORY]) {
      const pattern = page.getByTestId(`pattern-${key}`);
      await expect(pattern, `pattern ${key}`).toBeVisible();
      await expect(pattern.getByTestId("pattern-empty"), `the empty state of ${key}`).toBeVisible();
    }
    for (const [key, features] of Object.entries(FILLED_BY)) {
      const text = (await page.getByTestId(`pattern-${key}`).innerText()).replace(/\s+/g, " ");
      for (const feature of features) expect(text, `${key} names ${feature}`).toMatch(new RegExp(`Filled by [^.]*${feature}`));
    }
  });

  test("fr_045 is not part of the navigation, and the SIMULATED DATA tag shows", async ({ page }) => {
    await openStyleGuide(page);
    await expect(page.getByTestId("simulated-data-marker").first()).toBeVisible();
    await expect(page.getByTestId("shell-navigation").getByText(/design system/i)).toHaveCount(0);
  });
});

test.describe("TS-11 the three sets and two densities", () => {
  for (const [label, set] of SETS) {
    for (const density of DENSITIES) {
      test(`fr_052 ${label} and ${density}: the page says so, shows its tokens and keeps the SIMULATED DATA tag`, async ({ page }) => {
        await openStyleGuide(page);
        await choose(page, "Value set", label);
        await choose(page, "Density", density);
        await expect(preview(page)).toHaveAttribute("data-set", set);
        await expect(preview(page)).toHaveAttribute("data-density", density.toLowerCase());
        await expect(page.getByTestId("simulated-data-marker").first()).toBeVisible();

        // Every token of the chosen set: its name, value and tier.
        const rows = await page.getByTestId("token-row").evaluateAll((elements) =>
          elements.map((row) => ({
            name: row.getAttribute("data-token") ?? "",
            tier: row.getAttribute("data-tier") ?? "",
            value: row.querySelector("[data-testid='token-value']")?.textContent?.trim() ?? "",
          })),
        );
        const shown = new Map(rows.map((row) => [row.name, row]));
        for (const name of Object.keys(BASE_TOKENS)) expect(shown.get(name), name).toMatchObject({ tier: "base", value: baseValue(name as keyof typeof BASE_TOKENS, set) });
        for (const name of SEMANTIC_TOKEN_NAMES) expect(shown.get(name), name).toMatchObject({ tier: "semantic", value: DESIGN_TOKENS.sets[set as TokenSetName][name].value });
        for (const [name, { ref }] of Object.entries(COMPONENT_TOKENS)) expect(shown.get(name), name).toMatchObject({ tier: "component", value: DESIGN_TOKENS.sets[set as TokenSetName][ref].value });
      });
    }
  }

  test("fr_052 the set and density controls change only this page", async ({ page }) => {
    await openStyleGuide(page);
    await choose(page, "Value set", "Dark");
    await choose(page, "Density", "Compact");
    await expect(page.locator("html")).not.toHaveAttribute("data-density", "compact");
    expect(await page.evaluate(() => sessionStorage.getItem("srih.density"))).toBeNull();
    // The shell around the page keeps the person's own set: the wrapper has the dark values, the page root has not.
    const colours = await page.evaluate(() => ({
      root: document.documentElement.style.getPropertyValue("--color-surface"),
      wrapper: (document.querySelector("[data-testid='style-guide-preview']") as HTMLElement).style.getPropertyValue("--color-surface"),
    }));
    expect(colours.wrapper).toBe(DESIGN_TOKENS.sets.dark["color.surface"].value);
    expect(colours.root).not.toBe(colours.wrapper);
    // Moving away and back gives the defaults again: the controls live in the page's memory.
    await moveTo(page, "/stakeholders");
    await moveTo(page, "/design-system");
    await expect(preview(page)).toHaveAttribute("data-set", "light");
    await expect(preview(page)).toHaveAttribute("data-density", "comfortable");
  });

  test("fr_052 every set is listed once in the control", async ({ page }) => {
    await openStyleGuide(page);
    await expect(page.getByRole("radiogroup", { name: "Value set" }).getByRole("radio")).toHaveCount(SETS.length);
    const labels = await page.getByRole("radiogroup", { name: "Value set" }).getByRole("radio").evaluateAll((radios) => radios.map((radio) => radio.getAttribute("aria-label") ?? radio.parentElement?.textContent?.trim() ?? ""));
    expect(labels).toEqual(SETS.map(([label]) => label));
    expect(TOKEN_SET_NAMES).toEqual(SETS.map(([, set]) => set));
  });
});

test.describe("TS-11 sample content", () => {
  test("sc_012 every name the page shows is a name in the sample, and the page shows each kind", async ({ page }) => {
    await openStyleGuide(page);
    await expect(page.getByTestId("pattern-conversation-list")).toBeVisible();
    const names = await page
      .locator(".people-grid-name, .profile-card-name, .conversation-name, .preview-name, .org-node-select, [data-testid='record-name']")
      // A shortened name holds its full text once for a screen reader; that copy is the name.
      .evaluateAll((elements) => elements.map((element) => (element.querySelector("[data-testid='truncated-full']") ?? element).textContent?.trim() ?? "").filter((text) => text !== ""));
    expect(names.length).toBeGreaterThan(5);
    expect(names.filter((name) => !SAMPLE_NAMES.has(name))).toEqual([]);
    // The four name cases of FR-050 are among them.
    for (const name of ["Marisol", "Teodora Ash-Venn", "Dara O'Linden", "Bartholomew Featherstonehaugh-Pemberton-Wainwright"]) expect(names).toContain(name);
  });
});

test.describe("TS-11 build state", () => {
  const LINKS = { "F-021": "Next steps", "F-024": "Documents", "F-030": "Brief me", "F-035": "Feed" } as const;
  /** ASSUMPTION: which round action each feature brings to the profile card; the sample does not say. */
  const ACTIONS = { "F-021": "Log an interaction", "F-024": "Email", "F-035": "Follow" } as const;

  test("fr_055 nothing is merged to start with: no quick link and no round action, and no disabled one", async ({ page }) => {
    await openStyleGuide(page);
    await expect(page.getByTestId("pattern-quick-link-row").getByRole("link")).toHaveCount(0);
    await expect(page.getByTestId("pattern-profile-card").locator(".round-action")).toHaveCount(0);
    for (const feature of Object.keys(LINKS)) await expect(page.getByRole("radiogroup", { name: `${feature} build state` }).getByRole("radio", { name: "Not merged", exact: true })).toBeChecked();
  });

  for (const [feature, label] of Object.entries(LINKS)) {
    test(`fr_055 ${feature} merged shows the "${label}" link alone`, async ({ page }) => {
      await openStyleGuide(page);
      await choose(page, `${feature} build state`, "Merged");
      const links = page.getByTestId("pattern-quick-link-row").getByRole("link");
      await expect(links).toHaveText([label]);
      const action = ACTIONS[feature as keyof typeof ACTIONS];
      const round = page.getByTestId("pattern-profile-card").locator(".round-action");
      if (action) {
        await expect(round).toHaveCount(1);
        await expect(round.first()).toHaveAccessibleName(action);
      } else {
        await expect(round).toHaveCount(0);
      }
      await choose(page, `${feature} build state`, "Not merged");
      await expect(links).toHaveCount(0);
    });
  }

  test("fr_055 the build state changes only the style guide: the hub's own record pages and navigation do not move", async ({ page }) => {
    await openStyleGuide(page);
    for (const feature of Object.keys(LINKS)) await choose(page, `${feature} build state`, "Merged");
    await moveTo(page, "/stakeholders");
    await expect(page.getByTestId("quick-link-row")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Next steps" })).toHaveCount(0);
  });
});
