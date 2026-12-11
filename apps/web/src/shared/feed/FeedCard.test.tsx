// @vitest-environment jsdom
// F-035 T036 and T042 (FR-004, FR-021, FR-028; NFR-SEC-D08; contracts/activity-screens-ui.md UI-03): the feed card as one item is drawn.
// A record name holding markup is shown as characters; the card has no like, reaction, comment, reply, share or other social control;
// a system entry has no avatar and its own marker; the time has the exact Canberra time as its accessible name.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { FeedItem } from "./FeedCard";
import { FeedCard } from "./FeedCard";

afterEach(cleanup);

const NOW = "2026-12-01T00:00:00.000Z";
const PERSON_PATH = "/stakeholders/people/00000000-0000-4000-8000-0000000000b1";

const item = (overrides: Partial<FeedItem> = {}): FeedItem => ({
  itemKind: "change", id: "00000000-0000-4000-8000-000000000001", occurredOn: "2026-11-27T23:30:00.000Z",
  actor: { kind: "person", ref: { id: "00000000-0000-4000-8000-0000000000a1", displayName: "Alex Example" } },
  change: "created", details: {},
  record: { kind: "person", id: "00000000-0000-4000-8000-0000000000b1", name: "Pat Example", path: PERSON_PATH },
  sensitivity: "general",
  trust: { whoCanSee: "Only people with access to these records can see this.", source: "hub", sourceLink: null, checked: "unchecked", unverified: false, aiSuggestedFields: [] },
  reasons: ["followed"], follow: null, mayNote: true, myMark: null, notedBy: null, mention: null,
  ...overrides,
} as FeedItem);

const textOf = (testId: string): string => screen.getByTestId(testId).textContent ?? "";

describe("FeedCard", () => {
  it("fr_004 shows the actor, the sentence with the record as a link and the trust strip", () => {
    render(<FeedCard item={item()} now={NOW} />);
    expect(textOf("feed-actor")).toContain("Alex Example");
    expect(textOf("feed-sentence")).toContain("Pat Example (person)");
    expect(screen.getByRole("link", { name: "Pat Example" }).getAttribute("href")).toBe(PERSON_PATH);
    expect(screen.getByRole("region", { name: "About this record" })).toBeTruthy();
  });

  it("nfr_sec_d08 a record name holding markup is shown as characters and makes no element", () => {
    const hostile = "<script>alert(1)</script><b>bold</b>";
    const { container } = render(<FeedCard item={item({ record: { kind: "person", id: "00000000-0000-4000-8000-0000000000b1", name: hostile, path: PERSON_PATH } })} now={NOW} />);
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("b")).toBeNull();
    expect(textOf("feed-sentence")).toContain(hostile);
  });

  it("fr_021 has no like, reaction, comment, reply, share or other control of its own", () => {
    render(<FeedCard item={item()} now={NOW} />);
    expect(screen.queryAllByRole("button")).toEqual([]);
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("fr_028 a system entry has no avatar and its own marker; a person's change has an avatar and no marker", () => {
    const { rerender } = render(<FeedCard item={item({ actor: { kind: "system" } })} now={NOW} />);
    expect(textOf("feed-actor")).toBe("System");
    expect(screen.queryByTestId("avatar")).toBeNull();
    expect(screen.getByTestId("feed-card").getAttribute("data-system")).toBe("true");
    rerender(<FeedCard item={item()} now={NOW} />);
    expect(screen.getByTestId("avatar")).toBeTruthy();
    expect(screen.getByTestId("feed-card").getAttribute("data-system")).toBeNull();
  });

  it("fr_007 the caller's own change is 'You' with no avatar", () => {
    render(<FeedCard item={item({ actor: { kind: "you" } })} now={NOW} />);
    expect(textOf("feed-actor")).toBe("You");
    expect(screen.queryByTestId("avatar")).toBeNull();
  });

  it("fr_004 the time is relative words with the exact Canberra time as its title and accessible name", () => {
    render(<FeedCard item={item()} now={NOW} />);
    const time = screen.getByTestId("feed-time");
    expect(time.textContent).toMatch(/ago$/);
    expect(time.getAttribute("title")).toMatch(/^\d{1,2} [A-Z][a-z]{2} \d{4}, \d{1,2}:\d{2} (am|pm)$/);
    expect(time.getAttribute("aria-label")).toBe(time.getAttribute("title"));
  });
});
