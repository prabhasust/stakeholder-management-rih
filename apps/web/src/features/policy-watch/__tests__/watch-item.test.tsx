// @vitest-environment jsdom
// F-045 T050 (FR-003, FR-004, FR-015, NFR-UX-04, NFR-UX-09, US1-1, US1-2), screen W2 (`policy-watch-item`, contracts/policy-watch-ui.md
// section 2): a policy item, a consultation Open and Closed, loading, error, not found, and a read-only user with no action buttons.
// Kind and status each show an icon and a word; the word "scope" appears nowhere; item text is shown as text, never as HTML. Suggestions,
// links and receipts are empty placeholders until US2 to US4, so only their empty words are tested.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RecordsProblem } from "../../../shared/records/records-client";
import type { PolicyWatchClient, WatchItemView } from "../policy-watch-client";
import { WATCH_WORDS } from "../policy-watch-messages";
import { WatchItem } from "../WatchItemPage";

afterEach(cleanup);

const ID = "0a45b000-0000-4000-8000-000000000001";
const NO_ACTIONS = { decide: false, link: false, unlink: false, recordReceipt: false };

const consultation = (extra: Partial<WatchItemView> = {}): WatchItemView => ({
  id: ID, kind: "consultation", title: "SIMULATED DATA – Consultation on grid connection", organisationName: "SIMULATED DATA Energy Department",
  publishedAt: "2026-11-20T02:00:00Z", opensAt: "2026-11-20T02:00:00Z", closesAt: "2026-12-30T22:00:00Z", consultationStatus: "open",
  link: "https://simulated.example/consultations/1", sensitivity: "general", questions: ["Should connection rules change?", "What would the cost be?"],
  paper: { link: "https://simulated.example/papers/1", title: "SIMULATED DATA Consultation paper", publishedAt: "2026-11-20T02:00:00Z" },
  suggestions: { people: [], issues: [], moreNotShown: false }, links: [], receipts: [], actions: NO_ACTIONS, ...extra,
});
const policy = (extra: Partial<WatchItemView> = {}): WatchItemView => ({
  id: ID, kind: "policy_item", title: "SIMULATED DATA – Policy update on storage", organisationName: "SIMULATED DATA Energy Department",
  publishedAt: "2026-11-27T02:00:00Z", link: "https://simulated.example/policy/1", sensitivity: "general",
  suggestions: { people: [], issues: [], moreNotShown: false }, links: [], receipts: [], actions: NO_ACTIONS, ...extra,
});
// The write doors are not used by these tests (the US2 tests exercise them); a call to one would fail the test.
const clientOf = (getItem: PolicyWatchClient["getItem"]): PolicyWatchClient => ({
  listItems: vi.fn(), getItem, decideSuggestion: vi.fn(), linkItem: vi.fn(), removeLink: vi.fn(), recordReceipt: vi.fn(), listLinked: vi.fn(),
});

describe("T050 W2 the watch item page", () => {
  it("T050 US1-1 shows a policy item with its kind as an icon and a word, and no opening or closing date", async () => {
    render(<WatchItem client={clientOf(vi.fn(async () => policy()))} itemId={ID} />);
    const kind = await screen.findByTestId("watch-kind");
    expect(kind.textContent).toContain(WATCH_WORDS.kindPolicyItem);
    expect(kind.querySelector("[data-icon]")).not.toBeNull();
    expect(screen.getByText("SIMULATED DATA – Policy update on storage")).toBeTruthy();
    expect(screen.getByText("27 Nov 2026")).toBeTruthy();
    expect(screen.queryByTestId("status-pill")).toBeNull();
    expect(screen.queryByText("Closes")).toBeNull();
  });

  it("T050 US1-1 shows an Open consultation with status, dates in Canberra time, questions and the paper link", async () => {
    render(<WatchItem client={clientOf(vi.fn(async () => consultation()))} itemId={ID} />);
    const status = await screen.findByTestId("status-pill");
    expect(status.textContent).toContain(WATCH_WORDS.statusOpen);
    expect(status.querySelector("[data-icon]")).not.toBeNull();
    expect(screen.getByTestId("watch-kind").textContent).toContain(WATCH_WORDS.kindConsultation);
    // 22:00 UTC on 30 Dec is 9:00 am on 31 Dec in Canberra (daylight saving).
    expect(screen.getByText(/31 Dec 2026/)).toBeTruthy();
    expect(screen.getByText(/9:00 am/)).toBeTruthy();
    expect(screen.getByText("Should connection rules change?")).toBeTruthy();
    expect(screen.getByRole("link", { name: /SIMULATED DATA Consultation paper/ }).getAttribute("href")).toBe("https://simulated.example/papers/1");
  });

  it("T050 US1-2 shows a Closed consultation with the word Closed and an icon", async () => {
    render(<WatchItem client={clientOf(vi.fn(async () => consultation({ closesAt: "2026-11-01T02:00:00Z", consultationStatus: "closed" })))} itemId={ID} />);
    const status = await screen.findByTestId("status-pill");
    expect(status.textContent).toContain(WATCH_WORDS.statusClosed);
    expect(status.querySelector("[data-icon]")).not.toBeNull();
  });

  it("T050 US1-1 shows the empty words for suggestions and links, as the reply holds none yet", async () => {
    render(<WatchItem client={clientOf(vi.fn(async () => consultation()))} itemId={ID} />);
    expect(await screen.findByText(WATCH_WORDS.noSuggestions)).toBeTruthy();
    expect(screen.getByText(WATCH_WORDS.noLinks)).toBeTruthy();
  });

  it("T050 FR-004 shows a read-only user no action buttons at all", async () => {
    render(<WatchItem client={clientOf(vi.fn(async () => consultation()))} itemId={ID} />);
    await screen.findByTestId("policy-watch-item");
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("T050 FR-015 NFR-UX-09 shows item text as text, never as HTML, and never the word scope", async () => {
    const hostile = '<img src=x onerror="window.__policyWatchProbe=1">';
    const { container } = render(<WatchItem client={clientOf(vi.fn(async () => consultation({ title: hostile, questions: [hostile] })))} itemId={ID} />);
    await screen.findByTestId("policy-watch-item");
    expect(container.querySelector("img")).toBeNull();
    expect(within(container).getAllByText(hostile).length).toBeGreaterThan(0);
    expect(container.textContent?.toLowerCase()).not.toContain("scope");
  });

  it("T050 US1-1 shows a skeleton while the item is read", () => {
    render(<WatchItem client={clientOf(vi.fn(() => new Promise<WatchItemView>(() => undefined)))} itemId={ID} />);
    expect(screen.getByTestId("skeleton")).toBeTruthy();
  });

  it("T050 US1-1 shows an error with Try again, and Try again reads the item again", async () => {
    const getItem = vi.fn().mockRejectedValueOnce(new RecordsProblem("unavailable")).mockResolvedValue(consultation());
    render(<WatchItem client={clientOf(getItem)} itemId={ID} />);
    expect(await screen.findByRole("alert")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByTestId("policy-watch-item")).toBeTruthy();
    expect(getItem).toHaveBeenCalledTimes(2);
  });

  it("T050 FR-004 says not found, with no Try again, when the item is missing or hidden", async () => {
    render(<WatchItem client={clientOf(vi.fn().mockRejectedValue(new RecordsProblem("not_found")))} itemId={ID} />);
    expect(await screen.findByText(WATCH_WORDS.notFound)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });
});
