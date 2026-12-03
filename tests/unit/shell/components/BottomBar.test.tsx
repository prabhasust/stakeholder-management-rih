// @vitest-environment jsdom
// T074 (F-010 FR-009, FR-023): at phone width a bottom bar holds Home and More. The places for Capture, Ask and Search
// are kept for later features but hold no control now.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BottomBar } from "../../../../apps/web/src/features/shell/components/BottomBar";

beforeEach(() => window.history.replaceState({}, "", "/stakeholders"));
afterEach(cleanup);

describe("BottomBar", () => {
  it("is a navigation named 'Quick' with exactly two controls: Home and More", () => {
    render(<BottomBar onOpenMore={() => {}} />);
    const bar = screen.getByTestId("bottom-bar");
    expect(bar.tagName).toBe("NAV");
    expect(bar.getAttribute("aria-label")).toBe("Quick");
    const controls = bar.querySelectorAll("a, button");
    expect([...controls].map((control) => control.textContent)).toEqual(["Home", "More"]);
  });

  it("has no Capture, Ask or Search control; their places exist, empty and hidden from screen readers", () => {
    render(<BottomBar onOpenMore={() => {}} />);
    for (const name of ["capture", "ask", "search"]) {
      const place = screen.getByTestId(`bottom-bar-place-${name}`);
      expect(place.textContent).toBe("");
      expect(place.getAttribute("aria-hidden")).toBe("true");
    }
    expect(screen.queryByRole("button", { name: /capture|ask|search/i })).toBeNull();
  });

  it("Home moves to / without a page load", () => {
    render(<BottomBar onOpenMore={() => {}} />);
    fireEvent.click(screen.getByTestId("bottom-bar-home"));
    expect(window.location.pathname).toBe("/");
  });

  it("More asks for the menu panel", () => {
    const onOpenMore = vi.fn();
    render(<BottomBar onOpenMore={onOpenMore} />);
    fireEvent.click(screen.getByTestId("bottom-bar-more"));
    expect(onOpenMore).toHaveBeenCalledTimes(1);
  });
});
