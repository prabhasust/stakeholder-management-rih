// @vitest-environment jsdom
// F-050 T022 (FR-054; UI-22; TS-08): topic chips and role chips under the name, and the "Add" chip control that appears only
// where a merged feature provides the door and the record allows edit.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { styleGuideSample } from "../../../../../tests/support/style-guide-sample";
import { ChipsRow } from "./ChipsRow";

afterEach(cleanup);

const topics = styleGuideSample.chips.filter((chip) => chip.kind === "topic").map((chip) => chip.name);
const role = styleGuideSample.chips.find((chip) => chip.kind === "role")!;
const roles = [{ name: role.name, count: role.count!, lastDate: role.lastDate! }];

describe("ChipsRow", () => {
  it("fr_054 shows each topic chip and each role chip as '<Role> · <count>'", () => {
    render(<ChipsRow topics={topics} roles={roles} allowedActions={["view"]} />);
    for (const topic of topics) expect(screen.getByText(topic)).toBeTruthy();
    expect(screen.getByText(`${role.name} · ${role.count}`, { exact: false })).toBeTruthy();
  });

  it("fr_054 has no Add chip control when allowedActions has no edit, even with a door", () => {
    render(<ChipsRow topics={topics} roles={roles} allowedActions={["view"]} addDoor={{ run: vi.fn() }} />);
    expect(screen.queryByRole("button", { name: "Add" })).toBeNull();
  });

  it("fr_054 has no Add chip control when edit is allowed but no merged door exists", () => {
    render(<ChipsRow topics={topics} roles={roles} allowedActions={["view", "edit"]} />);
    expect(screen.queryByRole("button", { name: "Add" })).toBeNull();
  });

  it("fr_054 shows the Add chip control when edit is allowed and a door is supplied, and runs it", () => {
    const run = vi.fn();
    render(<ChipsRow topics={topics} roles={roles} allowedActions={["view", "edit"]} addDoor={{ run }} />);
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(run).toHaveBeenCalledOnce();
  });

  it("d2 never says a role is the person's own", () => {
    render(<ChipsRow topics={topics} roles={roles} allowedActions={["view"]} />);
    expect(document.body.textContent).not.toMatch(/person's role|their role/i);
  });
});
