// @vitest-environment jsdom
// T013 (TS-19 web part, TS-33 block part; FR-001, FR-002, FR-003, FR-004, FR-006, FR-028, NFR-002, NFR-UX-01,
// NFR-UX-02, NFR-UX-04, NFR-UX-05, NFR-UX-06, SC-008): the web side of the timeline building block, checked through
// what a person sees and what a screen reader is given. The block is shown with a second, test-only `commitment`
// kind that this file registers through the public `registerEntryKindDisplay`; the block is not changed for it.
// Synthetic text only. The browser checks (axe, keyboard walk, widths) are in tests/e2e/timeline-block.spec.ts.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RecordsProblem } from "../../apps/web/src/shared/records/records-client";
import { registerEntryKindDisplay } from "../../apps/web/src/shared/timeline/entry-kind-display";
import { Timeline } from "../../apps/web/src/shared/timeline/Timeline";
import { registerTimelineQuickAction } from "../../apps/web/src/shared/timeline/timeline-place";
import type {
  TimelineClient,
  TimelineEntryView,
  TimelinePageView,
  TimelineQuery,
} from "../../apps/web/src/shared/timeline/timeline-client";

const SUBJECT = { recordType: "person", recordId: "00000000-0000-4000-8000-0000000000a1" } as const;
const CAN_CREATE = async () => ({ actions: { business: ["create", "view"] } });
const CANNOT_CREATE = async () => ({ actions: { business: ["view"] } });

const removers: Array<() => void> = [];
beforeEach(() => {
  removers.push(registerEntryKindDisplay("commitment", { icon: "☑", kindWord: "Commitment" }));
});
afterEach(() => {
  cleanup();
  while (removers.length > 0) removers.pop()!();
  window.history.pushState({}, "", "/");
});

function entryOf(overrides: Partial<TimelineEntryView> & { id: string }): TimelineEntryView {
  return {
    kind: "commitment",
    group: "history",
    systemEntry: false,
    date: "2026-11-27T02:00:00Z", // 27 Nov 2026, 1:00 pm in Canberra
    hasTime: false,
    subject: "Provide a written update on connection timing",
    status: { word: "Confirmed", tone: "steady" },
    people: [],
    summary: null,
    source: null,
    path: `/commitments/${overrides.id}`,
    ...overrides,
  };
}

function pageOf(entries: TimelineEntryView[], nextCursor?: string, rollUpComplete = true): TimelinePageView {
  return { entries, pageSize: 25, rollUpComplete, ...(nextCursor ? { nextCursor } : {}) };
}

/** A client that answers from a table of pages keyed by cursor ("first" for none) and records each query. */
function clientOf(pages: Record<string, TimelinePageView>) {
  const queries: TimelineQuery[] = [];
  const client: TimelineClient = {
    getTimeline: vi.fn(async (query: TimelineQuery) => {
      queries.push(query);
      const page = pages[query.cursor ?? "first"];
      if (!page) throw new RecordsProblem("bad_request", "cursor");
      return page;
    }),
  };
  return { client, queries };
}

async function showTimeline(client: TimelineClient, getMyAccess = CAN_CREATE): Promise<void> {
  render(<Timeline client={client} subject={SUBJECT} getMyAccess={getMyAccess} />);
  await waitFor(() => expect(screen.queryByText("Loading the history…")).toBeNull());
}

function entryNamed(subject: string): HTMLElement {
  return screen.getByRole("link", { name: subject }).closest("[data-testid='timeline-entry']") as HTMLElement;
}

describe("a page with no match yet but more to look through (T046, FR-006)", () => {
  it("fr_006 does not say there are none; 'Show more' goes on to the matches", async () => {
    const { client } = clientOf({ first: pageOf([], "next"), next: pageOf([entryOf({ id: "c-9", subject: "Found further back" })]) });
    await showTimeline(client);
    expect(screen.queryByText("No interactions yet.")).toBeNull();
    expect(screen.getByText("Nothing found so far. Choose Show more to keep looking.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Show more" }));
    await screen.findByRole("link", { name: "Found further back" });
    expect(screen.queryByText("Nothing found so far. Choose Show more to keep looking.")).toBeNull();
  });
});

describe("the two groups (FR-001, Story 8 scenario 1, TB-W1)", () => {
  it("fr_001 shows 'Upcoming and overdue' before 'History' and the entries in the order the door gave", async () => {
    const { client } = clientOf({
      first: pageOf([
        entryOf({ id: "c-1", subject: "Overdue one", group: "overdue" }),
        entryOf({ id: "c-2", subject: "Upcoming one", group: "upcoming" }),
        entryOf({ id: "c-3", subject: "History one" }),
        entryOf({ id: "c-4", subject: "History two" }),
      ]),
    });
    await showTimeline(client);
    expect(screen.getAllByRole("heading").map((heading) => heading.textContent)).toEqual(["Upcoming and overdue", "History"]);
    const subjects = screen.getAllByTestId("timeline-entry").map((entry) => within(entry).getAllByRole("link")[0].textContent);
    expect(subjects).toEqual(["Overdue one", "Upcoming one", "History one", "History two"]);
  });

  it("fr_001 does not show a group that has no entries", async () => {
    const { client } = clientOf({ first: pageOf([entryOf({ id: "c-3", subject: "History one" })]) });
    await showTimeline(client);
    expect(screen.queryByRole("heading", { name: "Upcoming and overdue" })).toBeNull();
    expect(screen.getByRole("heading", { name: "History" })).toBeTruthy();
  });

  it("fr_001 shows one sentence and one action when both groups are empty, and runs the action", async () => {
    const run = vi.fn();
    removers.push(registerTimelineQuickAction({ key: "log-an-interaction", label: "Log an interaction", kindClass: "business", run }));
    const { client } = clientOf({ first: pageOf([]) });
    await showTimeline(client);
    expect(screen.getByText("No interactions yet.")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Upcoming and overdue" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "History" })).toBeNull();
    // The action waits for the user's access, so it appears a moment after the sentence.
    await screen.findByRole("button", { name: "Log one" });
    expect(screen.getAllByRole("button")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Log one" }));
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("fr_025 shows the sentence but no action when the user's role may not create", async () => {
    removers.push(registerTimelineQuickAction({ key: "log-an-interaction", label: "Log an interaction", kindClass: "business", run: () => {} }));
    const { client } = clientOf({ first: pageOf([]) });
    await showTimeline(client, CANNOT_CREATE);
    expect(screen.getByText("No interactions yet.")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("fr_025 shows the sentence but no action when no feature has registered one", async () => {
    const { client } = clientOf({ first: pageOf([]) });
    await showTimeline(client);
    expect(screen.getByText("No interactions yet.")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("fr_003 a quick action that was taken away is not offered", async () => {
    const remove = registerTimelineQuickAction({ key: "new-item", label: "New item", kindClass: "business", run: () => {} });
    remove();
    const { client } = clientOf({ first: pageOf([]) });
    await showTimeline(client);
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("each entry (FR-002, Story 8 scenarios 2 to 4, NFR-UX-04)", () => {
  it("fr_002 shows the type icon and word, the date as '27 Nov 2026', the subject and a status pill with icon and word", async () => {
    const { client } = clientOf({
      first: pageOf([entryOf({ id: "c-1", subject: "Send the consultation response draft for comment", status: { word: "Open", tone: "steady" } })]),
    });
    await showTimeline(client);
    const entry = entryNamed("Send the consultation response draft for comment");
    expect(within(entry).getByText("Commitment")).toBeTruthy(); // the type in words
    expect(entry.querySelector("[data-testid='entry-type'] [aria-hidden='true']")?.textContent).toBe("☑"); // the type icon
    expect(within(entry).getByText("27 Nov 2026")).toBeTruthy();
    const pill = within(entry).getByText("Open").parentElement!;
    expect(pill.querySelector("[data-icon='steady']")).not.toBeNull();
  });

  it("fr_002 adds the time in Canberra time only when the entry has one", async () => {
    const { client } = clientOf({
      first: pageOf([
        entryOf({ id: "c-1", subject: "With a time", hasTime: true }),
        entryOf({ id: "c-2", subject: "Without a time", hasTime: false }),
      ]),
    });
    await showTimeline(client);
    expect(within(entryNamed("With a time")).getByText("1:00 pm")).toBeTruthy();
    expect(within(entryNamed("Without a time")).queryByText("1:00 pm")).toBeNull();
  });

  it("fr_002 shows each person once with one chip per role, and the organisation name", async () => {
    const { client } = clientOf({
      first: pageOf([
        entryOf({
          id: "c-1",
          subject: "Two roles",
          people: [
            { id: "p-1", displayName: "Synthetic Person One", organisationName: "Synthetic Planning Office", roles: [{ id: "r-1", name: "Owner", retired: false }, { id: "r-2", name: "Attendee", retired: false }] },
            { id: "p-2", displayName: "Synthetic Person Two", organisationName: null, roles: [{ id: "r-3", name: "Retired role", retired: true }] },
          ],
        }),
      ]),
    });
    await showTimeline(client);
    const entry = entryNamed("Two roles");
    expect(within(entry).getAllByText("Synthetic Person One")).toHaveLength(1);
    expect(within(entry).getByText(/Synthetic Planning Office/)).toBeTruthy();
    expect(within(entry).getByText("Owner")).toBeTruthy();
    expect(within(entry).getByText("Attendee")).toBeTruthy();
    expect(within(entry).getByText("Retired role")).toBeTruthy(); // a retired role is still shown (FR-002)
  });

  it("fr_010 shows only the people the door returned: no count, no '+n', no placeholder", async () => {
    const { client } = clientOf({
      first: pageOf([
        entryOf({
          id: "c-1",
          subject: "One visible",
          people: [{ id: "p-1", displayName: "Synthetic Person One", organisationName: null, roles: [{ id: "r-1", name: "Owner", retired: false }] }],
        }),
      ]),
    });
    await showTimeline(client);
    const entry = entryNamed("One visible");
    expect(entry.textContent).not.toMatch(/\+\s?\d|\bothers?\b|\bhidden\b|\bmore\b|\bunknown\b/i);
    expect(within(entry).queryAllByRole("listitem")).toHaveLength(1);
  });

  it("fr_002 gives the entry a link to its record", async () => {
    const { client } = clientOf({ first: pageOf([entryOf({ id: "c-1", subject: "Linked", path: "/commitments/c-1" })]) });
    await showTimeline(client);
    expect(screen.getByRole("link", { name: "Linked" }).getAttribute("href")).toBe("/commitments/c-1");
  });

  it("fr_002 shows a source icon with the source type in words only when the entry has a source", async () => {
    const { client } = clientOf({
      first: pageOf([
        entryOf({ id: "c-1", subject: "From an email", source: { sourceType: "email" } }),
        entryOf({ id: "c-2", subject: "No source" }),
      ]),
    });
    await showTimeline(client);
    const withSource = entryNamed("From an email");
    expect(withSource.querySelector("[data-icon='source']")).not.toBeNull();
    expect(within(withSource).getByText("Source: email")).toBeTruthy();
    expect(entryNamed("No source").querySelector("[data-icon='source']")).toBeNull();
  });

  it("fr_002 shows the summary only when the user may see it, hidden until its button is used", async () => {
    const { client } = clientOf({
      first: pageOf([
        entryOf({ id: "c-1", subject: "Has a summary", summary: "Agreed the next steps with the branch." }),
        entryOf({ id: "c-2", subject: "Summary not for this user", summary: null }),
      ]),
    });
    await showTimeline(client);
    const visible = entryNamed("Has a summary");
    const button = within(visible).getByRole("button", { name: /summary/i });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(within(visible).queryByText("Agreed the next steps with the branch.", { exact: false })).toBeNull();
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(within(visible).getAllByText("Agreed the next steps with the branch.", { exact: false }).length).toBeGreaterThan(0);
    // An entry whose summary is masked or out of clearance has no button and no trace of one.
    expect(within(entryNamed("Summary not for this user")).queryByRole("button")).toBeNull();
  });

  it("fr_002 reaches every link and button by keyboard focus", async () => {
    const { client } = clientOf({
      first: pageOf([entryOf({ id: "c-1", subject: "Focus me", summary: "A short summary." }), entryOf({ id: "c-2", subject: "And me" })]),
    });
    await showTimeline(client);
    const reachable = [...screen.getAllByRole("link"), ...screen.getAllByRole("button")];
    expect(reachable).toHaveLength(3);
    for (const element of reachable) {
      expect(element.getAttribute("tabindex")).not.toBe("-1");
      element.focus();
      expect(document.activeElement).toBe(element);
    }
  });
});

describe("overdue and system entries (Story 8 scenario 4, TB-W2, NFR-UX-04)", () => {
  it("fr_001 marks each overdue entry with the overdue icon and the word 'Overdue'", async () => {
    const { client } = clientOf({
      first: pageOf([
        entryOf({ id: "c-1", subject: "Late one", group: "overdue", status: { word: "Open", tone: "steady" } }),
        entryOf({ id: "c-2", subject: "On time", group: "upcoming", status: { word: "Open", tone: "steady" } }),
      ]),
    });
    await showTimeline(client);
    const late = entryNamed("Late one");
    expect(within(late).getByText("Overdue")).toBeTruthy();
    expect(late.querySelector("[data-icon='overdue']")).not.toBeNull();
    const onTime = entryNamed("On time");
    expect(within(onTime).queryByText("Overdue")).toBeNull();
    expect(onTime.querySelector("[data-icon='overdue']")).toBeNull();
  });

  it("fr_003 a kind's own word for overdue replaces 'Overdue'", async () => {
    removers.push(registerEntryKindDisplay("commitment", { icon: "☑", kindWord: "Commitment", overdueWord: "Past due" }));
    const { client } = clientOf({ first: pageOf([entryOf({ id: "c-1", subject: "Late one", group: "overdue" })]) });
    await showTimeline(client);
    expect(within(entryNamed("Late one")).getByText("Past due")).toBeTruthy();
  });

  it("fr_003 a system entry looks different by icon and the word 'System', not by colour alone", async () => {
    removers.push(registerEntryKindDisplay("sync-note", { icon: "⚙", kindWord: "Sync note", systemEntryLook: { icon: "⌁" } }));
    const { client } = clientOf({
      first: pageOf([
        entryOf({ id: "s-1", kind: "sync-note", subject: "Done by the hub", systemEntry: true }),
        entryOf({ id: "c-1", subject: "Done by a person" }),
      ]),
    });
    await showTimeline(client);
    const system = entryNamed("Done by the hub");
    const person = entryNamed("Done by a person");
    expect(within(system).getByText("System")).toBeTruthy();
    expect(within(person).queryByText("System")).toBeNull();
    const iconOf = (entry: HTMLElement) => entry.querySelector("[data-testid='entry-type'] [aria-hidden='true']")?.textContent;
    expect(iconOf(system)).toBe("⌁");
    expect(iconOf(person)).toBe("☑");
  });

  it("fr_003 a kind with no registered display uses the generic one, still with an icon and a word", async () => {
    const { client } = clientOf({ first: pageOf([entryOf({ id: "x-1", kind: "unregistered-kind", subject: "Generic" })]) });
    await showTimeline(client);
    const entry = entryNamed("Generic");
    expect(entry.querySelector("[data-testid='entry-type'] [aria-hidden='true']")?.textContent).toBeTruthy();
    expect(entry.querySelector("[data-testid='entry-type-word']")?.textContent).toBeTruthy();
  });
});

describe("paging, loading and errors (FR-004, FR-006, TB-W4)", () => {
  it("fr_004 shows 'Show more' with the next cursor, keeps what is shown and repeats nothing", async () => {
    const { client, queries } = clientOf({
      first: pageOf([entryOf({ id: "c-1", subject: "First page" })], "cursor-2"),
      "cursor-2": pageOf([entryOf({ id: "c-2", subject: "Second page" })]),
    });
    await showTimeline(client);
    expect(screen.queryByRole("link", { name: "Second page" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show more" }));
    await screen.findByRole("link", { name: "Second page" });
    expect(screen.getByRole("link", { name: "First page" })).toBeTruthy();
    expect(screen.getAllByTestId("timeline-entry")).toHaveLength(2);
    expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
    expect(queries.map((query) => query.cursor)).toEqual([undefined, "cursor-2"]);
  });

  it("fr_004 asks again for the subject and filters it was given", async () => {
    const { client, queries } = clientOf({ first: pageOf([]) });
    render(<Timeline client={client} subject={SUBJECT} filters={{ type: "meeting" }} />);
    await waitFor(() => expect(queries).toHaveLength(1));
    expect(queries[0]).toMatchObject({ subject: SUBJECT, filters: { type: "meeting" } });
  });

  it("fr_006 shows 'Loading the history…' as a busy status while it waits", async () => {
    let release: (page: TimelinePageView) => void = () => {};
    const client: TimelineClient = { getTimeline: () => new Promise((resolve) => { release = resolve; }) };
    render(<Timeline client={client} subject={SUBJECT} />);
    const status = screen.getByRole("status");
    expect(status.getAttribute("aria-busy")).toBe("true");
    expect(status.textContent).toBe("Loading the history…");
    release(pageOf([entryOf({ id: "c-1", subject: "Arrived" })]));
    await screen.findByRole("link", { name: "Arrived" });
    expect(screen.queryByRole("status")).toBeNull();
  });

  it.each(["unavailable", "throttled", "no_answer"] as const)("fr_006 shows the busy message and 'Try again' for a %s reply, then the entries", async (kind) => {
    const getTimeline = vi
      .fn<TimelineClient["getTimeline"]>()
      .mockRejectedValueOnce(new RecordsProblem(kind))
      .mockResolvedValue(pageOf([entryOf({ id: "c-1", subject: "After retry" })]));
    render(<Timeline client={{ getTimeline }} subject={SUBJECT} />);
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("The hub is busy right now and can't show this history. Try again in a minute.");
    expect(screen.queryAllByTestId("timeline-entry")).toHaveLength(0); // no partial list shown as complete
    expect(screen.queryByText("No interactions yet.")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await screen.findByRole("link", { name: "After retry" });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("fr_006 keeps the entries already shown and says so when a later page fails, then loads it on 'Try again'", async () => {
    const getTimeline = vi
      .fn<TimelineClient["getTimeline"]>()
      .mockResolvedValueOnce(pageOf([entryOf({ id: "c-1", subject: "First page" })], "cursor-2"))
      .mockRejectedValueOnce(new RecordsProblem("unavailable"))
      .mockResolvedValue(pageOf([entryOf({ id: "c-2", subject: "Second page" })]));
    render(<Timeline client={{ getTimeline }} subject={SUBJECT} />);
    await screen.findByRole("link", { name: "First page" });
    fireEvent.click(screen.getByRole("button", { name: "Show more" }));
    await screen.findByRole("alert");
    expect(screen.getByRole("link", { name: "First page" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await screen.findByRole("link", { name: "Second page" });
    expect(screen.getAllByTestId("timeline-entry")).toHaveLength(2);
  });

  it("fr_006 starts again from the first page when the subject changes, so entries of one timeline never show under another", async () => {
    const { client } = clientOf({ first: pageOf([entryOf({ id: "c-1", subject: "Of the first person" })]) });
    const view = render(<Timeline client={client} subject={SUBJECT} />);
    await screen.findByRole("link", { name: "Of the first person" });
    const other = clientOf({ first: pageOf([entryOf({ id: "c-9", subject: "Of the other person" })]) });
    view.rerender(<Timeline client={other.client} subject={{ ...SUBJECT, recordId: "00000000-0000-4000-8000-0000000000a2" }} />);
    await screen.findByRole("link", { name: "Of the other person" });
    expect(screen.queryByRole("link", { name: "Of the first person" })).toBeNull();
  });

  it("nfr_002 'Show more' stays, marked disabled and keeping focus, while the next page loads (WCAG 2.4.3)", async () => {
    let release: (page: TimelinePageView) => void = () => {};
    const getTimeline = vi
      .fn<TimelineClient["getTimeline"]>()
      .mockResolvedValueOnce(pageOf([entryOf({ id: "c-1", subject: "First page" })], "cursor-2"))
      .mockImplementationOnce(() => new Promise((resolve) => { release = resolve; }));
    render(<Timeline client={{ getTimeline }} subject={SUBJECT} />);
    const more = await screen.findByRole("button", { name: "Show more" });
    more.focus();
    fireEvent.click(more);
    expect(screen.getByRole("button", { name: "Show more" })).toBe(more);
    expect(more.getAttribute("aria-disabled")).toBe("true");
    expect(document.activeElement).toBe(more);
    // A second press while loading asks nothing more.
    fireEvent.click(more);
    expect(getTimeline).toHaveBeenCalledTimes(2);
    release(pageOf([entryOf({ id: "c-2", subject: "Second page" })], "cursor-3"));
    await screen.findByRole("link", { name: "Second page" });
    expect(more.getAttribute("aria-disabled")).toBeNull();
    expect(document.activeElement).toBe(more);
  });

  it("nfr_002 when loading more fails again, focus moves to the new 'Try again' button (WCAG 2.4.3)", async () => {
    const getTimeline = vi
      .fn<TimelineClient["getTimeline"]>()
      .mockResolvedValueOnce(pageOf([entryOf({ id: "c-1", subject: "First page" })], "cursor-2"))
      .mockRejectedValue(new RecordsProblem("unavailable"));
    render(<Timeline client={{ getTimeline }} subject={SUBJECT} />);
    fireEvent.click(await screen.findByRole("button", { name: "Show more" }));
    const first = await screen.findByRole("button", { name: "Try again" });
    first.focus();
    // Pressing it takes the error away while the page loads, so the focus is lost until the new error arrives.
    fireEvent.click(first);
    await waitFor(() => expect(getTimeline).toHaveBeenCalledTimes(3));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Try again" })));
  });

  async function pressShowMore() {
    const more = screen.getByRole("button", { name: "Show more" });
    more.focus();
    fireEvent.click(more);
  }

  it("nfr_002 when the last page takes 'Show more' away, focus moves to the last entry (WCAG 2.4.3)", async () => {
    const { client } = clientOf({
      first: pageOf([entryOf({ id: "c-1", subject: "First page" })], "cursor-2"),
      "cursor-2": pageOf([entryOf({ id: "c-2", subject: "Second page" })]),
    });
    await showTimeline(client);
    await pressShowMore();
    await screen.findByRole("link", { name: "Second page" });
    await waitFor(() => expect(document.activeElement).toBe(entryNamed("Second page")));
  });

  it("nfr_002 a last page that leaves nothing to show still keeps focus on the timeline", async () => {
    const { client } = clientOf({ first: pageOf([], "cursor-2"), "cursor-2": pageOf([]) });
    await showTimeline(client);
    await pressShowMore();
    await screen.findByText("No interactions yet.");
    await waitFor(() => expect(document.activeElement).toBe(screen.getByTestId("timeline")));
  });

  it("fr_008 says when an organisation's history covers only the first 300 people", async () => {
    const { client } = clientOf({ first: pageOf([entryOf({ id: "c-1", subject: "One" })], undefined, false) });
    await showTimeline(client);
    expect(screen.getByText("This history covers the first 300 people in this organisation and its units.")).toBeTruthy();
  });

  it("fr_028 never uses the word 'scope' in anything it shows", async () => {
    const { client } = clientOf({ first: pageOf([entryOf({ id: "c-1", subject: "One", summary: "A summary." })], "cursor-2") });
    const view = render(<Timeline client={client} subject={SUBJECT} getMyAccess={CAN_CREATE} />);
    await screen.findByRole("link", { name: "One" });
    expect(view.container.textContent).not.toMatch(/scope/i);
    cleanup();
    const failing: TimelineClient = { getTimeline: async () => { throw new RecordsProblem("not_allowed"); } };
    const failed = render(<Timeline client={failing} subject={SUBJECT} />);
    await screen.findByRole("alert");
    expect(failed.container.textContent).not.toMatch(/scope/i);
  });
});
