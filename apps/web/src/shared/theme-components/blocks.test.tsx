// @vitest-environment jsdom
// F-051 T006 and Amendment B (FR-065; design-system.md 8): the blocks theme version 2 adds. We check what a person and
// a screen reader get; the colours are checked in the browser.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Breadcrumb } from "./Breadcrumb";
import { FilterPills } from "./FilterPills";
import { KpiStrip } from "./KpiStrip";
import { ListRow } from "./ListRow";
import { StatusBar } from "./StatusBar";

afterEach(cleanup);

describe("FilterPills", () => {
  const options = [{ value: "", label: "All" }, { value: "person", label: "People" }];

  it("is a named group whose chosen pill is pressed, and reports a new choice", () => {
    const onChange = vi.fn();
    render(<FilterPills label="Show" value="" options={options} onChange={onChange} />);
    expect(screen.getByRole("group", { name: "Show" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "All" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "People" }));
    expect(onChange).toHaveBeenCalledWith("person");
  });
});

describe("KpiStrip", () => {
  it("shows each figure with its label, at most four", () => {
    render(<KpiStrip figures={["A", "B", "C", "D", "E"].map((label, number) => ({ label, number }))} />);
    expect(screen.getByTestId("kpi-strip").textContent).toBe("A0B1C2D3");
  });

  it("shows nothing at all when it has no figure: a missing figure is never a zero", () => {
    const { container } = render(<KpiStrip figures={[]} />);
    expect(container.textContent).toBe("");
  });
});

describe("ListRow, StatusBar and Breadcrumb", () => {
  it("starts a row with a decorative icon tile, then its title and second line", () => {
    const { container } = render(<ListRow icon="people" title="Alice Puri" secondary="Director" />);
    expect(container.querySelector(".icon-tile")!.getAttribute("aria-hidden")).toBe("true");
    expect(container.textContent).toBe("Alice PuriDirector");
  });

  it("says a status bar's label and count in words, with the bar hidden from screen readers", () => {
    const { container } = render(<StatusBar label="Government" count={3} total={4} />);
    expect(screen.getByTestId("status-row").textContent).toBe("Government3");
    expect(container.querySelector(".status-track")!.getAttribute("aria-hidden")).toBe("true");
  });

  it("says where you are", () => {
    render(<Breadcrumb current="Stakeholders" />);
    expect(screen.getByTestId("header-breadcrumb").textContent).toBe("Workspace / Stakeholders");
  });
});
