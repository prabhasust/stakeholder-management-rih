// F-052 T003 and T029 (TS-06; FR-004, FR-011, FR-012, FR-021): measures every screen so the layout before theme
// version 3 can be compared with the layout after it (scripts/compare-layout.ts). Evidence only: it runs when
// F052_LAYOUT is "before" or "after" (`npm run test:e2e:layout-before` / `-after`) and is skipped otherwise.
// Light set, one seeded user per entry, the clock fixed. Synthetic data only.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import type { LayoutElement, LayoutRecord } from "../../scripts/compare-layout";
import { DESIGN_SCREENS, showInBrowser, waitUntilLoaded, type DesignScreen } from "./design-screens";

const side = process.env.F052_LAYOUT;
const folder = "specs/052-theme-version-3-light/evidence/layout";
/** One file per measured page. Outside test-results, which each run empties, so a failed page can be measured alone. */
const parts = `node_modules/.cache/f052-layout-${side}`;

const VIEWPORTS = [{ width: 1440, height: 900 }, { width: 1024, height: 768 }, { width: 390, height: 844 }];
/** FR-011 holds in either density; these three are the list, record and form screens. */
const ALSO_COMPACT = ["register-stakeholder-list", "register-person-page", "register-new-person-form"];
const NOW = new Date("2026-12-08T10:00:00+11:00");

test.skip(side !== "before" && side !== "after", "Set F052_LAYOUT=before or after to capture the layout.");

interface Case { screen: DesignScreen; width: number; height: number; density: LayoutRecord["density"] }

const CASES: Case[] = DESIGN_SCREENS.flatMap((screen) => VIEWPORTS
  // The More panel exists only on a phone.
  .filter((viewport) => screen.id !== "shell-more-panel" || viewport.width < 768)
  .flatMap((viewport) => (ALSO_COMPACT.includes(screen.id) ? ["comfortable", "compact"] as const : ["comfortable"] as const)
    .map((density) => ({ screen, ...viewport, density }))));

/**
 * Every drawn element of the page, in document order. Values that are zero or empty are left out to keep the file
 * small; scripts/compare-layout.ts puts them back.
 */
function measure(page: Page): Promise<{ scale: number; elements: Partial<LayoutElement>[] }> {
  return page.evaluate(() => {
    const round = (value: number) => Math.round(value * 100) / 100;
    /** The declared value, so an `auto` margin that follows a neighbour's words is read as `auto`. */
    const declared = (element: Element, properties: string[]) =>
      properties.map((property) => String(element.computedStyleMap().get(property) ?? "")).join(" ");
    const kindOf = (element: Element, style: CSSStyleDeclaration, contentSized: boolean) => {
      if (element.matches("svg, .icon, .avatar, .icon-tile, .product-mark, .nav-current-mark, input[type='checkbox'], input[type='radio']")) return "fixed";
      if (element.matches(".shell-sidebar, .detail-panel, .ask-pane")) return "side";
      const parent = element.parentElement === null ? "" : getComputedStyle(element.parentElement).display;
      const follows = contentSized || style.display.startsWith("inline") || style.display.startsWith("table")
        || parent.includes("flex") || parent.includes("grid") || element.matches("button, select, .status-pill, .chip");
      return follows ? "content" : "block";
    };
    /** The tops of the lines of text drawn inside an element, one per line. */
    const linesIn = (element: Element) => {
      const tops = new Set<number>();
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        if (!node.textContent?.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const rect of range.getClientRects()) tops.add(Math.round(rect.top / 4));
      }
      return tops.size;
    };

    const contentSized = new WeakSet<Element>();
    const elements: Record<string, unknown>[] = [];
    for (const element of document.body.querySelectorAll("*")) {
      if (element.closest("script, style, option, svg *") !== null || element.getClientRects().length === 0) continue;
      const style = getComputedStyle(element);
      const parent = element.parentElement!;
      const kind = kindOf(element, style, contentSized.has(parent));
      // What sits inside a part sized by its words is sized by those words too.
      if (kind === "content" && !style.display.startsWith("block")) contentSized.add(element);
      else if (contentSized.has(parent)) contentSized.add(element);
      const text = [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent ?? "").join("").replace(/\s+/g, " ").trim();
      const box = element.getBoundingClientRect();
      const parentStyle = getComputedStyle(parent);
      const classes = [...element.classList].map((name) => `.${name}`).join("");
      const testId = element.getAttribute("data-testid");
      const measured: Record<string, unknown> = {
        selector: `${element.tagName.toLowerCase()}${classes}${testId === null ? "" : `[${testId}]`}`,
        kind,
        text,
        box: { width: round(box.width), height: round(box.height) },
        lineBox: text === "" ? 0 : round(parseFloat(style.lineHeight) || 0),
        lines: linesIn(element),
        padding: declared(element, ["padding-top", "padding-right", "padding-bottom", "padding-left"]),
        margin: declared(element, ["margin-top", "margin-right", "margin-bottom", "margin-left"]),
        gap: style.gap === "normal" ? "" : style.gap,
        radius: style.borderRadius,
        fontSize: text === "" ? "" : style.fontSize,
        stretched: (parentStyle.display.includes("flex") || parentStyle.display.includes("grid")) && ["normal", "stretch"].includes(parentStyle.alignItems),
        inline: style.display === "inline",
      };
      const empty = ["", 0, false, "0px 0px 0px 0px", "0px"];
      for (const [name, value] of Object.entries(measured)) if (empty.includes(value as never)) delete measured[name];
      elements.push(measured);
    }
    const scaleOf = (element: Element) => {
      const style = getComputedStyle(element);
      return (Number(style.zoom) || 1) * (style.transform === "none" ? 1 : new DOMMatrix(style.transform).a);
    };
    const scale = (window.visualViewport?.scale ?? 1) * scaleOf(document.documentElement) * scaleOf(document.body);
    return { scale: round(scale), elements };
  });
}

for (const { screen, width, height, density } of CASES) {
  test(`${side}: ${screen.id} at ${width} × ${height}, ${density}`, async ({ page }) => {
    mkdirSync(parts, { recursive: true });
    await page.setViewportSize({ width, height });
    // A screen that drives the clock itself cannot also have it fixed; it shows no date.
    if (!screen.ownClock) await page.clock.setFixedTime(NOW);
    if (density === "compact") await page.addInitScript(() => window.sessionStorage.setItem("srih.density", "compact"));
    await showInBrowser(page, screen);
    await waitUntilLoaded(page, screen);
    // Cards and panels fill in after their title shows.
    await page.waitForTimeout(600);
    await page.mouse.move(0, 0);
    const record = { route: screen.id, viewport: `${width}x${height}`, density, ...(await measure(page)) };
    writeFileSync(`${parts}/${screen.id}.${width}.${density}.json`, JSON.stringify(record));
  });
}

test(`${side}: puts the pages together, one record a line`, () => {
  mkdirSync(folder, { recursive: true });
  const files = readdirSync(parts).sort();
  expect(files.length, "every screen, viewport and density was measured").toBe(CASES.length);
  const commit = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  const records = files.map((file) => readFileSync(`${parts}/${file}`, "utf8"));
  writeFileSync(`${folder}/${side}.json`, `{"commit":"${commit}","capturedAt":"${new Date().toISOString()}","records":[\n${records.join(",\n")}\n]}\n`);
});
