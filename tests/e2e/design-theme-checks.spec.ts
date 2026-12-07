// F-051 T029 (TS-15; FR-057, FR-021; SC-016, SC-006; threat T-51-10): five checks over every entry of the screen list,
// so a screen left unthemed fails. (a) the sidebar is the brand colour; (b) one page title in the title colour and at
// least one card; (c) a card title is plain bold text (version 2 of the design: no badge); (d) no capitals by style;
// (e) every colour, text size and radius drawn comes from a token. showInBrowser also waits for the SIMULATED DATA tag.
// Each check is shown to find a planted bad example.
import { expect, test, type Page } from "@playwright/test";
import { DESIGN_SCREENS, showInBrowser } from "./design-screens";

test.use({ viewport: { width: 1280, height: 800 } });

/** A screen that is one message with no heading of its own; F-051 adds no words to it (FR-043). */
const MESSAGE_ONLY = new Set(["shell-hub-unavailable"]);

/** What a CSS value built from a token resolves to in this page. */
const resolved = (page: Page, property: "color" | "background-color" | "border-radius", token: string) =>
  page.evaluate(([name, value]) => {
    const probe = document.body.appendChild(document.createElement("div"));
    probe.style.setProperty(name, `var(${value})`);
    const result = getComputedStyle(probe).getPropertyValue(name);
    probe.remove();
    return result;
  }, [property, token] as const);

/** (a) The sidebar's colour, or null where the screen shows no sidebar. */
const sidebarColour = (page: Page) => page.evaluate(() => {
  const sidebar = document.querySelector(".shell-sidebar");
  return sidebar === null || sidebar.getClientRects().length === 0 ? null : getComputedStyle(sidebar).backgroundColor;
});

/** (b) The colour of each title a person sees: the record's name on a record page, else the heading. */
const titleColours = (page: Page) => page.evaluate(() => {
  const record = document.querySelectorAll(".record-page-name");
  const headings = record.length > 0 ? record : document.querySelectorAll("h1, .privacy-notice h2");
  return [...headings].filter((heading) => heading.getClientRects().length > 0).map((heading) => getComputedStyle(heading).color);
});

/** (b) How many surfaces are drawn as cards: the card's colour and corners, wide enough to hold content. */
const cardCount = (page: Page, background: string, radius: string) => page.evaluate(([colour, corner]) =>
  [...document.querySelectorAll("body *")].filter((element) => {
    const style = getComputedStyle(element);
    return style.backgroundColor === colour && style.borderTopLeftRadius === corner && element.getBoundingClientRect().width >= 200;
  }).length, [background, radius] as const);

/** (c) Card titles that are not plain bold text. */
const badCardTitles = (page: Page) => page.evaluate(() =>
  [...document.querySelectorAll(".section-title-row")]
    .filter((row) => row.querySelector(".title-badge") !== null || Number(getComputedStyle(row.querySelector(".section-title")!).fontWeight) < 600)
    .map((row) => row.textContent ?? ""));

/** (d) Buttons, tabs and menu items written in capitals by a style. */
const capitals = (page: Page) => page.evaluate(() =>
  [...document.querySelectorAll("button, [role='tab'], [role='menuitem'], nav a")]
    .filter((control) => getComputedStyle(control).textTransform === "uppercase")
    .map((control) => control.textContent ?? ""));

/** (e) Drawn colours, text sizes and radii that no custom property (token) of the page gives. */
const untokened = (page: Page) => page.evaluate(() => {
  const probe = document.body.appendChild(document.createElement("div"));
  const roles = { color: new Set<string>(["rgba(0, 0, 0, 0)"]), "font-size": new Set<string>(), "border-top-left-radius": new Set(["0px", "50%", "100%"]) };
  // The chosen value set and the density can sit on the root or on a wrapper (the style guide), so read both.
  const holders = [document.documentElement, ...document.querySelectorAll("[data-set], [data-density]")];
  for (const holder of holders) {
    const style = getComputedStyle(holder);
    for (const name of [...style].filter((property) => property.startsWith("--"))) {
      const value = style.getPropertyValue(name);
      for (const role of Object.keys(roles) as (keyof typeof roles)[]) {
        probe.style.cssText = "";
        probe.style.setProperty(role, value);
        if (probe.style.getPropertyValue(role) !== "") roles[role].add(getComputedStyle(probe).getPropertyValue(role));
      }
    }
  }
  probe.remove();
  // Native check boxes, radios and option lists are drawn by the browser; drawings (svg) take the text colour.
  const skip = "option, input[type='checkbox'], input[type='radio'], svg *, head, head *, script, style";
  const found = new Set<string>();
  for (const element of document.querySelectorAll("body *")) {
    if (element.matches(skip) || element.getClientRects().length === 0) continue;
    const style = getComputedStyle(element);
    const check = (what: string, value: string, allowed: Set<string>) => {
      if (!allowed.has(value)) found.add(`${what} ${value} on <${element.tagName.toLowerCase()} class="${element.getAttribute("class") ?? ""}">`);
    };
    check("colour", style.color, roles.color);
    check("background", style.backgroundColor, roles.color);
    if (parseFloat(style.borderTopWidth) > 0 && style.borderTopStyle !== "none") check("border", style.borderTopColor, roles.color);
    check("radius", style.borderTopLeftRadius, roles["border-top-left-radius"]);
    check("text size", style.fontSize, roles["font-size"]);
  }
  return [...found];
});

for (const screen of DESIGN_SCREENS) {
  test(`${screen.id} wears the theme`, async ({ page }) => {
    await showInBrowser(page, screen);
    await expect(page.getByTestId("skeleton")).toHaveCount(0, { timeout: 20_000 });

    const sidebar = await sidebarColour(page);
    if (sidebar !== null) expect.soft(sidebar, "(a) sidebar").toBe(await resolved(page, "background-color", "--component-sidebar-background"));

    const titleColour = await resolved(page, "color", "--component-title-text");
    const wanted = MESSAGE_ONLY.has(screen.id) ? [] : [titleColour];
    expect.soft(await titleColours(page), "(b) one page title in the title colour").toEqual(wanted);
    const cards = await cardCount(page, await resolved(page, "background-color", "--component-card-background"), await resolved(page, "border-radius", "--component-card-radius"));
    expect.soft(cards, "(b) at least one card").toBeGreaterThan(0);

    expect.soft(await badCardTitles(page), "(c) card titles").toEqual([]);
    expect.soft(await capitals(page), "(d) capitals").toEqual([]);
    expect.soft(await untokened(page), "(e) values outside the tokens").toEqual([]);
  });
}

test("each check finds a planted bad example", async ({ page }) => {
  await showInBrowser(page, DESIGN_SCREENS.find((screen) => screen.id === "shell-home")!);
  await expect(page.getByTestId("skeleton")).toHaveCount(0);
  const brand = await resolved(page, "background-color", "--component-sidebar-background");
  const titleColour = await resolved(page, "color", "--component-title-text");
  const card = [await resolved(page, "background-color", "--component-card-background"), await resolved(page, "border-radius", "--component-card-radius")] as const;
  await page.addStyleTag({ content: [
    ".shell-sidebar { background: rgb(1, 2, 3) !important; }",
    "h1 { color: rgb(1, 2, 3) !important; }",
    "body * { border-radius: 0 !important; }",
    ".section-title { font-weight: 400 !important; }",
    "button { text-transform: uppercase !important; }",
  ].join("\n") });

  expect(await sidebarColour(page)).not.toBe(brand);
  expect(await titleColours(page)).not.toEqual([titleColour]);
  expect(await cardCount(page, ...card)).toBe(0);
  expect((await badCardTitles(page)).length).toBeGreaterThan(0);
  expect((await capitals(page)).length).toBeGreaterThan(0);
  expect((await untokened(page)).some((finding) => finding.includes("rgb(1, 2, 3)"))).toBe(true);
});
