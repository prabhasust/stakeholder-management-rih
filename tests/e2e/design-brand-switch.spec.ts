// T003 part B (F-050 FR-005, SC-003): a second brand changes every screen with no code change. Run with
// `npm run test:e2e:second-brand` (profile second-brand.json, via SRIH_PROFILE). On every screen in design-screens.ts:
// - each colour the profile overrides is the value the page's custom property holds;
// - no element is drawn in the package's placeholder value of an overridden colour (so no screen kept a colour of its
//   own, which would still show the old brand).
// Under the default profile nothing is overridden, so the spec skips; it is part of the second-brand script's list.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { DESIGN_TOKENS, type TokenName } from "../../packages/design-tokens";
import { DESIGN_SCREENS, showScreen } from "./design-screens";

const profilePath = process.env.SRIH_PROFILE ?? "tests/fixtures/environment-profiles/simulated.json";
const overrides: Record<string, string> = JSON.parse(readFileSync(profilePath, "utf8")).shell?.theme?.light ?? {};
const overriddenColours = Object.keys(overrides).filter((name) => name.startsWith("color."));

test.skip(overriddenColours.length === 0, "The default profile overrides no colour; run npm run test:e2e:second-brand.");
test.use({ viewport: { width: 1280, height: 900 } });

const custom = (name: string) => `--${name.replaceAll(".", "-")}`;

function asRgb(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

for (const screen of DESIGN_SCREENS) {
  test(`${screen.id} shows the profile's colours and none of the package's placeholders`, async ({ page }) => {
    await showScreen(page, screen, "light");

    for (const name of overriddenColours) {
      const value = await page.evaluate((property) => getComputedStyle(document.documentElement).getPropertyValue(property).trim(), custom(name));
      expect(value.toLowerCase(), name).toBe(overrides[name].toLowerCase());
    }

    // Each package placeholder that the profile replaced, and the elements still drawn in it.
    const replaced = overriddenColours.map((name) => asRgb(DESIGN_TOKENS.sets.light[name as TokenName].value));
    const stillDrawn = await page.evaluate((placeholders) => {
      const found: string[] = [];
      for (const element of document.querySelectorAll("body *")) {
        // The style guide's preview is the catalogue of the package's own values (F-050: "placeholders, not a brand").
        if (element.closest(".style-guide-preview") !== null) continue;
        const style = getComputedStyle(element);
        for (const property of ["color", "backgroundColor", "borderTopColor", "outlineColor"] as const) {
          if (placeholders.includes(style[property])) found.push(`${element.tagName.toLowerCase()}[${element.getAttribute("data-testid") ?? ""}] ${property}`);
        }
      }
      return found.slice(0, 10);
    }, replaced);
    expect(stillDrawn).toEqual([]);
  });
}
