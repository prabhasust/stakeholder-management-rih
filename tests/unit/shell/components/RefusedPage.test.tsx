// @vitest-environment jsdom
// T044 (F-010 FR-007, FR-030, threat T-02, T-12): the refused page shows the role text and a way home, and nothing else.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { RefusedPage } from "../../../../apps/web/src/features/shell/components/pages/RefusedPage";
import { refusedMessage } from "../../../../apps/web/src/shared/shell/refused-message";

afterEach(() => {
  cleanup();
  window.history.replaceState({}, "", "/");
});

describe("RefusedPage", () => {
  it("shows exactly the refused message for one needed role, and a Go to Home link", () => {
    render(<RefusedPage rolesNeeded={["hub_administrator"]} />);
    expect(screen.getByTestId("page-message").textContent).toBe(refusedMessage(["hub_administrator"]));
    expect(screen.getByRole("link", { name: "Go to Home" }).getAttribute("href")).toBe("/");
  });

  it("names every needed role when there are several", () => {
    render(<RefusedPage rolesNeeded={["relationship_owner", "se_lead", "approver"]} />);
    expect(screen.getByTestId("page-message").textContent).toBe(
      "You can't open this page with your current access. It needs one of these roles: SRIH Relationship Owner, SRIH S&E Lead or SRIH Approver. Ask your hub administrator.",
    );
  });

  it("holds nothing but the message and the link", () => {
    const { container } = render(<RefusedPage rolesNeeded={["hub_administrator"]} />);
    expect(container.querySelectorAll("p")).toHaveLength(1);
    expect(container.querySelectorAll("a, button")).toHaveLength(1);
  });

  it("moves to Home without a page load when the link is chosen", () => {
    window.history.replaceState({}, "", "/admin");
    render(<RefusedPage rolesNeeded={["hub_administrator"]} />);
    fireEvent.click(screen.getByRole("link", { name: "Go to Home" }));
    expect(window.location.pathname).toBe("/");
  });
});
