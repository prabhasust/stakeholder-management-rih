// @vitest-environment jsdom
// F-051 T006 (TS-06; FR-049, FR-050, FR-051): the themed card, page header and section title. Colours are CSS, so they
// are asserted in the browser tests; here we check what a person and a screen reader get.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Card } from "./Card";
import { Page } from "./Page";import { SectionTitle } from "./SectionTitle";

afterEach(cleanup);

describe("Card", () => {
  it("with a title shows a plain heading that names the card, with no badge, and the link on its right", () => {
    render(<Card title="Due soon" aside={<a href="/all">View all</a>}>Body</Card>);
    const card = screen.getByRole("region", { name: "Due soon" });
    expect(card.querySelector(".icon-tile")).toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "Due soon" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "View all" })).toBeTruthy();
  });

  it.each([
    ["interaction", "Interaction", "interactions"],
    ["commitment", "Commitment", "commitments"],
    ["issue", "Issue", "issues"],
    ["risk", "Risk", "risks"],
  ] as const)("of kind %s shows its icon tile and the word %s, so colour is not the signal", (kind, word, icon) => {
    const { container } = render(<Card kind={kind}>Body</Card>);
    const label = container.querySelector(".kind-label")!;
    expect(label.textContent).toBe(word);
    expect(label.querySelector(`.icon-tile [data-icon='${icon}']`)).not.toBeNull();
  });

  it("with no title shows no heading", () => {
    render(<Card>Body</Card>);
    expect(screen.queryByRole("heading")).toBeNull();
  });
});

describe("SectionTitle", () => {
  it("is a plain level 2 heading", () => {
    render(<SectionTitle title="People" />);
    expect(screen.getByRole("heading", { level: 2, name: "People" }).textContent).toBe("People");
  });
});

describe("Page", () => {
  it("shows the one-line subtitle, the actions and the filters before the content", () => {
    const { container } = render(<Page description="3 people" actions={<button type="button">New person</button>} filters={<span>Show</span>}>Content</Page>);
    expect(container.querySelector(".theme-page")!.textContent).toBe("3 peopleNew personShowContent");
  });

  it("draws no empty subtitle or action row", () => {
    const { container } = render(<Page>Content</Page>);
    expect(container.querySelector(".page-description, .page-actions")).toBeNull();
  });
});
