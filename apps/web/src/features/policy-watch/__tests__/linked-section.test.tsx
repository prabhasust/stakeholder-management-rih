// @vitest-environment jsdom
// F-045 T064 (FR-009, NFR-UX-10, US2-5), screen W5 (`linked-watch-items`): the policy items and consultations linked to an issue or a person,
// as the issue page and the person page show them: with items, none, loading and error. Open or Closed is an icon and a word.
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LinkedWatchItems } from "../LinkedWatchItems";
import { clientOf, itemWith } from "./watch-fixtures";

afterEach(cleanup);

const summary = (extra: Record<string, unknown> = {}) => ({
  id: "0a45b000-0000-4000-8000-000000000001", kind: "consultation" as const, title: "SIMULATED DATA – Consultation on grid connection",
  organisationName: "SIMULATED Energy Department", publishedAt: "2026-11-20T02:00:00Z", closesAt: "2026-12-30T22:00:00Z", consultationStatus: "open" as const, ...extra,
});

describe("T064 W5 linked watch items", () => {
  it("US2-5 lists each linked item with its kind, closing date and Open or Closed, linking to the item page", async () => {
    const listLinked = vi.fn(async () => ({ items: [summary(), summary({ id: "0a45b000-0000-4000-8000-000000000002", kind: "policy_item", title: "SIMULATED DATA – Policy update", closesAt: undefined, consultationStatus: undefined })], moreNotShown: false }));
    render(<LinkedWatchItems client={clientOf(itemWith(), { listLinked })} recordKind="issues" recordId="issue-1" />);
    const section = await screen.findByTestId("linked-watch-items");
    expect(listLinked).toHaveBeenCalledWith("issues", "issue-1");
    expect(within(section).getByText("SIMULATED DATA – Consultation on grid connection")).toBeTruthy();
    expect(within(section).getByText("Open").closest("[data-testid='status-pill']")?.querySelector("[data-icon]")).not.toBeNull();
    expect(within(section).getByRole("link", { name: /Consultation on grid connection/ }).getAttribute("href")).toBe("/policy-watch/0a45b000-0000-4000-8000-000000000001");
    expect(within(section).getByText(/Policy item/)).toBeTruthy();
  });

  it("US2-5 says so in words when nothing is linked", async () => {
    render(<LinkedWatchItems client={clientOf(itemWith())} recordKind="people" recordId="person-1" />);
    expect(await screen.findByText("No policy items or consultations linked.")).toBeTruthy();
  });

  it("shows a loading state first", () => {
    render(<LinkedWatchItems client={clientOf(itemWith(), { listLinked: vi.fn(() => new Promise<never>(() => undefined)) })} recordKind="issues" recordId="issue-1" />);
    expect(screen.getByTestId("skeleton")).toBeTruthy();
  });

  it("shows an error with a way to try again when the list cannot be read", async () => {
    render(<LinkedWatchItems client={clientOf(itemWith(), { listLinked: vi.fn(async () => { throw new Error("down"); }) })} recordKind="issues" recordId="issue-1" />);
    expect(await screen.findByRole("button", { name: /try again/i })).toBeTruthy();
  });

  it("says when more are linked than are shown", async () => {
    render(<LinkedWatchItems client={clientOf(itemWith(), { listLinked: vi.fn(async () => ({ items: [summary()], moreNotShown: true })) })} recordKind="issues" recordId="issue-1" />);
    expect(await screen.findByText("More items are linked than are shown here.")).toBeTruthy();
  });
});
