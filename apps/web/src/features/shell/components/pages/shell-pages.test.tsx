// @vitest-environment jsdom
// F-051 T020 (TS-11; FR-056, FR-043): the shell's message screens are built from the shared Page and Card, with the
// same words and the same one action as before.
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HubUnavailable } from "../HubUnavailable";
import { PageErrorBoundary } from "../PageErrorBoundary";
import { PrivacyNoticePanel } from "../PrivacyNotice";
import { NotFoundPage } from "./NotFoundPage";
import { NotReadyYetPage } from "./NotReadyYetPage";
import { RefusedPage } from "./RefusedPage";

beforeEach(() => { vi.spyOn(console, "error").mockImplementation(() => {}); });
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function Faults(): ReactElement {
  throw new Error("synthetic fault");
}

const SCREENS: Array<[string, ReactElement, string]> = [
  ["not found", <NotFoundPage />, "We can't find that page. Check the address or go to Home."],
  ["not ready yet", <NotReadyYetPage />, "This part of the hub is not ready yet. Go to Home."],
  ["refused", <RefusedPage rolesNeeded={["hub_administrator"]} />, "You can't open this page with your current access."],
  ["hub unavailable", <HubUnavailable webMode="simulated" backendMode="simulated" onTryAgain={() => {}} />, "The hub is not available right now."],
  ["page fault", <PageErrorBoundary><Faults /></PageErrorBoundary>, "Something went wrong on this page."],
  ["privacy notice not yet accepted", <PrivacyNoticePanel onReopen={() => {}} />, "Read the notice to continue."],
];

describe("each shell message screen", () => {
  it.each(SCREENS)("%s shows its words in a themed card with one way on", (_name, element, words) => {
    const { container } = render(element);
    const card = container.querySelector(".theme-card");
    expect(card?.textContent).toContain(words);
    expect(card?.querySelectorAll("a, button").length).toBeGreaterThan(0);
    expect(screen.getAllByText(new RegExp(words.slice(0, 20)))).toHaveLength(1);
  });
});
