// @vitest-environment jsdom
// F-051 T006 (TS-06; FR-049, FR-050, FR-051): the themed card, page header and section title. Colours are CSS, so they
// are asserted in the browser tests; here we check what a person and a screen reader get.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Card } from "./Card";
import { Page } from "./Page";
import { SectionTitle } from "./SectionTitle";

afterEach(cleanup);

describe("Card", () => {
  it("with a title shows a decorative icon badge, then the title as a heading that names the card", () => {
    render(<Card title="Due soon" icon="commitments">Body</Card>);
    const card = screen.getByRole("region", { name: "Due soon" });
    const badge = card.querySelector(".icon-badge")!;
    expect(badge.getAttribute("aria-hidden")).toBe("true");
    expect(badge.querySelector("[data-icon='commitments'] svg")).not.toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "Due soon" })).toBeTruthy();
  });

  it.each([
    ["interaction", "Interaction", "interactions"],
    ["commitment", "Commitment", "commitments"],
    ["issue", "Issue", "issues"],
    ["risk", "Risk", "risks"],
  ] as const)("of kind %s shows the strip class, the word %s and its icon, so colour is not the only signal", (kind, word, icon) => {
    const { container } = render(<Card kind={kind}>Body</Card>);
    const card = container.firstElementChild!;
    expect(card.classList.contains(`kind-${kind}`)).toBe(true);
    expect(card.querySelector(".kind-label")!.textContent).toBe(word);
    expect(card.querySelector(`[data-icon='${icon}']`)).not.toBeNull();
  });

  it("with no title shows no badge and no heading", () => {
    const { container } = render(<Card>Body</Card>);
    expect(container.querySelector(".icon-badge")).toBeNull();
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("cannot be given a title without an icon (checked by the type check)", () => {
    // @ts-expect-error a titled card needs its icon
    const wrong = <Card title="No icon">Body</Card>;
    expect(wrong).toBeTruthy();
  });
});

describe("SectionTitle", () => {
  it("is a level 2 heading with a decorative badge", () => {
    render(<SectionTitle icon="people" title="People" />);
    expect(screen.getByRole("heading", { level: 2, name: "People" }).querySelector(".icon-badge [data-icon='people']")).not.toBeNull();
  });
});

describe("Page", () => {
  it("shows the one-line description and the actions above the content", () => {
    const { container } = render(<Page description="3 people" actions={<button type="button">New person</button>}>Content</Page>);
    const header = container.querySelector(".page-header")!;
    expect(header.textContent).toBe("3 peopleNew person");
    expect(container.querySelector(".theme-page")!.textContent).toBe("3 peopleNew personContent");
  });

  it("draws no header when it has nothing to put there", () => {
    const { container } = render(<Page>Content</Page>);
    expect(container.querySelector(".page-header")).toBeNull();
  });
});
