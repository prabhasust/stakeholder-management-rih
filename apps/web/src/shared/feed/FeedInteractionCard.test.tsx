// @vitest-environment jsdom
// F-035 DEC-F035-COORD-04 (owner decision 11 Dec 2026, option A; FR-003, FR-004, FR-010, FS-SOC-05): a new confirmed interaction on a
// followed or owned person or organisation shows as a post card, built only from what the feed item already carries. Any other
// change keeps the change-line card. The card never shows an interaction's summary, notes, stakeholder views or sentiment.
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { INTERACTION_ICON, interactionTypeIcon } from "../../features/interactions/interaction-icon";
import { registerEntryKindDisplay } from "../timeline/entry-kind-display";
import type { FeedItem } from "./FeedCard";
import { FeedCard } from "./FeedCard";

// The shell registers the interaction icons for the timeline (F-016); the post card reuses that map.
let removeDisplay: () => void = () => undefined;
beforeAll(() => { removeDisplay = registerEntryKindDisplay("interaction", { icon: INTERACTION_ICON, iconOfType: interactionTypeIcon }); });
afterAll(() => removeDisplay());
afterEach(cleanup);

const NOW = "2026-12-01T00:00:00.000Z";
const PERSON_PATH = "/stakeholders/people/00000000-0000-4000-8000-0000000000b1";
const INTERACTION_PATH = "/interactions/00000000-0000-4000-8000-0000000000c1";
const HIDDEN_WORDS = ["SUMMARY-WORDS-NEVER-SHOWN", "NOTES-WORDS-NEVER-SHOWN", "VIEWS-WORDS-NEVER-SHOWN", "SENTIMENT-NEVER-SHOWN"];

const changeItem = (overrides: Partial<FeedItem> = {}): FeedItem => ({
  itemKind: "change", id: "00000000-0000-4000-8000-000000000001", occurredOn: "2026-11-27T23:30:00.000Z",
  actor: { kind: "person", ref: { id: "00000000-0000-4000-8000-0000000000a1", displayName: "Alex Example" } },
  change: "details-updated", details: { fieldNames: ["work email"] },
  record: { kind: "person", id: "00000000-0000-4000-8000-0000000000b1", name: "Pat Example", path: PERSON_PATH },
  sensitivity: "general",
  trust: { whoCanSee: "Only people with access to these records can see this.", source: "hub", sourceLink: null, checked: "unchecked", unverified: false, aiSuggestedFields: [] },
  reasons: ["followed"], follow: null, mayNote: true, myMark: null, notedBy: null, mention: null,
  ...overrides,
} as FeedItem);

/** A new confirmed meeting on a followed person. Extra fields stand for words a careless reply might carry; none may be shown. */
const interactionItem = (overrides: Partial<FeedItem> = {}): FeedItem => changeItem({
  change: "interaction-confirmed",
  details: {
    related: { kind: "interaction", id: "00000000-0000-4000-8000-0000000000c1", name: "Quarterly network briefing", path: INTERACTION_PATH, typeName: "Meeting" },
    summary: HIDDEN_WORDS[0], notes: HIDDEN_WORDS[1], stakeholderViews: HIDDEN_WORDS[2], sentiment: HIDDEN_WORDS[3],
  } as FeedItem["details"],
  ...overrides,
});

describe("COORD-04 post card for a new confirmed interaction", () => {
  it("fr_003 shows the author, the type icon and time, the title as a link, the type and date in words, and the record it is on", () => {
    render(<FeedCard item={interactionItem()} now={NOW} actions={<button type="button">Noted</button>} notedBy={<p data-testid="noted-by">Noted by Sam Example</p>} />);
    const card = screen.getByTestId("feed-card");
    expect(card.getAttribute("data-variant")).toBe("interaction");
    const header = within(card).getByTestId("feed-actor");
    expect(within(header).getByTestId("avatar").textContent).toBe("AE");
    expect(header.textContent).toContain("Alex Example");
    expect(card.querySelector("[data-testid='feed-interaction-type'] [data-icon='people']")).not.toBeNull();
    expect(within(card).getByTestId("feed-time").textContent).toMatch(/ago$/);
    expect(within(card).getByRole("link", { name: "Quarterly network briefing" }).getAttribute("href")).toBe(INTERACTION_PATH);
    expect(within(card).getByTestId("feed-interaction-facts").textContent).toBe("Meeting · 28 Nov 2026");
    const on = within(card).getByTestId("feed-interaction-record");
    expect(within(on).getByRole("link", { name: "Pat Example" }).getAttribute("href")).toBe(PERSON_PATH);
    expect(on.textContent).toBe("On Pat Example, a person you follow");
  });

  it("fr_004 keeps the sensitivity badge, the trust strip, the actions row and 'Noted by'", () => {
    render(<FeedCard item={interactionItem({ sensitivity: "sensitive" })} now={NOW} actions={<button type="button">Noted</button>} notedBy={<p data-testid="noted-by">Noted by Sam Example</p>} />);
    const card = screen.getByTestId("feed-card");
    expect(card.querySelector(".feed-meta")?.textContent).toContain("Sensitive");
    expect(within(card).getByRole("region", { name: "About this record" })).toBeTruthy();
    expect(within(card).getByTestId("feed-actions").textContent).toContain("Noted");
    expect(within(card).getByTestId("noted-by")).toBeTruthy();
  });

  it("fr_003 names an owned organisation as one you own", () => {
    const organisation = { kind: "organisation" as const, id: "00000000-0000-4000-8000-0000000000d1", name: "Sample Shire Council", path: "/stakeholders/organisations/00000000-0000-4000-8000-0000000000d1" };
    render(<FeedCard item={interactionItem({ record: organisation, reasons: ["owned"] })} now={NOW} />);
    expect(screen.getByTestId("feed-interaction-record").textContent).toBe("On Sample Shire Council, an organisation you own");
  });

  it("fr_004 a change of another kind keeps the change-line card and is not an interaction card", () => {
    render(<FeedCard item={changeItem()} now={NOW} />);
    const card = screen.getByTestId("feed-card");
    expect(card.getAttribute("data-variant")).toBeNull();
    expect(screen.getByTestId("feed-sentence").textContent).toContain("Pat Example (person)");
    expect(screen.queryByTestId("feed-interaction-record")).toBeNull();
    expect(screen.queryByTestId("feed-interaction-type")).toBeNull();
  });

  it("fs_soc_05 never shows the summary, notes, stakeholder views or sentiment", () => {
    const { container } = render(<FeedCard item={interactionItem()} now={NOW} />);
    for (const words of HIDDEN_WORDS) expect(container.textContent).not.toContain(words);
    for (const words of HIDDEN_WORDS) expect(container.innerHTML).not.toContain(words);
  });
});
