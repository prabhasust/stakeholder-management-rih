// @vitest-environment jsdom
// F-050 T022 (FR-061; TS-11): the conversation list row. Avatar, name, a one-line preview and a relative time in <time datetime>,
// with the exact date ("27 Nov 2026") and Canberra time on hover, on focus and in the accessible name. An unread mark is an icon
// with the word "Unread" for a screen reader. A hidden field's preview shows nothing hidden.
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { styleGuideSample } from "../../../../../tests/support/style-guide-sample";
import { ConversationList } from "./ConversationList";

afterEach(cleanup);

const now = "2026-12-01T00:00:00.000Z";
const nameOf = (id: string) => styleGuideSample.people.find((person) => person.id === id)!.name;
const rows = styleGuideSample.conversations.map((row) => ({
  id: row.id, name: nameOf(row.with), preview: row.preview, occurredAt: row.occurredAt, unread: row.unread,
}));

describe("ConversationList", () => {
  it("fr_061 shows an avatar, the name and a one-line preview for each row", () => {
    render(<ConversationList rows={rows} now={now} />);
    const first = screen.getAllByTestId("conversation-row")[0];
    expect(within(first).getByTestId("avatar")).toBeTruthy();
    expect(within(first).getByText(rows[0].name)).toBeTruthy();
    expect(within(first).getByText(rows[0].preview)).toBeTruthy();
  });

  it("fr_061 shows a relative time in <time datetime> with the exact date and Canberra time as its title and in the row's name", () => {
    render(<ConversationList rows={rows} now={now} />);
    const first = screen.getAllByTestId("conversation-row")[0];
    const time = first.querySelector("time")!;
    expect(time.getAttribute("datetime")).toBe(rows[0].occurredAt);
    expect(time.textContent).toBe("4 days ago");
    expect(time.getAttribute("title")).toBe("27 Nov 2026, 11:00 am");
    expect(first.getAttribute("aria-label") ?? first.textContent).toContain("27 Nov 2026");
  });

  it("fr_061 marks an unread row with an icon and the word Unread for a screen reader, and a read row with neither", () => {
    render(<ConversationList rows={rows} now={now} />);
    const [unread, read] = screen.getAllByTestId("conversation-row");
    expect(unread.querySelector('[data-testid="unread-mark"] [data-icon]')).not.toBeNull();
    expect(within(unread).getByText("Unread").className).toContain("visually-hidden");
    expect(within(read).queryByText("Unread")).toBeNull();
  });

  it("fr_061 a preview of a hidden field shows the word Hidden and nothing else of it", () => {
    render(<ConversationList rows={rows} now={now} />);
    const hidden = screen.getAllByTestId("conversation-row")[2];
    expect(within(hidden).getByTestId("conversation-preview").textContent).toBe("Hidden");
  });
});
