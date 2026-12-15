// @vitest-environment jsdom
// F-051 T006 (FR-046; DEC-F051): the product mark is drawn from tokens, so no organisation's logo file appears.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ProductMark } from "./ProductMark";

afterEach(cleanup);

describe("ProductMark", () => {
  it("keeps the logo's test id and accessible name, and shows the app name's first letter with no image", () => {
    const { container } = render(<ProductMark appName="Stakeholder hub" altText="Placeholder logo" />);
    const mark = screen.getByRole("img", { name: "Placeholder logo" });
    expect(mark.getAttribute("data-testid")).toBe("shell-logo");
    expect(mark.textContent).toBe("S");
    expect(container.querySelector("img")).toBeNull();
  });

  it("follows a second brand's app name", () => {
    render(<ProductMark appName="Another hub" altText="Second logo" />);
    expect(screen.getByRole("img", { name: "Second logo" }).textContent).toBe("A");
  });
});
