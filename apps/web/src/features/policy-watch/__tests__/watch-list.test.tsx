// @vitest-environment jsdom
// F-045 T050 (FR-003, FR-004, FR-015, NFR-UX-04, NFR-UX-09, US1-1, US1-2), screen W1 (`policy-watch-list`, contracts/policy-watch-ui.md
// section 2): the watch list as a table and as cards, loading, empty, no match with "Clear filters", error with Try again, and a Closed
// row. Kind and status each show an icon and a word; the word "scope" appears nowhere; item text is shown as text, never as HTML.
// The latest-read-failed banner is a later task (T064, T079) and is not tested here.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RecordsProblem } from "../../../shared/records/records-client";
import type { PolicyWatchClient, WatchListPage, WatchListRow } from "../policy-watch-client";
import { WATCH_WORDS } from "../policy-watch-messages";
import { WatchList } from "../WatchListPage";

afterEach(cleanup);

const OPEN_ID = "0a45b000-0000-4000-8000-000000000001";
const CLOSED_ID = "0a45b000-0000-4000-8000-000000000002";
const POLICY_ID = "0a45b000-0000-4000-8000-000000000003";

const row = (extra: Partial<WatchListRow> = {}): WatchListRow => ({
  id: OPEN_ID, kind: "consultation", title: "SIMULATED DATA – Consultation on grid connection", organisationName: "SIMULATED DATA Energy Department",
  publishedAt: "2026-11-20T02:00:00Z", opensAt: "2026-11-20T02:00:00Z", closesAt: "2026-12-30T02:00:00Z", consultationStatus: "open", suggestionCount: 0, ...extra,
});
const policyItem = (extra: Partial<WatchListRow> = {}): WatchListRow => ({
  id: POLICY_ID, kind: "policy_item", title: "SIMULATED DATA – Policy update on storage", organisationName: "SIMULATED DATA Energy Department",
  publishedAt: "2026-11-27T02:00:00Z", suggestionCount: 0, ...extra,
});
const page = (items: WatchListRow[], extra: Partial<WatchListPage> = {}): WatchListPage => ({
  items, sourceHealth: { latestReadFailed: false }, organisations: ["SIMULATED DATA Energy Department"], ...extra,
});
// The write doors are not used by these tests (the US2 tests exercise them); a call to one would fail the test.
const clientOf = (listItems: PolicyWatchClient["listItems"]): PolicyWatchClient => ({
  listItems, getItem: vi.fn(), decideSuggestion: vi.fn(), linkItem: vi.fn(), removeLink: vi.fn(), recordReceipt: vi.fn(), listLinked: vi.fn(),
});

describe("T050 W1 the watch list: loaded", () => {
  it("T050 US1-1 shows a table row for each item with its kind and status as an icon and a word", async () => {
    render(<WatchList client={clientOf(vi.fn(async () => page([row(), policyItem()])))} />);
    const rows = await screen.findAllByTestId("watch-row");
    expect(rows).toHaveLength(2);
    const consultation = rows[0];
    expect(consultation.textContent).toContain("SIMULATED DATA – Consultation on grid connection");
    expect(consultation.textContent).toContain("SIMULATED DATA Energy Department");
    expect(consultation.textContent).toContain("30 Dec 2026");
    const kind = within(consultation).getByTestId("watch-kind");
    expect(kind.textContent).toContain(WATCH_WORDS.kindConsultation);
    expect(kind.querySelector("[data-icon]")).not.toBeNull();
    const status = within(consultation).getByTestId("status-pill");
    expect(status.textContent).toContain(WATCH_WORDS.statusOpen);
    expect(status.querySelector("[data-icon]")).not.toBeNull();
    const policy = within(rows[1]).getByTestId("watch-kind");
    expect(policy.textContent).toContain(WATCH_WORDS.kindPolicyItem);
    expect(policy.querySelector("[data-icon]")).not.toBeNull();
    expect(within(rows[1]).queryByTestId("status-pill")).toBeNull();
  });

  it("T050 US1-1 links each row to its item page", async () => {
    render(<WatchList client={clientOf(vi.fn(async () => page([row()])))} />);
    const link = await screen.findByRole("link", { name: /Consultation on grid connection/ });
    expect(link.getAttribute("href")).toBe(`/policy-watch/${OPEN_ID}`);
  });

  it("T050 US1-1 shows the same items as cards when Cards is chosen", async () => {
    render(<WatchList client={clientOf(vi.fn(async () => page([row(), policyItem()])))} />);
    await screen.findAllByTestId("watch-row");
    fireEvent.click(screen.getByRole("button", { name: "Cards" }));
    const cards = await screen.findAllByTestId("watch-card");
    expect(cards).toHaveLength(2);
    expect(within(cards[0]).getByTestId("watch-kind").textContent).toContain(WATCH_WORDS.kindConsultation);
    expect(within(cards[0]).getByTestId("status-pill").textContent).toContain(WATCH_WORDS.statusOpen);
    expect(screen.queryByTestId("watch-row")).toBeNull();
  });

  it("T050 US1-2 shows a Closed consultation with the word Closed and an icon", async () => {
    render(<WatchList client={clientOf(vi.fn(async () => page([row({ id: CLOSED_ID, closesAt: "2026-11-01T02:00:00Z", consultationStatus: "closed" })])))} />);
    const closed = within(await screen.findByTestId("watch-row")).getByTestId("status-pill");
    expect(closed.textContent).toContain(WATCH_WORDS.statusClosed);
    expect(closed.querySelector("[data-icon]")).not.toBeNull();
  });

  it("T050 FR-015 NFR-UX-09 shows item text as text, never as HTML, and never the word scope", async () => {
    const hostile = '<img src=x onerror="window.__policyWatchProbe=1">';
    const { container } = render(<WatchList client={clientOf(vi.fn(async () => page([row({ title: hostile })])))} />);
    await screen.findByTestId("watch-row");
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toContain(hostile);
    expect(container.textContent?.toLowerCase()).not.toContain("scope");
  });
});

describe("T050 W1 the watch list: other states", () => {
  it("T050 US1-1 shows a skeleton while the list is read", () => {
    render(<WatchList client={clientOf(vi.fn(() => new Promise<WatchListPage>(() => undefined)))} />);
    expect(screen.getByTestId("skeleton")).toBeTruthy();
  });

  it("T050 US1-1 says there is nothing yet when no filter is set and the list is empty", async () => {
    render(<WatchList client={clientOf(vi.fn(async () => page([], { organisations: [] })))} />);
    expect(await screen.findByText(WATCH_WORDS.empty)).toBe(screen.getByText("No policy items or consultations yet."));
    expect(screen.queryByRole("button", { name: WATCH_WORDS.clearFilters })).toBeNull();
  });

  it("T050 US1-1 says nothing matches, and Clear filters asks again with no filter", async () => {
    const listItems = vi.fn(async (query: { kind?: string }) => (query.kind === "consultation" ? page([]) : page([row(), policyItem()])));
    render(<WatchList client={clientOf(listItems)} />);
    await screen.findAllByTestId("watch-row");
    fireEvent.click(screen.getByRole("button", { name: "Consultations" }));
    expect(await screen.findByText(WATCH_WORDS.noMatch)).toBeTruthy();
    expect(listItems).toHaveBeenLastCalledWith(expect.objectContaining({ kind: "consultation" }));
    fireEvent.click(screen.getByRole("button", { name: WATCH_WORDS.clearFilters }));
    await waitFor(() => expect(screen.getAllByTestId("watch-row")).toHaveLength(2));
    expect(listItems.mock.calls.at(-1)?.[0].kind).toBeUndefined();
  });

  it("T050 US1-1 sends the organisation and Open or Closed filters the user chooses", async () => {
    const listItems = vi.fn(async () => page([row()]));
    render(<WatchList client={clientOf(listItems)} />);
    await screen.findByTestId("watch-row");
    fireEvent.change(screen.getByLabelText("Organisation"), { target: { value: "SIMULATED DATA Energy Department" } });
    await waitFor(() => expect(listItems).toHaveBeenLastCalledWith(expect.objectContaining({ organisation: "SIMULATED DATA Energy Department" })));
    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "closed" } });
    await waitFor(() => expect(listItems).toHaveBeenLastCalledWith(expect.objectContaining({ consultationStatus: "closed" })));
  });

  it("T050 US1-1 shows an error with Try again, and Try again reads the list again", async () => {
    const listItems = vi.fn().mockRejectedValueOnce(new RecordsProblem("unavailable")).mockResolvedValue(page([row()]));
    render(<WatchList client={clientOf(listItems)} />);
    expect(await screen.findByRole("alert")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByTestId("watch-row")).toBeTruthy();
    expect(listItems).toHaveBeenCalledTimes(2);
  });

  it("T050 US1-1 offers Next when the reply has a cursor and reads the next page with it", async () => {
    const listItems = vi.fn(async (query: { cursor?: string }) => (query.cursor === undefined ? page([row()], { nextCursor: "c2" }) : page([policyItem()])));
    render(<WatchList client={clientOf(listItems)} />);
    await screen.findByTestId("watch-row");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => expect(listItems).toHaveBeenLastCalledWith(expect.objectContaining({ cursor: "c2" })));
  });
});
