// T088 (F-010 FR-028, FR-029, FR-031, FS-CAP-08, NFR-UX-02; threat T-12): the shell inside a Teams tab, and the command
// palette. No Teams client is used: the tab is the address with `host=teams`, `theme` and `page` (R-09). A real Teams
// client is a person's sandbox run (H9, F-018).
//
// `host` and `theme` are kept in sessionStorage from the first load, so they survive the sign-in round trip; `page` is
// read when the shell opens, so those tests open the Teams address again once signed in.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { DESIGN_TOKENS } from "../../packages/design-tokens";
import { HUB_ROLE_IDS, HUB_ROLE_LABELS, NAVIGATION_CATALOGUE } from "../../packages/navigation-catalogue";
import { singleRoleUser, type ShellUser } from "../helpers/shell-users";
import { expectSignedInAs, HOME_GREETING, openSignedIn, signInAs, signInToShell } from "./support";

const engager = singleRoleUser("engager");

async function signInInTeams(page: Page, user: ShellUser, query: string): Promise<void> {
  await page.goto(`/?${query}`);
  await signInAs(page, user.userPrincipalName);
  await expectSignedInAs(page, user.displayName as string);
}

async function expectNoViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const findings = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id} at ${node.target.join(" ")}`));
  expect(findings).toEqual([]);
}

test.use({ viewport: { width: 1280, height: 900 } });

test("with host=teams there is no logo and app-name header, and the status strip and the user menu show", async ({ page }) => {
  await signInInTeams(page, engager, "host=teams");
  await expect(page.getByTestId("teams-bar")).toBeVisible();
  await expect(page.getByTestId("shell-header")).toHaveCount(0);
  await expect(page.getByTestId("shell-logo")).toHaveCount(0);
  await expect(page.getByTestId("shell-app-name")).toHaveCount(0);
  await expect(page.getByTestId("teams-bar").getByTestId("status-strip")).toBeVisible();
  await expect(page.getByTestId("teams-bar").getByTestId("user-menu-button")).toBeVisible();
});

for (const theme of ["dark", "contrast"] as const) {
  test(`theme=${theme} applies the ${theme} token set and axe reports no violation`, async ({ page }) => {
    await signInInTeams(page, engager, `host=teams&theme=${theme}`);
    for (const name of ["color.text", "color.surface", "color.brand.primary"] as const) {
      const property = `--${name.replaceAll(".", "-")}`;
      const value = await page.evaluate((custom) => getComputedStyle(document.documentElement).getPropertyValue(custom).trim(), property);
      expect(value.toLowerCase(), name).toBe(DESIGN_TOKENS.sets[theme][name].value.toLowerCase());
    }
    await expectNoViolations(page);
  });
}

test("page=stakeholders opens Stakeholders for an allowed role", async ({ page }) => {
  await signInInTeams(page, engager, "host=teams");
  await openSignedIn(page, "/?host=teams&page=stakeholders");
  await expect(page.getByTestId("page-title")).toHaveText("Stakeholders");
  await expect(page).toHaveURL(/\/stakeholders$/);
});

test("page=admin as a seeded Engager shows the refused message", async ({ page }) => {
  await signInInTeams(page, engager, "host=teams");
  await openSignedIn(page, "/?host=teams&page=admin");
  await expect(page.getByTestId("page-title")).toHaveText("Admin");
  await expect(page.getByTestId("page-message")).toHaveText(
    "You can't open this page with your current access. It needs the role SRIH Hub Administrator. Ask your hub administrator.",
  );
});

test("the strip shows the mode as text, and the connector-status place keeps its width in Teams", async ({ page }) => {
  await signInToShell(page, engager);
  const widthInBrowser = (await page.getByTestId("connector-status-place").boundingBox())?.width;
  await openSignedIn(page, "/?host=teams");
  await expect(page.getByTestId("teams-bar")).toBeVisible();
  await expect(page.getByTestId("status-mode")).toHaveText(/^Mode: (simulated|sandbox|live|unknown)$/);
  const widthInTeams = (await page.getByTestId("connector-status-place").boundingBox())?.width;
  expect(widthInBrowser).toBeGreaterThan(0);
  expect(widthInTeams).toBe(widthInBrowser);
});

for (const role of HUB_ROLE_IDS) {
  test(`Ctrl+K as a seeded ${HUB_ROLE_LABELS[role]} lists exactly the answer-key items, and choosing one opens it`, async ({ page }) => {
    const user = singleRoleUser(role);
    await signInToShell(page, user);
    await page.keyboard.press("Control+k");
    const palette = page.locator("dialog[open][data-testid='command-palette']");
    await expect(palette).toBeVisible();
    const titles = NAVIGATION_CATALOGUE.filter((item) => user.navigationItems.includes(item.itemKey)).map((item) => item.title);
    await expect(palette.getByRole("option")).toHaveText(titles);
    const target = NAVIGATION_CATALOGUE.find((item) => item.itemKey === user.navigationItems[user.navigationItems.length - 1])!;
    await palette.getByRole("option", { name: target.title, exact: true }).click();
    await expect(palette).toHaveCount(0);
    // F-051 FR-039: where Home is the target, its h1 is the greeting.
    await expect(page.getByTestId("page-title")).toHaveText(target.itemKey === "home" ? HOME_GREETING : target.title);
  });
}
