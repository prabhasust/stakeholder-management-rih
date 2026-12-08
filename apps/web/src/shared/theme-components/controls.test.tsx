// @vitest-environment jsdom
// F-051 T006 (Amendment A; design-system.md 8): the list controls every screen composes.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FilterChips } from "./FilterChips";
import { FilterSelect } from "./FilterSelect";
import { GhostButton } from "./GhostButton";
import { IconButton } from "./IconButton";
import { SearchField } from "./SearchField";

afterEach(cleanup);

describe("SearchField", () => {
  it("is a labelled search box with a decorative magnifier, and reports what is typed", () => {
    const onChange = vi.fn();
    const { container } = render(<SearchField label="Search stakeholders" value="" onChange={onChange} />);
    fireEvent.change(screen.getByRole("searchbox", { name: "Search stakeholders" }), { target: { value: "Ali" } });
    expect(onChange).toHaveBeenCalledWith("Ali");
    expect(container.querySelector("[data-icon='search']")!.getAttribute("aria-hidden")).toBe("true");
  });
});

describe("FilterSelect", () => {
  const options = [{ value: "active", label: "Active" }];

  it("offers Any first, and reports a choice or its removal", () => {
    const onChange = vi.fn();
    const { rerender } = render(<FilterSelect label="Filter by status" value={undefined} options={options} onChange={onChange} />);
    const box = screen.getByRole("combobox", { name: "Filter by status" });
    expect(Array.from(box.querySelectorAll("option"), (option) => option.textContent)).toEqual(["Any", "Active"]);
    fireEvent.change(box, { target: { value: "active" } });
    expect(onChange).toHaveBeenLastCalledWith("active");
    rerender(<FilterSelect label="Filter by status" value="active" options={options} onChange={onChange} />);
    fireEvent.change(box, { target: { value: "" } });
    expect(onChange).toHaveBeenLastCalledWith(undefined);
  });
});

describe("FilterChips", () => {
  it("shows each active filter as a button that removes it, and Clear filters", () => {
    const onRemove = vi.fn();
    const onClear = vi.fn();
    render(<FilterChips chips={[{ key: "status", label: "status Active" }]} onRemove={onRemove} onClear={onClear} />);
    fireEvent.click(screen.getByRole("button", { name: "Remove filter: status Active" }));
    expect(onRemove).toHaveBeenCalledWith("status");
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(onClear).toHaveBeenCalledOnce();
  });

  it("shows nothing when no filter is set", () => {
    const { container } = render(<FilterChips chips={[]} onRemove={vi.fn()} onClear={vi.fn()} />);
    expect(container.firstChild).toBeNull();
  });
});

describe("GhostButton and IconButton", () => {
  it("a ghost button runs its action", () => {
    const run = vi.fn();
    render(<GhostButton label="Clear" onClick={run} />);
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(run).toHaveBeenCalledOnce();
  });

  it("an icon button has an accessible name and a decorative icon", () => {
    render(<IconButton label="Open menu" icon="menu" onClick={vi.fn()} />);
    const button = screen.getByRole("button", { name: "Open menu" });
    expect(button.textContent).toBe("");
    expect(button.querySelector("[data-icon='menu']")!.getAttribute("aria-hidden")).toBe("true");
  });
});
