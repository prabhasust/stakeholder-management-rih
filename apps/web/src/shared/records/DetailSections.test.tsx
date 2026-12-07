// @vitest-environment jsdom
// F-050 T022 (FR-058; UI-26; TS-08): the grouped section. A heading button with an icon and the title, aria-expanded, Enter and
// Space toggle, label and value pairs as a two-column <dl>, and a trend chart beside it only when a series exists.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { styleGuideSample } from "../../../../../tests/support/style-guide-sample";
import { DetailSections, type DetailSection } from "./DetailSections";
import type { RecordView } from "./records-client";

afterEach(cleanup);

const person = styleGuideSample.people[1];
const record = {
  id: person.id, table: "person", displayName: person.name, sensitivity: "general", maskedFields: [], allowedActions: ["view"],
  fields: { positionTitle: person.positionTitle, status: person.status }, version: "1",
} as unknown as RecordView;

const about: DetailSection = {
  title: "About",
  fields: [{ field: "positionTitle", label: "Position title" }, { field: "status", label: "Status" }],
};

describe("DetailSections as grouped sections", () => {
  it("fr_058 has a heading button with an icon and the title, expanded at first", () => {
    render(<DetailSections record={record} sections={[about]} narrow={false} />);
    const toggle = screen.getByRole("button", { name: /About/ });
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(toggle.querySelector("[data-icon]")).not.toBeNull();
  });

  it("fr_058 Enter and Space toggle the section, and aria-expanded says which", () => {
    render(<DetailSections record={record} sections={[about]} narrow={false} />);
    const toggle = screen.getByRole("button", { name: /About/ });
    // A native button turns Enter and Space into a click; the browser does it, so the test sends the click each key makes.
    fireEvent.keyDown(toggle, { key: "Enter" });
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.keyDown(toggle, { key: " " });
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
  });

  it("fr_058 says the new state in a polite live region", () => {
    render(<DetailSections record={record} sections={[about]} narrow={false} />);
    fireEvent.click(screen.getByRole("button", { name: /About/ }));
    expect(screen.getByRole("status").textContent).toBe("About collapsed");
  });

  it("fr_058 shows label and value pairs as a two-column <dl>", () => {
    const { container } = render(<DetailSections record={record} sections={[about]} narrow={false} />);
    const list = container.querySelector("dl")!;
    expect(list.querySelectorAll("dt")).toHaveLength(2);
    expect(list.querySelectorAll("dd")).toHaveLength(2);
    expect(list.className).toContain("detail-fields");
    expect(list.className).not.toContain("is-narrow");
  });

  it("fr_058 shows a trend chart beside the section only when it has a series", () => {
    const series = styleGuideSample.series[0];
    const { rerender } = render(<DetailSections record={record} sections={[{ ...about, series: { label: series.label, points: series.points } }]} narrow={false} />);
    expect(screen.getByRole("img", { name: series.label })).toBeTruthy();
    rerender(<DetailSections record={record} sections={[about]} narrow={false} />);
    expect(screen.queryByRole("img")).toBeNull();
  });
});
