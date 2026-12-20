// @vitest-environment jsdom
// F-051 T026 (TS-13; FR-058, FR-031; SC-020): the "Use the theme" section of the style guide shows Page, Card and
// SectionTitle with each kind of card, and every word it draws comes from the theme sample or is one of its own few
// fixed words. A hand-written example string would fail the scan.
import { cleanup, render } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { UseTheTheme } from "../../apps/web/src/features/style-guide/sections/UseTheTheme";
import themeSample from "../../data/synthetic/generated/theme-sample.json";

afterEach(cleanup);

/** The section's own words: its heading, the three component names with their sentence, and what the shared parts add. */
const OWN_WORDS = [
  "Use the theme", "Build a screen from ", "Page", " and ", "Card", ". A card’s heading is a ", "SectionTitle", ".",
  "Interaction", "Commitment", "Issue", "Risk",
];

const sampleStrings = (value: unknown): string[] =>
  typeof value === "string" ? [value] : value !== null && typeof value === "object" ? Object.values(value).flatMap(sampleStrings) : [];

/** Every piece of text drawn, one entry for each text node. */
function drawnText(root: Node): string[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const found: string[] = [];
  while (walker.nextNode()) found.push(walker.currentNode.textContent ?? "");
  return found;
}

/** Text that is neither sample text, own words, nor a count worked out from the sample's numbers. */
function handWritten(texts: string[]): string[] {
  const known = new Set([...OWN_WORDS, ...sampleStrings(themeSample)]);
  return texts.filter((text) => !known.has(text) && !/^(\s|Total |\d+|\(|%\)|\(\d+%\))*$/.test(text));
}

describe("the Use the theme section", () => {
  const show = () => render(createElement(UseTheTheme)).container;

  it("names the three components and shows each card of the sample, one of each kind", () => {
    const container = show();
    expect([...container.querySelectorAll("code")].map((code) => code.textContent)).toEqual(["Page", "Card", "SectionTitle"]);
    expect(container.querySelector(".theme-page")).not.toBeNull();
    expect([...container.querySelectorAll(".kind-chip")].map((chip) => chip.textContent)).toEqual(["Interaction", "Commitment", "Issue", "Risk"]);
    const titles = [...container.querySelectorAll(".theme-card .section-title")].map((title) => title.textContent);
    expect(titles).toEqual([...themeSample.theme.cards.map((card) => card.title), themeSample.theme.donut.title]);
  });

  it("draws no hand-written example text, and the scan can find a planted one", () => {
    expect(handWritten(drawnText(show()))).toEqual([]);
    expect(handWritten(["A made-up meeting"])).toEqual(["A made-up meeting"]);
  });
});
