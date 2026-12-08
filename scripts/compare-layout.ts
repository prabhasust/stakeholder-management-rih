// F-052 T003 (FR-004, FR-011, FR-012, FR-021): compares the layout of every screen before and after theme version 3.
// The theme may change type and colour only, so this fails on a declared size, a line box, a word or the order of the
// page that differs, and on any zoom or scale. It lists, without failing, what smaller text is allowed to change.
// Evidence for gate G5, not a standing test. Run `npm run layout:compare` after both captures
// (tests/e2e/f052-layout-capture.spec.ts writes them).
import { readFileSync, writeFileSync } from "node:fs";

/**
 * How an element's width and height are decided, as the capture found it:
 * - "fixed": width and height are declared (an icon, an avatar, the current-item bar).
 * - "side": only the width is declared; the height follows the page (sidebar, rail, detail panel).
 * - "content": the width follows its words (button, chip, pill, tab, table cell, a flex item).
 * - "block": the width is given by the layout around it.
 */
export type ElementKind = "fixed" | "side" | "content" | "block";

export interface LayoutElement {
  selector: string;
  kind: ElementKind;
  /** The element's own words, not those of its children. */
  text: string;
  box: { width: number; height: number };
  /** The computed line height in px, for an element with words of its own; otherwise 0. */
  lineBox: number;
  /** How many lines of text are drawn inside the element. */
  lines: number;
  padding: string;
  margin: string;
  gap: string;
  radius: string;
  fontSize: string;
  /** True when the element is stretched to the height of its neighbours. */
  stretched: boolean;
  /** True for an inline box, whose height is its font's own. Read from the after capture only. */
  inline?: boolean;
}

export interface LayoutRecord {
  route: string;
  viewport: string;
  density: "comfortable" | "compact";
  /** The page zoom and any scale on the whole interface, multiplied; 1 when there is none. */
  scale: number;
  /** In document order. */
  elements: LayoutElement[];
}

export interface LayoutCapture {
  commit: string;
  capturedAt: string;
  records: LayoutRecord[];
}

export interface Difference {
  route: string;
  viewport: string;
  density: string;
  failing: boolean;
  kind: "declared size" | "words or order" | "content-sized";
  property: string;
  element: string;
  before: string;
  after: string;
}

/** Measurements are rounded to hundredths of a pixel when captured; anything under this is the same size. */
const SAME = 0.05;
const differs = (a: number, b: number) => Math.abs(a - b) > SAME;

const keyOf = (record: LayoutRecord) => `${record.route} ${record.viewport} ${record.density}`;

/** True when the two pages hold the same elements, with the same words, in the same order. */
function firstOrderDifference(before: LayoutElement[], after: LayoutElement[]): number {
  const same = (index: number) => before[index]?.selector === after[index]?.selector && before[index]?.text === after[index]?.text;
  for (let index = 0; index < Math.max(before.length, after.length); index += 1) if (!same(index)) return index;
  return -1;
}

const described = (element: LayoutElement | undefined) => (element === undefined ? "(nothing)" : `${element.selector} "${element.text}"`);

/** A table row and its cells are always as tall as the tallest cell of the row. */
const sharesRowHeight = (element: LayoutElement) => /^(tr|td|th)\b/.test(element.selector);

/**
 * A height may differ only because the text changed it: an inline box is as tall as its font; otherwise the text wraps
 * onto fewer lines, in the element itself or, for one stretched to its neighbours' height, somewhere else on the page
 * (the neighbour it is stretched to).
 */
function followsText(before: LayoutElement, after: LayoutElement, pageWrapsLess: boolean): boolean {
  if (after.inline && !differs(before.lineBox, after.lineBox)) return true;
  return after.lines < before.lines || ((before.stretched || sharesRowHeight(before)) && pageWrapsLess);
}

type Found = Pick<Difference, "failing" | "kind" | "property" | "element" | "before" | "after">;

function elementDifferences(before: LayoutElement, after: LayoutElement, pageWrapsLess: boolean): Found[] {
  const found: Found[] = [];
  const add = (failing: boolean, property: string, was: string | number, is: string | number) =>
    found.push({ failing, kind: failing ? "declared size" : "content-sized", property, element: described(before), before: String(was), after: String(is) });

  for (const property of ["padding", "margin", "gap", "radius"] as const) {
    if (before[property] !== after[property]) add(true, property, before[property], after[property]);
  }
  if (differs(before.lineBox, after.lineBox)) add(true, "line box", before.lineBox, after.lineBox);
  if (differs(before.box.width, after.box.width)) add(before.kind !== "content", "width", before.box.width, after.box.width);
  // The height of a sidebar or panel follows the page, so it is not looked at.
  if (before.kind !== "side" && differs(before.box.height, after.box.height)) {
    const allowed = before.kind !== "fixed" && followsText(before, after, pageWrapsLess);
    add(!allowed, "height", before.box.height, after.box.height);
  }
  return found;
}

function recordDifferences(before: LayoutRecord, after: LayoutRecord): Found[] {
  const found: Found[] = [];
  if (after.scale !== 1) {
    found.push({ failing: true, kind: "declared size", property: "scale", element: "the page", before: String(before.scale), after: String(after.scale) });
  }
  const moved = firstOrderDifference(before.elements, after.elements);
  if (moved >= 0) {
    // After one element is out of step the pairs no longer mean anything, so only the first place is reported.
    found.push({
      failing: true, kind: "words or order", property: `element ${moved}`, element: described(before.elements[moved]),
      before: described(before.elements[moved]), after: described(after.elements[moved]),
    });
    return found;
  }
  const wrapsLess = before.elements.some((element, index) => after.elements[index].lines < element.lines);
  for (const [index, element] of before.elements.entries()) found.push(...elementDifferences(element, after.elements[index], wrapsLess));
  return found;
}

/** Every difference between two captures, pairing records by route, viewport and density. */
export function compareLayout(before: LayoutCapture, after: LayoutCapture): Difference[] {
  const afterByKey = new Map(after.records.map((record) => [keyOf(record), record]));
  const beforeKeys = new Set(before.records.map(keyOf));
  const place = ({ route, viewport, density }: LayoutRecord) => ({ route, viewport, density });
  const missing = (record: LayoutRecord, side: "before" | "after"): Difference => ({
    ...place(record), failing: true, kind: "words or order", property: "record", element: "the page",
    before: side === "before" ? "(not captured)" : "captured", after: side === "after" ? "(not captured)" : "captured",
  });

  const differences = before.records.flatMap((record): Difference[] => {
    const other = afterByKey.get(keyOf(record));
    if (other === undefined) return [missing(record, "after")];
    return recordDifferences(record, other).map((found) => ({ ...place(record), ...found }));
  });
  return [...differences, ...after.records.filter((record) => !beforeKeys.has(keyOf(record))).map((record) => missing(record, "before"))];
}

/** The Markdown evidence page: the totals, then each page with a difference. */
export function report(before: LayoutCapture, after: LayoutCapture, differences: Difference[]): string {
  const failing = differences.filter((difference) => difference.failing).length;
  const lines = [
    "# Layout comparison (F-052 FR-021)",
    "",
    `Before: commit \`${before.commit}\`, captured ${before.capturedAt}. After: commit \`${after.commit}\`, captured ${after.capturedAt}.`,
    `Pages compared: ${before.records.length} (route × viewport × density).`,
    "",
    `**${failing} failing difference${failing === 1 ? "" : "s"}**; ${differences.length - failing} content-sized differences, allowed by FR-011 and listed below.`,
  ];
  const pages = new Map<string, Difference[]>();
  for (const difference of differences) {
    const key = `${difference.route} — ${difference.viewport}, ${difference.density}`;
    pages.set(key, [...(pages.get(key) ?? []), difference]);
  }
  for (const [page, found] of pages) {
    lines.push("", `## ${page}`, "", "| Verdict | What | Element | Before | After |", "|---|---|---|---|---|");
    const cell = (value: string) => value.replaceAll("|", "\\|").replaceAll("\n", " ").slice(0, 80);
    for (const difference of found) {
      lines.push(`| ${difference.failing ? "**FAILS**" : "listed"} (${difference.kind}) | ${difference.property} | ${cell(difference.element)} | ${cell(difference.before)} | ${cell(difference.after)} |`);
    }
  }
  return `${lines.join("\n")}\n`;
}

/** A capture file leaves out zero and empty values; this puts them back. */
export function readCapture(path: string): LayoutCapture {
  const capture = JSON.parse(readFileSync(path, "utf8")) as LayoutCapture;
  const zero: LayoutElement = {
    selector: "", kind: "block", text: "", box: { width: 0, height: 0 }, lineBox: 0, lines: 0,
    padding: "0px 0px 0px 0px", margin: "0px 0px 0px 0px", gap: "", radius: "0px", fontSize: "", stretched: false,
  };
  return { ...capture, records: capture.records.map((record) => ({ ...record, elements: record.elements.map((element) => ({ ...zero, ...element })) })) };
}

if (process.argv[1]?.endsWith("compare-layout.ts")) {
  const folder = "specs/052-theme-version-3-light/evidence/layout";
  const read = (name: string) => readCapture(`${folder}/${name}.json`);
  const [before, after] = [read("before"), read("after")];
  const differences = compareLayout(before, after);
  writeFileSync(`${folder}/compare.md`, report(before, after, differences));
  const failing = differences.filter((difference) => difference.failing).length;
  console.log(`${failing} failing and ${differences.length - failing} listed differences. Written to ${folder}/compare.md.`);
  if (failing > 0) process.exitCode = 1;
}
