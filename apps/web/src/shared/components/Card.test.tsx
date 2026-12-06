// @vitest-environment jsdom
// F-050 T017 part A (FR-013, SC-005): the card is a title, one sentence, a metadata row and an Open link; its colours
// come from component tokens, so a second brand reaches it.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Card } from "./Card";

afterEach(cleanup);

describe("Card", () => {
  it("fr_013 shows the title, one sentence, the metadata row and an Open link that names the record", () => {
    render(<Card title="Policy Officer" sentence="Works on the planning review." metadata={["Person", "Updated 27 Nov 2026"]} openPath="/register/people/1" />);
    expect(screen.getByRole("heading", { name: "Policy Officer" })).toBeTruthy();
    expect(screen.getByText("Works on the planning review.")).toBeTruthy();
    expect(screen.getByText("Person · Updated 27 Nov 2026")).toBeTruthy();
    const open = screen.getByRole("link", { name: "Open Policy Officer" });
    expect(open.getAttribute("href")).toBe("/register/people/1");
  });

  it("sc_005 takes its look from a class that reads component tokens, and carries no colour of its own", () => {
    render(<Card title="A" sentence="B" metadata={[]} openPath="/a" />);
    const card = screen.getByRole("article");
    expect(card.className).toContain("card");
    expect(card.getAttribute("style")).toBeNull();
  });

  it("fr_013 shows markup in the title as characters", () => {
    render(<Card title="<i>Bold</i> move" sentence="s" metadata={[]} openPath="/a" />);
    expect(document.querySelector("i")).toBeNull();
  });
});
