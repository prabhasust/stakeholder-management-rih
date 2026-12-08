// @vitest-environment jsdom
// T026 (TS-09 web part, TS-33 filter part; FR-012, NFR-UX-01, NFR-002): the filter controls of the timeline block, with the
// client stubbed.
// - With a client that gives choices, the block shows a labelled control for each filter, offering only those choices.
// - Choosing a value asks again with that filter, says the filters in words above the entries, and offers "Clear all filters".
// - Clearing asks again with no filter. Filter state lives in memory only: the address does not change (TB-W6, T-12).
// - With a client that gives no choices, no control is shown and the timeline is as before.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { formatDate } from "../../apps/web/src/shared/format/date-time";
import { Timeline } from "../../apps/web/src/shared/timeline/Timeline";
import type { FilterChoices, TimelineClient, TimelineQuery } from "../../apps/web/src/shared/timeline/timeline-client";

afterEach(cleanup);

const SUBJECT = { recordType: "person", recordId: "00000000-0000-4000-8000-0000000000a1" } as const;
const CHOICES: FilterChoices = {
  types: [{ code: "meeting", name: "Meeting", retired: false }, { code: "fax", name: "Fax", retired: true }],
  roles: [{ id: "r-1", name: "Regulator", retired: false }, null],
  topics: [{ id: "t-1", name: "Gas transition", retired: false }],
  people: [{ id: "p-1", displayName: "Alex Example" }],
  owners: [{ id: "o-1", displayName: "Signed In" }],
  complete: true,
};
const PAGE = { entries: [], pageSize: 25, rollUpComplete: true };

function clientOf(choices: FilterChoices | Error | undefined) {
  const queries: TimelineQuery[] = [];
  const client: TimelineClient = {
    getTimeline: vi.fn(async (query: TimelineQuery) => { queries.push(query); return PAGE; }),
    ...(choices === undefined ? {} : { getFilterChoices: vi.fn(async () => { if (choices instanceof Error) throw choices; return choices; }) }),
  };
  return { client, queries };
}

describe("the timeline's filter controls", () => {
  it("fr_012 shows a labelled control for each filter, offering the door's choices and nothing else", async () => {
    const { client } = clientOf(CHOICES);
    render(<Timeline client={client} subject={SUBJECT} />);
    const type = await screen.findByLabelText("Type");
    expect(within(type).getAllByRole("option").map((option) => option.textContent)).toEqual(["Any type", "Meeting", "Fax (retired)"]);
    // A reference the register could not resolve (null) is not offered.
    expect(within(screen.getByLabelText("Role")).getAllByRole("option").map((option) => option.textContent)).toEqual(["Any role", "Regulator"]);
    for (const label of ["Topic", "Person", "Owner", "From", "To", "Keyword"]) expect(screen.getByLabelText(label)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Clear all filters" })).toBeNull();
  });

  it("fr_012 choosing a value asks again with it, says so in words, and Clear all filters asks again with none", async () => {
    const { client, queries } = clientOf(CHOICES);
    render(<Timeline client={client} subject={SUBJECT} />);
    fireEvent.change(await screen.findByLabelText("Type"), { target: { value: "meeting" } });
    fireEvent.change(screen.getByLabelText("Role"), { target: { value: "r-1" } });
    await waitFor(() => expect(queries.at(-1)?.filters).toEqual({ type: "meeting", role: "r-1" }));
    expect(screen.getByTestId("timeline-filters").textContent).toContain("Showing meetings with Regulator");

    fireEvent.click(screen.getByRole("button", { name: "Clear all filters" }));
    await waitFor(() => expect(queries.at(-1)?.filters ?? {}).toEqual({}));
    expect(screen.queryByTestId("timeline-filters")).toBeNull();
    expect((screen.getByLabelText("Type") as HTMLSelectElement).value).toBe("");
  });

  it("fr_012 dates and the keyword are sent as chosen, and said in words with the dates as the hub writes them", async () => {
    const { client, queries } = clientOf(CHOICES);
    render(<Timeline client={client} subject={SUBJECT} />);
    fireEvent.change(await screen.findByLabelText("From"), { target: { value: "2026-06-01" } });
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2026-11-30" } });
    fireEvent.change(screen.getByLabelText("Keyword"), { target: { value: "gas" } });
    fireEvent.keyDown(screen.getByLabelText("Keyword"), { key: "Enter" });
    await waitFor(() => expect(queries.at(-1)?.filters).toEqual({ from: "2026-06-01", to: "2026-11-30", q: "gas" }));
    const words = screen.getByTestId("timeline-filters").textContent ?? "";
    // The dates are written as the hub writes every date (formatDate), whatever the platform's short month is.
    expect(words).toContain(`from ${formatDate("2026-06-01T02:00:00Z")} to ${formatDate("2026-11-30T02:00:00Z")}`);
    expect(words).toContain("gas");
  });

  it("fr_012 keeps the filters out of the address", async () => {
    const { client } = clientOf(CHOICES);
    window.history.replaceState({}, "", "/stakeholders/people/x");
    render(<Timeline client={client} subject={SUBJECT} />);
    fireEvent.change(await screen.findByLabelText("Type"), { target: { value: "meeting" } });
    expect(window.location.search).toBe("");
    expect(window.location.pathname).toBe("/stakeholders/people/x");
  });

  it("fr_012 a filter with no match says so, not that there are no interactions (T056)", async () => {
    const { client } = clientOf(CHOICES);
    render(<Timeline client={client} subject={SUBJECT} />);
    await screen.findByText("No interactions yet.");
    fireEvent.change(await screen.findByLabelText("Type"), { target: { value: "meeting" } });
    expect(await screen.findByText("No interactions match these filters.")).toBeTruthy();
    expect(screen.queryByText("No interactions yet.")).toBeNull();
    expect(screen.queryByRole("button", { name: "Log one" })).toBeNull();
    expect(screen.getByRole("button", { name: "Clear all filters" })).toBeTruthy();
  });

  it("fr_006 filter choices that could not be got are said so, and can be asked for again (T056)", async () => {
    const getFilterChoices = vi.fn<() => Promise<FilterChoices>>().mockRejectedValueOnce(new Error("down")).mockResolvedValue(CHOICES);
    render(<Timeline client={{ getTimeline: vi.fn(async () => PAGE), getFilterChoices }} subject={SUBJECT} />);
    expect(await screen.findByText("The filters could not be loaded right now.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByLabelText("Type")).toBeTruthy();
    expect(screen.queryByText("The filters could not be loaded right now.")).toBeNull();
  });

  it("fr_012 says that not every choice is listed when the door says its lists are not complete", async () => {
    render(<Timeline client={clientOf({ ...CHOICES, complete: false }).client} subject={SUBJECT} />);
    expect(await screen.findByText("These filter lists do not show every choice.")).toBeTruthy();
  });

  it("fr_012 says nothing of the kind when the lists are complete", async () => {
    render(<Timeline client={clientOf(CHOICES).client} subject={SUBJECT} />);
    await screen.findByLabelText("Type");
    expect(screen.queryByText("These filter lists do not show every choice.")).toBeNull();
  });

  it("fr_012 shows no controls when the client gives no choices, and the timeline still shows", async () => {
    const { client } = clientOf(undefined);
    render(<Timeline client={client} subject={SUBJECT} />);
    await screen.findByText("No interactions yet.");
    expect(screen.queryByLabelText("Type")).toBeNull();
  });

  it("fr_012 shows no controls when the choices could not be got, and the timeline still shows", async () => {
    const { client } = clientOf(new Error("down"));
    render(<Timeline client={client} subject={SUBJECT} />);
    await screen.findByText("No interactions yet.");
    expect(screen.queryByLabelText("Type")).toBeNull();
  });
});
