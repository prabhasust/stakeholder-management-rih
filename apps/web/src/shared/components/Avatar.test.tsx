// @vitest-environment jsdom
// F-050 T017 part A (FR-011, FR-048; TS-08, TS-13): the initials avatar. No picture is ever shown (BRU-02 reading of FR-011:
// the hub holds no photo of a person); the initials come from the name by one rule, the answer key's four name cases.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Avatar } from "./Avatar";
import { initialsOf } from "./initials";

afterEach(cleanup);

describe("initialsOf (the answer key's name cases)", () => {
  it.each([
    ["Marisol", "M"], // one word gives one letter
    ["Teodora Ash-Venn", "TA"], // a hyphenated part counts as one word
    ["Dara O'Linden", "DO"], // an apostrophe stays inside its word
    ["Anne-Marie Smith-Jones", "AS"], // first letter of the first and the last word
  ])("fr_011 %s gives %s", (name, initials) => {
    expect(initialsOf(name)).toBe(initials);
  });

  it("fr_011 uses the first and last words of a longer name, upper case, and gives nothing for an empty name", () => {
    expect(initialsOf("  anne   marie   smith  ")).toBe("AS");
    expect(initialsOf("")).toBe("");
  });
});

describe("Avatar", () => {
  it("fr_011 beside a visible name it is hidden from screen readers", () => {
    render(<Avatar name="Teodora Ash-Venn" besideName />);
    const avatar = screen.getByTestId("avatar");
    expect(avatar.textContent).toBe("TA");
    expect(avatar.getAttribute("aria-hidden")).toBe("true");
    expect(avatar.getAttribute("role")).toBeNull();
  });

  it("fr_011 alone it is an image role named with the full name", () => {
    render(<Avatar name="Teodora Ash-Venn" />);
    const avatar = screen.getByRole("img", { name: "Teodora Ash-Venn" });
    expect(avatar.textContent).toBe("TA");
    expect(avatar.getAttribute("aria-hidden")).toBeNull();
  });

  it("fr_011 renders no picture and ignores a src, even when one is given", () => {
    const { container } = render(<Avatar name="Dara O'Linden" {...({ src: "https://example.invalid/photo.png" } as object)} />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.innerHTML).not.toContain("photo.png");
  });

  it("fr_011 a name too long for a card is shortened, with the full name on focus and for a screen reader", () => {
    const longName = "Bartholomew Featherstonehaugh-Cholmondeley the Third of Somewhere Very Far Away";
    render(<Avatar name={longName} />);
    const avatar = screen.getByRole("img", { name: longName });
    expect(avatar.getAttribute("tabindex")).toBe("0");
    expect(avatar.getAttribute("title")).toBe(longName);
  });

  it("fr_048 takes its colours from the component tokens, never from a colour of its own", () => {
    render(<Avatar name="Marisol" />);
    expect(screen.getByRole("img").className).toContain("avatar");
    expect(screen.getByRole("img").getAttribute("style")).toBeNull();
  });
});
