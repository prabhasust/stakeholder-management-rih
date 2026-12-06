// @vitest-environment jsdom
// F-050 T017 part A (FR-013, NFR-UX-04): a status is a colour, an icon and a word together; StatusChip stays as an alias.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { StatusChip } from "./StatusChip";
import { StatusPill } from "./StatusPill";

afterEach(cleanup);

const TONES = [["good", "Active", "good"], ["steady", "Open", "steady"], ["cooling", "Moved", "cooling"], ["risk", "At risk", "risk"], ["overdue", "Overdue", "overdue"]] as const;

describe("StatusPill", () => {
  it.each(TONES)("fr_013 the %s tone shows its icon and the word %s, with a tone class for the colour", (tone, word, icon) => {
    render(<StatusPill tone={tone} word={word} />);
    const pill = screen.getByTestId("status-pill");
    expect(pill.textContent).toContain(word);
    expect(pill.querySelector(`[data-icon='${icon}']`)).not.toBeNull();
    expect(pill.className).toContain(`status-pill-${tone}`);
  });

  it("nfr_ux_04 the icon is hidden from screen readers because the word carries the meaning", () => {
    render(<StatusPill tone="overdue" word="Overdue" />);
    expect(screen.getByTestId("status-pill").querySelector("[data-icon]")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("fr_013 StatusChip is still exported and is the same component", () => {
    expect(StatusChip).toBe(StatusPill);
  });
});
