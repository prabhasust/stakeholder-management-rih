// @vitest-environment jsdom
// T052 (F-010 FR-001, FR-003; FS-ROL-01, FS-ROL-04 place only): the page area holds the title first, then the empty
// role-filter place, then the content. Role filtering itself is F-015's (FS-ROL-01 to FS-ROL-04).
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PageArea } from "../../../../apps/web/src/features/shell/components/PageArea";

afterEach(cleanup);

describe("PageArea", () => {
  it("FS-ROL-01 FS-ROL-04 makes the title the first element in main, then the role filter place, then the content", () => {
    render(<PageArea title="Home"><p data-testid="content">Hello</p></PageArea>);
    const main = screen.getByRole("main");
    const children = Array.from(main.children);
    expect(children[0].tagName).toBe("H1");
    expect(children[0].textContent).toBe("Home");
    expect(children[1].getAttribute("data-testid")).toBe("role-filter-place");
    expect(children[1].getAttribute("aria-hidden")).toBe("true");
    expect(children[1].textContent).toBe("");
    expect(children[2].getAttribute("data-testid")).toBe("content");
  });

  it("is the target of the skip link", () => {
    render(<PageArea title="Home"><p /></PageArea>);
    expect(screen.getByRole("main").id).toBe("main-content");
    expect(screen.getByRole("main").getAttribute("tabindex")).toBe("-1");
  });

  it("has exactly one h1", () => {
    render(<PageArea title="Stakeholders"><p /></PageArea>);
    expect(document.querySelectorAll("h1")).toHaveLength(1);
  });
});
