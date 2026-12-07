// @vitest-environment jsdom
// F-051 T006 (FR-034; design-system.md 3): the hub's own outline icons, drawn from inline paths with no package.
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { NAVIGATION_CATALOGUE } from "../../../../../packages/navigation-catalogue";
import { NAVIGATION_ICONS } from "../../features/shell/components/navigation-icons";
import { Icon } from "./Icon";
import { ICON_PATHS } from "./icon-paths";

afterEach(cleanup);

const THEME_ICONS = [
  "home", "inbox", "commitments", "people", "organisations", "map", "interactions", "issues", "positions", "risks",
  "accountability", "dashboards", "briefings", "data-quality", "admin", "search", "menu", "chart", "refresh", "question",
  "grid", "list",
] as const;

describe("Icon", () => {
  it.each(THEME_ICONS)("draws %s as a hidden SVG with no text", (name) => {
    const { container } = render(<Icon name={name} />);
    const icon = container.querySelector(`[data-icon='${name}']`)!;
    expect(icon.getAttribute("aria-hidden")).toBe("true");
    expect(icon.querySelector("svg path")!.getAttribute("d")).toBe(ICON_PATHS[name]);
    expect(icon.textContent).toBe("");
  });

  it("gives every navigation item its own icon", () => {
    const icons = NAVIGATION_CATALOGUE.map((item) => NAVIGATION_ICONS[item.itemKey]);
    expect(icons.every((name) => ICON_PATHS[name] !== undefined)).toBe(true);
    expect(new Set(icons).size).toBe(NAVIGATION_CATALOGUE.length);
  });
});
