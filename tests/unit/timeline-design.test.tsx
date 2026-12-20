// @vitest-environment jsdom
// F-016 pr feedback 6 (design-system.md 12.1; FR-002, FR-025): what the timeline block shows so that it matches the
// design. A two-line summary on each entry with no button to open it; the interaction type's icon as the node on the
// line; no logging action of its own (the record header holds it); one entry selected, tinted, with the "Selected
// interaction" panel beside the history. Synthetic text only.
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { interactionTypeIcon } from "../../apps/web/src/features/interactions/interaction-icon";
import { registerEntryKindDisplay } from "../../apps/web/src/shared/timeline/entry-kind-display";
import { Timeline } from "../../apps/web/src/shared/timeline/Timeline";
import { registerTimelineQuickAction } from "../../apps/web/src/shared/timeline/timeline-place";
import type { TimelineClient, TimelineEntryView } from "../../apps/web/src/shared/timeline/timeline-client";

const SUBJECT = { recordType: "person", recordId: "00000000-0000-4000-8000-0000000000a1" } as const;
const CAN_CREATE = async () => ({ actions: { business: ["create", "view"] } });

const removers: Array<() => void> = [];
beforeEach(() => {
  removers.push(registerEntryKindDisplay("interaction", { icon: "interactions", iconOfType: interactionTypeIcon, kindWord: "Interaction" }));
});
afterEach(() => {
  cleanup();
  while (removers.length > 0) removers.pop()!();
});

const person = (name: string, role: string) => ({ id: name, displayName: name, organisationName: "Synthetic Office", roles: [{ id: role, name: role, retired: false }] });

function entryOf(id: string, typeCode: string, extra: Partial<TimelineEntryView> = {}): TimelineEntryView {
  return {
    kind: "interaction", id, group: "history", systemEntry: false, date: "2026-11-27T02:00:00Z", hasTime: true,
    type: { code: typeCode, name: typeCode, retired: false }, subject: `Subject ${id}`, status: { word: "Confirmed", tone: "steady" },
    people: [person(`Person ${id}`, "Advisor")], summary: `Summary of ${id}.`, source: null, path: `/interactions/${id}`, ...extra,
  };
}

async function show(shown: TimelineEntryView[]) {
  const client: TimelineClient = { getTimeline: vi.fn(async () => ({ entries: shown, pageSize: 25, rollUpComplete: true })) };
  render(<Timeline client={client} subject={SUBJECT} getMyAccess={CAN_CREATE} heading="Interaction history" />);
  await waitFor(() => expect(screen.queryByText("Loading the history…")).toBeNull());
  // Lets the answer about the user's actions arrive.
  await act(async () => {});
}

const entries = () => screen.getAllByTestId("timeline-entry");
const panel = () => screen.getByTestId("selected-item");

describe("the summary (design-system.md 12.1)", () => {
  it("fr_002 is on each entry, with no button to open it, and absent when the user may not see it", async () => {
    await show([entryOf("a", "meeting"), entryOf("b", "meeting", { summary: null })]);
    expect(within(entries()[0]).getByTestId("entry-summary").textContent).toBe("Summary of a.");
    expect(screen.queryByRole("button", { name: /show summary|hide summary/i })).toBeNull();
    expect(within(entries()[1]).queryByTestId("entry-summary")).toBeNull();
  });
});

describe("the node on the line (design-system.md 12.1)", () => {
  it.each([["meeting", "people"], ["email", "email"], ["call", "phone"], ["briefing", "briefings"], ["workshop", "workshop"], ["informal", "interactions"], ["a-new-type", "interactions"]])(
    "fr_002 a %s shows the %s icon", async (code, icon) => {
      await show([entryOf("a", code)]);
      expect(entries()[0].querySelector(".timeline-node [data-icon]")?.getAttribute("data-icon")).toBe(icon);
    },
  );
});

describe("logging (design-system.md 12.1)", () => {
  it("fr_025 the block offers no logging action of its own, with entries or without", async () => {
    removers.push(registerTimelineQuickAction({ key: "log-an-interaction", label: "Log an interaction", kindClass: "business", run: () => {} }));
    await show([entryOf("a", "meeting")]);
    expect(screen.queryByRole("button", { name: /^log/i })).toBeNull();
    cleanup();
    await show([]);
    expect(screen.getByText("No interactions yet.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^log/i })).toBeNull();
  });
});

describe("the selected interaction (design-system.md 12.1)", () => {
  it("fr_002 starts on the newest past entry, tinted, with its date, title, people and roles", async () => {
    await show([entryOf("later", "meeting", { group: "upcoming" }), entryOf("a", "meeting"), entryOf("b", "email")]);
    expect(entries().map((shown) => shown.getAttribute("data-selected"))).toEqual(["false", "true", "false"]);
    expect(within(panel()).getByRole("heading", { name: "Selected interaction" })).toBeTruthy();
    expect(within(panel()).getByText("Subject a")).toBeTruthy();
    expect(within(panel()).getByRole("link", { name: "Open interaction" }).getAttribute("href")).toBe("/interactions/a");
    expect(panel().textContent).toContain("27 Nov 2026");
    const table = within(panel()).getByRole("table", { name: "Participants and roles" });
    expect(within(table).getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual(["Participant", "Organisation", "Role in this interaction"]);
    expect(within(table).getAllByRole("row")[1].textContent).toBe("Person aSynthetic OfficeAdvisor");
    expect(panel().textContent).toContain("Roles apply to this interaction.");
  });

  it("fr_002 moves with the Details button, which says which entry is chosen", async () => {
    await show([entryOf("a", "meeting"), entryOf("b", "email")]);
    const details = (id: string) => screen.getByRole("button", { name: `Details of Subject ${id}` });
    fireEvent.click(details("b"));
    expect(details("b").getAttribute("aria-pressed")).toBe("true");
    expect(details("a").getAttribute("aria-pressed")).toBe("false");
    expect(within(panel()).getByText("Subject b")).toBeTruthy();
  });

  it("fr_010 shows no table, count or placeholder when the door returned no people", async () => {
    await show([entryOf("a", "meeting", { people: [] })]);
    expect(within(panel()).queryByRole("table")).toBeNull();
    expect(panel().textContent).not.toMatch(/hidden|\bothers?\b|\+\s?\d/i);
  });

  it("fr_006 has no panel when there is nothing to select", async () => {
    await show([]);
    expect(screen.queryByTestId("selected-item")).toBeNull();
  });

  it("fr_025 puts what a kind adds in the entry's footer, such as 'Open source'", async () => {
    removers.push(registerEntryKindDisplay("interaction", { icon: "interactions", footer: (shown) => <button type="button">{`Open source ${shown.id}`}</button> }));
    await show([entryOf("a", "meeting")]);
    expect(within(entries()[0]).getByRole("button", { name: "Open source a" })).toBeTruthy();
  });
});
