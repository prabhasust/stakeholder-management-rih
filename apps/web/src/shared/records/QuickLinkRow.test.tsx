// @vitest-environment jsdom
// F-050 T022 (FR-055; UI-23; TS-08): the quick-link row. A link shows only when the feature that owns it has registered its
// page; with none merged there are no links and no disabled links.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { registerFeaturePage } from "../shell/feature-pages";
import { QUICK_LINKS, QuickLinkRow } from "./QuickLinkRow";

const removers: Array<() => void> = [];
afterEach(() => {
  cleanup();
  while (removers.length > 0) removers.pop()!();
});

function register(itemKey: string) {
  removers.push(registerFeaturePage(itemKey, { ownsSubPaths: true, render: () => ({ title: itemKey, content: null }) }));
}

describe("QuickLinkRow", () => {
  it("fr_055 shows 0 links and 0 disabled links when F-021, F-024, F-030 and F-035 are not merged", () => {
    const { container } = render(<QuickLinkRow recordId="SG-PER-002" />);
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(container.querySelectorAll("[disabled], [aria-disabled='true']")).toHaveLength(0);
  });

  it("fr_055 shows only the link of the one feature that has registered its page, opening its view for this record", () => {
    const documents = QUICK_LINKS.find((link) => link.label === "Documents")!;
    register(documents.itemKey);
    render(<QuickLinkRow recordId="SG-PER-002" />);
    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual(["Documents"]);
    expect(links[0].getAttribute("href")).toContain("SG-PER-002");
  });

  it("fr_055 shows all 4 when all four features have registered", () => {
    for (const link of QUICK_LINKS) register(link.itemKey);
    render(<QuickLinkRow recordId="SG-PER-002" />);
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(["Next steps", "Brief me", "Feed", "Documents"]);
  });

  it("fr_055 leaves out a link the role does not allow", () => {
    for (const link of QUICK_LINKS) register(link.itemKey);
    render(<QuickLinkRow recordId="SG-PER-002" isAllowed={(itemKey) => itemKey !== "briefings"} />);
    expect(screen.queryByRole("link", { name: "Brief me" })).toBeNull();
    expect(screen.getAllByRole("link")).toHaveLength(3);
  });
});
