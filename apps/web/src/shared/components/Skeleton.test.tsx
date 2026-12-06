// @vitest-environment jsdom
// F-050 T017 part A (FR-013, FR-014, NFR-UX-10): a skeleton has the shape of what it stands for, is marked busy, says
// "Loading…" politely and reserves the content's height so nothing jumps when the data arrives. No shimmer.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LoadingState } from "./LoadingState";
import { Skeleton } from "./Skeleton";

afterEach(cleanup);

describe("Skeleton", () => {
  it("fr_014 is a busy status that says Loading… politely", () => {
    render(<Skeleton shape="list" rows={3} />);
    const status = screen.getByRole("status");
    expect(status.getAttribute("aria-busy")).toBe("true");
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(status.textContent).toContain("Loading…");
  });

  it.each([["list", 4], ["card", 1], ["header", 1]] as const)("fr_013 the %s shape draws its own blocks", (shape, rows) => {
    const { container } = render(<Skeleton shape={shape} rows={rows} />);
    expect(container.querySelectorAll("[data-skeleton-block]").length).toBeGreaterThanOrEqual(rows);
    expect(screen.getByRole("status").getAttribute("data-shape")).toBe(shape);
  });

  it("nfr_ux_10 reserves the content's height by rows, so the page does not jump", () => {
    render(<Skeleton shape="list" rows={5} />);
    expect(screen.getByRole("status").style.getPropertyValue("--size-skeleton-rows")).toBe("5");
  });

  it("fr_013 has no shimmer: no animation is named in its markup", () => {
    const { container } = render(<Skeleton shape="list" rows={2} />);
    expect(container.innerHTML).not.toMatch(/shimmer|animation/i);
  });

  it("fr_014 the old LoadingState name is kept and shows the same skeleton", () => {
    render(<LoadingState />);
    expect(screen.getByRole("status").getAttribute("aria-busy")).toBe("true");
    expect(screen.getByRole("status").textContent).toContain("Loading…");
  });
});
