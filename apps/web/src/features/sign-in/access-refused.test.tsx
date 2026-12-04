// @vitest-environment jsdom
// T035, TS-F009-MSG-01 (FR-008, NFR-UX-09; CR-F009-01): what a person sees when the backend refuses. 401 and 403 keep
// F-004's plain-English messages. A backend 503 `identity_unavailable` (the hub cannot confirm the person's access) says
// so in the product owner's words, at sign-in and in the shell, and shows no hub content.
// The axe check of each state is in tests/e2e/f009-messages.spec.ts (it needs a browser).
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { HubUnavailable } from "../shell/components/HubUnavailable";
import { SignInMessage } from "./components/SignInMessage";
import { messageFor } from "./sign-in-messages";

const CANNOT_CONFIRM = "We can't confirm your access right now. Try again in a few minutes.";
const HUB_UNAVAILABLE = "The hub is not available right now. Nothing you saved has been lost. Try again in a few minutes.";

afterEach(cleanup);

describe("TS-F009-MSG-01 the refusal messages", () => {
  it("FR-008 401 and 403 keep F-004's messages", () => {
    expect(messageFor("not_signed_in")).toBe("We could not confirm your sign-in. Please sign in again.");
    expect(messageFor("not_allowed")).toBe("Your account does not have access to the hub. Ask your administrator if you need access.");
  });

  it("FR-008 a backend 503 identity_unavailable at sign-in says the hub cannot confirm the access", () => {
    expect(messageFor("identity_unavailable")).toBe(CANNOT_CONFIRM);
    render(<SignInMessage situation="identity_unavailable" />);
    expect(screen.getByText(CANNOT_CONFIRM)).toBeTruthy();
  });

  it("FR-008 the sign-in service being down keeps its own message", () => {
    expect(messageFor("down")).toBe("The sign-in service is not available right now. Please try again later.");
  });

  it("FR-008 a 503 identity_unavailable after sign-in replaces the shell with the same words and no hub content", () => {
    render(<HubUnavailable webMode="simulated" backendMode={undefined} accessUnconfirmed onTryAgain={() => {}} />);
    expect(screen.getByTestId("page-message").textContent).toBe(CANNOT_CONFIRM);
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
    for (const testId of ["hub-content", "shell-navigation", "user-menu-button"]) expect(screen.queryByTestId(testId)).toBeNull();
  });

  it("F-010 FR-012 a backend that gives no answer keeps the hub-unavailable words", () => {
    render(<HubUnavailable webMode="simulated" backendMode={undefined} onTryAgain={() => {}} />);
    expect(screen.getByTestId("page-message").textContent).toBe(HUB_UNAVAILABLE);
  });
});
