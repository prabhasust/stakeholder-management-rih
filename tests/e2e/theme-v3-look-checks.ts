// F-052 T019 (TS-08; FR-002, FR-005, FR-006, FR-008, FR-021, FR-022, FR-026): the version 3 look checks V3-A to V3-G of
// contracts/theme-v3-ui.md section 6. Each reads the drawn page and returns what is wrong, one line per finding, naming
// the screen, so an empty list means the screen passes. Colours are compared with the page's own custom properties, so
// the same checks hold under a second brand. design-theme-checks.spec.ts runs them over every screen. Test code only.
import type { Page } from "@playwright/test";

/** A screen that is one message with no heading of its own. */
const NO_TITLE = new Set(["shell-hub-unavailable"]);

/** Grounds that are tinted: secondary and error text may not sit on any of them (FR-008). */
const TINTS = [
  "--color-brand-light", "--color-table-header", "--color-avatar-background", "--color-surface-alt",
  "--color-sidebar-hover", "--color-sidebar-current-background", "--color-tile-background",
  "--color-tint-good-background", "--color-tint-warn-background", "--color-tint-bad-background", "--color-tint-neutral-background",
];
/** Grounds that are not tints, whatever else shares their value in a set. */
const PLAIN_GROUNDS = ["--color-surface", "--color-canvas", "--color-sidebar-background"];

/** What `var(token)` resolves to in this page, as the browser reports a colour. */
export const resolvedColour = (page: Page, token: string): Promise<string> => page.evaluate((name) => {
  const probe = document.body.appendChild(document.createElement("div"));
  probe.style.color = `var(${name})`;
  const colour = getComputedStyle(probe).color;
  probe.remove();
  return colour;
}, token);

/** True when a font stack asks for a serif face anywhere ("sans-serif" is not one). */
const SERIF_STACK = /(^|,\s*)(ui-)?serif\b|georgia|times|cambria|garamond|palatino|charter|iowan/i;

/** V3-A: the title a person sees is small, medium weight, heading slate and not serif. */
export async function titleFindings(page: Page, screen: string): Promise<string[]> {
  if (NO_TITLE.has(screen)) return [];
  const heading = await resolvedColour(page, "--color-text-heading");
  const titles = await page.evaluate(() => {
    const seen = (selector: string) => [...document.querySelectorAll(selector)]
      .filter((element) => element.getClientRects().length > 0 && element.closest(".style-guide-preview") === null);
    // The privacy notice covers the page, so its own title is the one read there.
    const notice = seen(".privacy-notice h2");
    const record = seen(".record-page-name, .record-header-name, .title-row-name");
    const titles = notice.length > 0 ? notice : record.length > 0 ? record : seen("h1");
    return titles.map((element) => {
      const style = getComputedStyle(element);
      return { size: style.fontSize, weight: style.fontWeight, colour: style.color, family: style.fontFamily, isNotice: notice.length > 0 };
    });
  });
  if (titles.length === 0) return [`${screen}: V3-A no title is drawn`];
  return titles.flatMap((title) => {
    const wanted = { size: title.isNotice ? "13px" : "18px", weight: "500", colour: heading };
    const wrong = (["size", "weight", "colour"] as const)
      .filter((part) => title[part] !== wanted[part])
      .map((part) => `${screen}: V3-A title ${part} is ${title[part]}, not ${wanted[part]}`);
    return SERIF_STACK.test(title.family) ? [...wrong, `${screen}: V3-A title is in a serif face (${title.family})`] : wrong;
  });
}

/** V3-B: the sidebar is pale, and the current item has its tint, weight, `aria-current` and warm bar. */
export async function sidebarFindings(page: Page, screen: string): Promise<string[]> {
  const sidebar = page.locator(".shell-sidebar");
  if (!(await sidebar.isVisible())) return [];
  const wanted = {
    sidebar: await resolvedColour(page, "--color-sidebar-background"),
    fill: await resolvedColour(page, "--color-sidebar-current-background"),
    bar: await resolvedColour(page, "--color-sidebar-current-bar"),
  };
  const drawn = await sidebar.evaluate((element) => ({
    sidebar: getComputedStyle(element).backgroundColor,
    path: window.location.pathname,
    // A user whose role has no such item (the refused /admin page) has no link to mark.
    hasLinkHere: element.querySelector(`a[href="${window.location.pathname}"]`) !== null,
    current: [...element.querySelectorAll("a.nav-current, a[aria-current='page']")].map((item) => {
      const mark = item.querySelector("[data-testid='nav-current-mark']");
      return {
        fill: getComputedStyle(item).backgroundColor,
        weight: getComputedStyle(item).fontWeight,
        marked: item.getAttribute("aria-current"),
        bar: mark === null ? "missing" : getComputedStyle(mark).backgroundColor,
      };
    }),
  }));
  const findings: string[] = [];
  const expectEqual = (what: string, got: string | null, want: string) => {
    if (got !== want) findings.push(`${screen}: V3-B ${what} is ${got}, not ${want}`);
  };
  expectEqual("sidebar background", drawn.sidebar, wanted.sidebar);
  if (drawn.hasLinkHere && drawn.current.length === 0) findings.push(`${screen}: V3-B no sidebar item is current at ${drawn.path}`);
  for (const item of drawn.current) {
    expectEqual("current item fill", item.fill, wanted.fill);
    expectEqual("current item weight", item.weight, "500");
    expectEqual("current item aria-current", item.marked, "page");
    expectEqual("current item bar", item.bar, wanted.bar);
  }
  return findings;
}

/** V3-B at phone width: on Home the bottom bar marks Home the same way. */
export async function bottomBarFindings(page: Page, screen: string): Promise<string[]> {
  const home = page.getByTestId("bottom-bar-home");
  if (new URL(page.url()).pathname !== "/" || !(await home.isVisible())) return [];
  const wanted = {
    marked: "page",
    weight: "500",
    fill: await resolvedColour(page, "--color-sidebar-current-background"),
    bar: await resolvedColour(page, "--color-sidebar-current-bar"),
  };
  const drawn: Record<keyof typeof wanted, string | null> = await home.evaluate((element) => ({
    marked: element.getAttribute("aria-current"),
    weight: getComputedStyle(element).fontWeight,
    fill: getComputedStyle(element).backgroundColor,
    bar: getComputedStyle(element, "::before").backgroundColor,
  }));
  return (Object.keys(wanted) as (keyof typeof wanted)[])
    .filter((part) => drawn[part] !== wanted[part])
    .map((part) => `${screen}: V3-B bottom bar Home ${part} is ${drawn[part]}, not ${wanted[part]}`);
}

/** V3-C: every primary button a person can press is the orange accent with its dark navy label (FU-F052-06). */
export async function primaryButtonFindings(page: Page, screen: string): Promise<string[]> {
  const wanted = `${await resolvedColour(page, "--color-brand-onAccent")} on ${await resolvedColour(page, "--color-brand-accent")}`;
  // The style guide draws all three value sets side by side; its samples are checked by its own specs.
  const drawn = await page.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>(".button-primary")]
    .filter((button) => button.getClientRects().length > 0 && !button.disabled && !button.matches(":hover") && button.closest(".style-guide-preview") === null)
    .map((button) => `${getComputedStyle(button).color} on ${getComputedStyle(button).backgroundColor}`));
  return drawn.filter((colours) => colours !== wanted).map((colours) => `${screen}: V3-C primary button is ${colours}, not ${wanted}`);
}

/** V3-D: nothing on the page asks for a serif face. */
export async function serifFindings(page: Page, screen: string): Promise<string[]> {
  const families = await page.evaluate(() => [...document.querySelectorAll("body, body *")]
    .filter((element) => element.getClientRects().length > 0)
    .map((element) => ({ family: getComputedStyle(element).fontFamily, at: `<${element.tagName.toLowerCase()} class="${element.getAttribute("class") ?? ""}">` })));
  return [...new Set(families.filter(({ family }) => SERIF_STACK.test(family)).map(({ family, at }) => `${screen}: V3-D serif face ${family} on ${at}`))];
}

/** V3-E: in simulated mode the "Simulated data" pill is shown, with its name. */
export async function pillFindings(page: Page, screen: string): Promise<string[]> {
  const pill = page.getByTestId("simulated-data-marker");
  if (!(await pill.isVisible())) return [`${screen}: V3-E the "Simulated data" pill is not visible`];
  const name = (await pill.getAttribute("aria-label")) ?? (await pill.innerText());
  return /simulated data/i.test(name) ? [] : [`${screen}: V3-E the pill is named "${name}"`];
}

/** V3-F: no secondary text and no error text sits on a tinted ground. */
export async function tintFindings(page: Page, screen: string): Promise<string[]> {
  const colours = async (tokens: readonly string[]) => Promise.all(tokens.map((token) => resolvedColour(page, token)));
  const plain = await colours(PLAIN_GROUNDS);
  const tints = (await colours(TINTS)).filter((tint) => !plain.includes(tint));
  const quiet = await colours(["--color-text-muted", "--color-status-risk"]);
  const found = await page.evaluate(([textColours, tintColours]) => {
    // The nearest ancestor that paints a background is what the words sit on.
    const groundOf = (element: Element | null): string => {
      if (element === null) return "";
      const colour = getComputedStyle(element).backgroundColor;
      return colour === "rgba(0, 0, 0, 0)" ? groundOf(element.parentElement) : colour;
    };
    const hasOwnWords = (element: Element) => [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? "").trim() !== "");
    return [...document.querySelectorAll("body *")]
      .filter((element) => element.getClientRects().length > 0 && hasOwnWords(element) && element.closest(".style-guide-preview, option") === null)
      .filter((element) => textColours.includes(getComputedStyle(element).color) && tintColours.includes(groundOf(element)))
      .map((element) => `"${(element.textContent ?? "").trim().slice(0, 40)}" is ${getComputedStyle(element).color} on ${groundOf(element)} (class="${element.getAttribute("class") ?? ""}")`);
  }, [quiet, tints] as const);
  return found.map((finding) => `${screen}: V3-F ${finding}`);
}

/** V3-G: at phone width every field's own text is 16 px, so the phone does not zoom into it. */
export async function phoneFieldFindings(page: Page, screen: string): Promise<string[]> {
  const small = await page.evaluate(() => [...document.querySelectorAll("input:not([type='checkbox']):not([type='radio']), select, textarea")]
    .filter((field) => field.getClientRects().length > 0 && getComputedStyle(field).fontSize !== "16px")
    .map((field) => `${field.getAttribute("name") ?? field.getAttribute("aria-label") ?? field.id} is ${getComputedStyle(field).fontSize}`));
  return small.map((field) => `${screen}: V3-G field ${field}`);
}
