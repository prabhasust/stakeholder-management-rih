// T069 (F-010 FR-017, FR-019, FR-021, NFR-UX-04, NFR-UX-07): colour is never the only signal, and the brand comes from the
// profile with no code change.
// - With the operating system's forced colours on, and in greyscale, the current navigation item still has
//   aria-current and a visible mark that is not colour, the marker keeps its text, and the status text is there.
// - The shell's computed colours, font size and spacing are the profile's override where it gives one, and the
//   package value otherwise. Run `npm run test:e2e:second-brand` (profile second-brand.json) to see a second brand
//   change them with no code change; `npm run tokens:contrast -- --profile <file>` checks the new values.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { DESIGN_TOKENS, type TokenName } from "../../packages/design-tokens";
import { expectSignedInAs, hubUser, hubUserName, signInAs } from "./support";

const profilePath = process.env.SRIH_PROFILE ?? "tests/fixtures/environment-profiles/simulated.json";
const overrides: Record<string, string> = JSON.parse(readFileSync(profilePath, "utf8")).shell?.theme?.light ?? {};

async function signInAsEngager(page: Page): Promise<void> {
  await page.goto("/");
  await signInAs(page, hubUser);
  await expectSignedInAs(page, hubUserName);
}

/** The signals that must not depend on colour, checked in whatever colour mode the page is in. */
async function expectNonColourSignals(page: Page): Promise<void> {
  const current = page.getByTestId("nav-item-home");
  await expect(current).toHaveAttribute("aria-current", "page");
  const mark = current.getByTestId("nav-current-mark");
  const box = await mark.boundingBox();
  expect(box && box.width > 0 && box.height > 0).toBe(true);
  // The mark is painted: in forced colours its background is a system colour, never transparent.
  const markBackground = await mark.evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(markBackground).not.toBe("rgba(0, 0, 0, 0)");
  // F-052: version 3 uses medium weight; the aria-current mark and the bar above are the other two signals.
  await expect(current).toHaveCSS("font-weight", "500");
  await expect(page.getByTestId("simulated-data-marker")).toContainText("SIMULATED DATA");
  await expect(page.getByTestId("status-mode")).toHaveText(/^Mode: /);
}

test.describe("colour is not the only signal", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("with forced colours active", async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await signInAsEngager(page);
    await expectNonColourSignals(page);
  });

  test("in greyscale", async ({ page }) => {
    await signInAsEngager(page);
    await page.addStyleTag({ content: "html { filter: grayscale(1); }" });
    await expectNonColourSignals(page);
  });
});

test.describe("the brand comes from the profile", () => {
  const custom = (name: string) => `--${name.replaceAll(".", "-")}`;
  const expected = (name: TokenName) => overrides[name] ?? DESIGN_TOKENS.sets.light[name].value;

  test("each custom property is the profile's override or the package value", async ({ page }) => {
    await signInAsEngager(page);
    for (const name of ["color.brand.primary", "color.text", "color.surface", "font.size.body", "space.unit"] as const) {
      const value = await page.evaluate((property) => getComputedStyle(document.documentElement).getPropertyValue(property).trim(), custom(name));
      expect(value.toLowerCase(), name).toBe(expected(name).toLowerCase());
    }
  });

  test("the shell uses them: the body font size and the page area padding follow the tokens", async ({ page }) => {
    await signInAsEngager(page);
    await expect(page.locator("body")).toHaveCSS("font-size", expected("font.size.body"));
    const unit = Number.parseInt(expected("space.unit"), 10);
    // F-051 theme version 2: the page has the wider gutter of four space units (design-system.md 4).
    await expect(page.getByTestId("page-area")).toHaveCSS("padding-top", `${unit * 4}px`);
  });

  test("the contrast report can be written for this profile's overrides", () => {
    const output = "test-results/contrast-report-e2e-profile.json";
    let exitCode = 0;
    try {
      execFileSync("npm", ["run", "--silent", "tokens:contrast", "--", "--profile", profilePath, "--output", output], { stdio: "pipe" });
    } catch (error) {
      exitCode = (error as { status?: number }).status ?? 1;
    }
    const report = JSON.parse(readFileSync(output, "utf8"));
    expect(report.rows.length).toBeGreaterThan(0);
    expect(report.allPass, "every pair passes for this profile").toBe(true);
    expect(exitCode).toBe(0);
  });
});
