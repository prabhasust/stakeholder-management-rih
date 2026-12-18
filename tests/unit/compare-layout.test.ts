// F-052 T003 (TS-06; FR-004, FR-011, FR-012, FR-021): what the layout comparison fails and what it only lists. The
// owner's rule is "nothing moves, shrinks or is scaled", so a declared size, a line box, a word or the order of the page
// that differs is a failure. A width that follows its words, and a card that is shorter because its text now wraps onto
// fewer lines, are expected with smaller text and are listed for the reviewer. Small hand-made captures only.
import { describe, expect, it } from "vitest";
import { compareLayout, report, type LayoutCapture, type LayoutElement, type LayoutRecord } from "../../scripts/compare-layout";

const element = (changes: Partial<LayoutElement> = {}): LayoutElement => ({
  selector: "div.card", kind: "block", text: "Owners", box: { width: 300, height: 100 }, lineBox: 22, lines: 1,
  padding: "16px 16px 16px 16px", margin: "0px 0px 0px 0px", gap: "8px", radius: "12px", fontSize: "15px", stretched: false,
  ...changes,
});

const record = (elements: LayoutElement[], changes: Partial<LayoutRecord> = {}): LayoutRecord =>
  ({ route: "shell-home", viewport: "1440x900", density: "comfortable", scale: 1, elements, ...changes });

const capture = (...records: LayoutRecord[]): LayoutCapture => ({ commit: "0f299759", capturedAt: "2026-12-08", records });

const compareOne = (before: Partial<LayoutElement>, after: Partial<LayoutElement>) =>
  compareLayout(capture(record([element(before)])), capture(record([element(after)])));

describe("the layout comparison", () => {
  it("finds nothing between two equal captures, and ignores the text size, which is meant to change", () => {
    expect(compareOne({}, { fontSize: "12px" })).toEqual([]);
  });

  it.each([
    ["padding", { padding: "15px 16px 16px 16px" }],
    ["margin", { margin: "1px 0px 0px 0px" }],
    ["gap", { gap: "9px" }],
    ["radius", { radius: "11px" }],
    ["height", { box: { width: 300, height: 99 } }],
    ["width", { box: { width: 299, height: 100 } }],
  ])("fails on a 1 px change of %s", (property, changes) => {
    expect(compareOne({}, changes)).toMatchObject([{ failing: true, kind: "declared size", property }]);
  });

  it("fails on a 1 px change of an icon, a control's height and the sidebar's width", () => {
    expect(compareOne({ kind: "fixed" }, { kind: "fixed", box: { width: 299, height: 100 } })[0]).toMatchObject({ failing: true });
    expect(compareOne({ kind: "content" }, { kind: "content", box: { width: 300, height: 99 } })[0]).toMatchObject({ failing: true });
    expect(compareOne({ kind: "side" }, { kind: "side", box: { width: 263, height: 100 } })[0]).toMatchObject({ failing: true });
  });

  it("fails on a changed line box", () => {
    expect(compareOne({}, { lineBox: 18 })).toMatchObject([{ failing: true, kind: "declared size", property: "line box" }]);
  });

  it("fails on changed element text", () => {
    expect(compareOne({}, { text: "Owner" })).toMatchObject([{ failing: true, kind: "words or order" }]);
  });

  it("fails on changed document order, and on an element added or taken away", () => {
    const first = element({ selector: "h2", text: "A" });
    const second = element({ selector: "p", text: "B" });
    const before = capture(record([first, second]));
    expect(compareLayout(before, capture(record([second, first])))[0]).toMatchObject({ failing: true, kind: "words or order" });
    expect(compareLayout(before, capture(record([first])))[0]).toMatchObject({ failing: true, kind: "words or order" });
  });

  it("fails on a page zoom or scale other than 1", () => {
    const differences = compareLayout(capture(record([element()])), capture(record([element()], { scale: 0.9 })));
    expect(differences).toMatchObject([{ failing: true, property: "scale" }]);
  });

  it("lists, without failing, a width set by content (button, chip, pill, tab, automatic column)", () => {
    const differences = compareOne({ kind: "content" }, { kind: "content", box: { width: 280, height: 100 } });
    expect(differences).toMatchObject([{ failing: false, kind: "content-sized", property: "width" }]);
  });

  it("lists, without failing, a card that is shorter because its text wraps onto fewer lines", () => {
    const differences = compareOne({ lines: 3 }, { lines: 2, box: { width: 300, height: 78 } });
    expect(differences).toMatchObject([{ failing: false, kind: "content-sized", property: "height" }]);
  });

  it("lists, without failing, a neighbour stretched to the height of a card whose text now wraps less", () => {
    const parent = (lines: number, height: number) => element({ selector: "div.row", text: "", lines, box: { width: 600, height } });
    const neighbour = (height: number) => element({ selector: "div.card", stretched: true, box: { width: 300, height } });
    const differences = compareLayout(capture(record([parent(3, 100), neighbour(100)])), capture(record([parent(2, 78), neighbour(78)])));
    expect(differences.every((difference) => !difference.failing)).toBe(true);
  });

  // An inline box is as tall as its font, whatever its line box; the line box around it is compared on its own.
  it("lists, without failing, the height of an inline element whose line box is unchanged", () => {
    const differences = compareOne({ box: { width: 40, height: 18 } }, { inline: true, box: { width: 40, height: 15 } });
    expect(differences.filter((difference) => difference.property === "height")).toMatchObject([{ failing: false }]);
  });

  it("lists, without failing, a table cell that follows its row when text elsewhere wraps less", () => {
    const cell = (selector: string, lines: number, height: number) => element({ selector, text: "", lines, box: { width: 300, height } });
    const before = capture(record([cell("td.name", 3, 100), cell("td.date", 1, 100)]));
    const differences = compareLayout(before, capture(record([cell("td.name", 2, 78), cell("td.date", 1, 78)])));
    expect(differences.every((difference) => !difference.failing)).toBe(true);
  });

  it("fails when a compact record is on one side only", () => {
    const comfortable = record([element()]);
    const compact = record([element()], { density: "compact" });
    expect(compareLayout(capture(comfortable, compact), capture(comfortable))).toMatchObject([{ failing: true, density: "compact" }]);
    expect(compareLayout(capture(comfortable), capture(comfortable, compact))).toMatchObject([{ failing: true, density: "compact" }]);
  });

  it("writes a report that names the commits, the count of failures and each route", () => {
    const before = capture(record([element()]));
    const text = report(before, capture(record([element({ gap: "9px" })])), compareOne({}, { gap: "9px" }));
    expect(text).toContain("1 failing difference");
    expect(text).toContain("0f299759");
    expect(text).toContain("shell-home");
  });
});
