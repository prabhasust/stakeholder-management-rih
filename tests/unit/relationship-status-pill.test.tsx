// @vitest-environment jsdom
// F-025 T049 (TS-30 part, TS-22 part; FR-017, FR-020, FR-024, NFR-UX-04): the pill and the list chip show a relationship
// status as an icon and a word together, so colour is never the only signal. "Owner-assessed:" leads the pill on a
// person or organisation page. Not assessed and Hidden are a plain chip in the neutral card colour, with the lock for
// Hidden. No colour literal is in the component.
import { cleanup, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { RelationshipStatusChip, RelationshipStatusPill } from "../../apps/web/src/features/relationships/RelationshipStatusPill";

afterEach(cleanup);

const STATUSES = [["strong", "Strong", "good"], ["steady", "Steady", "steady"], ["cooling", "Cooling", "cooling"], ["at-risk", "At risk", "risk"]] as const;

describe("TS-30 the relationship status pill", () => {
  it.each(STATUSES)("fr_020 %s shows the word %s with the %s icon and its status colour class", (status, word, icon) => {
    const { container } = render(<RelationshipStatusPill status={status} />);
    expect(screen.getByTestId("relationship-status-pill").textContent).toContain(word);
    expect(container.querySelector(`[data-icon="${icon}"]`)).not.toBeNull();
    expect(container.querySelector(`.status-pill-${icon}`)).not.toBeNull();
  });

  it("fr_017 the pill on a page reads 'Owner-assessed: <status>'", () => {
    render(<RelationshipStatusPill status="cooling" owner />);
    expect(screen.getByTestId("relationship-status-pill").textContent).toContain("Owner-assessed: Cooling");
  });

  it("fr_020 Not assessed is a plain chip in the neutral colour with its own icon, never a status colour", () => {
    const { container } = render(<RelationshipStatusPill status="not-assessed" />);
    expect(screen.getByTestId("relationship-status-pill").textContent).toContain("Not assessed");
    expect(container.querySelector('[class*="status-pill-"]')).toBeNull();
    expect(container.querySelector('[data-icon="question"]')).not.toBeNull();
  });

  it("fr_007 a masked status (null) shows Hidden with the lock, in the neutral colour", () => {
    const { container } = render(<RelationshipStatusPill status={null} />);
    expect(screen.getByTestId("relationship-status-pill").textContent).toContain("Hidden");
    expect(container.querySelector('[data-icon="lock"]')).not.toBeNull();
    expect(container.querySelector('[class*="status-pill-"]')).toBeNull();
  });

  it("fr_018 the list chip shows the same icon and word without the owner-assessed lead", () => {
    render(<RelationshipStatusChip status="at-risk" />);
    expect(screen.getByTestId("relationship-status-chip").textContent).toBe("At risk");
  });

  it("fr_024 the component holds no colour literal", () => {
    expect(readFileSync("apps/web/src/features/relationships/RelationshipStatusPill.tsx", "utf8")).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i);
  });
});
