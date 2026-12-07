// @vitest-environment jsdom
// F-050 T017 part A (FR-013, NFR-UX-10; FE-35): the empty and the error states. An empty state is one sentence and one
// action; an error says what happened and what to do next, as an alert, with no code or number.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EmptyState } from "../shell/EmptyState";
import { ErrorState } from "./ErrorState";

afterEach(cleanup);

describe("EmptyState", () => {
  it("fr_013 is one sentence and one action", () => {
    render(<EmptyState text="Ask a question to get started." action={<button type="button">Ask</button>} />);
    expect(document.querySelectorAll("p")).toHaveLength(1);
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("fr_013 shows markup in its sentence as characters", () => {
    render(<EmptyState text="Nothing in <b>Open</b>." action={<a href="/">Go</a>} />);
    expect(document.querySelector("b")).toBeNull();
  });
});

describe("ErrorState", () => {
  it("nfr_ux_10 is an alert that says what happened, with a Try again action that runs the request again", () => {
    const again = vi.fn();
    render(<ErrorState message="We could not load the list. Try again in a moment." onTryAgain={again} />);
    expect(screen.getByRole("alert").textContent).toContain("We could not load the list. Try again in a moment.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(again).toHaveBeenCalledOnce();
  });

  it("nfr_ux_10 without a retry there is no action, and no status number or code is shown", () => {
    render(<ErrorState message="You do not have access to this page." />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("alert").textContent).not.toMatch(/\b\d{3}\b|urn:srih/);
  });
});
