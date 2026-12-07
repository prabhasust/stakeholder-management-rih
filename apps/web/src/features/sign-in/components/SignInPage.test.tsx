// @vitest-environment jsdom
// F-051 T010 (TS-07; FR-037, FR-026): sign-in is one centred card holding the product mark, the name, one sentence and
// the existing button. Every message shows inside the card with its existing words. The sign-in flow is unchanged.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Situation } from "../../../shared/situation";
import { messageFor } from "../sign-in-messages";
import { SignInPage } from "./SignInPage";

afterEach(cleanup);

const PURPOSE = "One trusted place to manage your stakeholder relationships.";
const BUTTON = "Sign in with your organisation account";
const SITUATIONS: Situation[] = [
  "cancelled", "not_signed_in", "not_allowed", "guest_account", "down", "identity_unavailable", "throttled", "bad_data",
  "duplicate", "slow_notice", "time_limit", "session_timeout",
];

const card = () => screen.getByTestId("sign-in-card");

describe("the sign-in card", () => {
  it("holds the mark, the name, one sentence and the sign-in button, with no sidebar or header", () => {
    const onSignIn = vi.fn();
    render(<SignInPage onSignIn={onSignIn} busy={false} appName="Other hub" logoAltText="Other mark" />);
    expect(within(card()).getByRole("img", { name: "Other mark" }).textContent).toBe("O");
    expect(within(card()).getByRole("heading", { level: 1 }).textContent).toBe("Stakeholder Relationship Intelligence Hub");
    expect(within(card()).getByText(PURPOSE)).toBeTruthy();
    fireEvent.click(within(card()).getByRole("button", { name: BUTTON }));
    expect(onSignIn).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.queryByRole("banner")).toBeNull();
  });

  it("uses the letter S when no app name is loaded", () => {
    render(<SignInPage onSignIn={() => {}} busy={false} />);
    expect(card().querySelector(".product-mark")?.textContent).toBe("S");
  });

  it.each(SITUATIONS)("shows the %s message inside the card with its existing words", (situation) => {
    render(<SignInPage onSignIn={() => {}} busy={false} situation={situation} retryAfterSeconds={30} />);
    expect(within(card()).getByText(messageFor(situation, { retryAfterSeconds: 30 }))).toBeTruthy();
  });
});
