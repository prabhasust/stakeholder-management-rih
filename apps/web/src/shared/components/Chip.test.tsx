// @vitest-environment jsdom
// F-050 T017 part A (FR-013, FR-059; D2): the chips. A role chip says "<Role name> · <count>" and shows the last date on
// focus. It never says "the person's role": the role is held on the link to an interaction (decision D2).
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Chip } from "./Chip";

afterEach(cleanup);

describe("Chip", () => {
  it("fr_059 a role chip reads '<Role name> · <count>'", () => {
    render(<Chip kind="role" roleName="Decision maker" count={3} lastDate="2026-11-27" />);
    expect(screen.getByTestId("chip").textContent).toContain("Decision maker · 3");
  });

  it("fr_059 the last date is on focus, in the form 27 Nov 2026, and the chip can be focused", () => {
    render(<Chip kind="role" roleName="Decision maker" count={3} lastDate="2026-11-27" />);
    const chip = screen.getByTestId("chip");
    expect(chip.getAttribute("tabindex")).toBe("0");
    const detail = document.getElementById(chip.getAttribute("aria-describedby") ?? "none");
    expect(detail?.textContent).toBe("Last seen 27 Nov 2026");
  });

  it("d2 a role chip never says the role belongs to the person", () => {
    render(<Chip kind="role" roleName="Owner" count={1} lastDate="2026-11-27" />);
    expect(document.body.textContent).not.toMatch(/person's role|their role|his role|her role/i);
  });

  it("fr_013 a topic chip is its text, as text", () => {
    render(<Chip kind="topic" label="Grid <i>connections</i>" />);
    expect(screen.getByTestId("chip").textContent).toBe("Grid <i>connections</i>");
    expect(document.querySelector("i")).toBeNull();
  });
});
