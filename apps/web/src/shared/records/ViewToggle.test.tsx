// @vitest-environment jsdom
// F-051 T006 (TS-04; FR-052): the view toggle as two joined icon buttons. Its names, test ids and words are F-013's.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ViewToggle } from "./ViewToggle";

afterEach(cleanup);

describe("ViewToggle", () => {
  it("shows an icon in each button and keeps the names Table and Cards in the View group", () => {
    render(<ViewToggle view="table" onChange={vi.fn()} />);
    const group = screen.getByRole("group", { name: "View" });
    expect(group.getAttribute("data-testid")).toBe("view-toggle");
    expect(screen.getByRole("button", { name: "Table" }).querySelector("[data-icon='list']")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Cards" }).querySelector("[data-icon='grid']")).not.toBeNull();
  });

  it("states the chosen view by aria-pressed and in words a screen reader still reads", () => {
    const onChange = vi.fn();
    render(<ViewToggle view="cards" onChange={onChange} />);
    expect(screen.getByRole("button", { name: "Cards" }).getAttribute("aria-pressed")).toBe("true");
    const words = screen.getByTestId("view-words");
    expect(words.textContent).toBe("Showing as cards");
    expect(words.className).toBe("visually-hidden");
    fireEvent.click(screen.getByRole("button", { name: "Table" }));
    expect(onChange).toHaveBeenCalledWith("table");
  });
});
