// @vitest-environment jsdom
// F-016 T030 (TS-18 follow-up part; FR-025, FS-INT-03, FS-ACC-01): the places a later feature fills.
// - On an interaction's page, "Add commitment", "Add issue" and "Add risk" are shown only when a feature has filled the
//   place AND the door lists it for this user (F-006's create right, never a role named here).
// - Choosing a filled place hands that feature the interaction and each of its people with their roles.
// - On a timeline, "Log an interaction" opens the form with the person on it, and "New commitment" and "Save an email"
//   are shown only when a feature has filled them and the user may create that kind of record.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { InteractionClient, InteractionView } from "../../apps/web/src/features/interactions/interaction-client";
import { InteractionSessionProvider } from "../../apps/web/src/features/interactions/interaction-session";
import { InteractionRecordPage } from "../../apps/web/src/features/interactions/InteractionRecordPage";
import { registerInteractionPages } from "../../apps/web/src/features/interactions/interaction-registrations";
import { Timeline } from "../../apps/web/src/shared/timeline/Timeline";
import { registerFollowUpPlace, registerTimelineQuickAction } from "../../apps/web/src/shared/timeline/timeline-place";
import type { TimelineClient } from "../../apps/web/src/shared/timeline/timeline-client";

const removers: Array<() => void> = [];
afterEach(() => {
  cleanup();
  while (removers.length > 0) removers.pop()!();
  window.history.pushState({}, "", "/");
});

const VIEW: InteractionView = {
  id: "5eed0003-0000-4000-8000-000000000042", version: "W/\"7\"", type: { code: "meeting", name: "Meeting", retired: false },
  occurredAt: "2026-12-01T01:00:00.000Z", subject: "Planning update", status: "confirmed", owner: { id: "me", displayName: "Signed In" },
  sensitivity: "general", removal: null,
  fields: { summary: "A short summary.", notes: null, decisions: null, outcomes: null, stakeholderViews: null }, maskedFields: [],
  topics: [],
  people: [
    {
      id: "5eed0002-0000-4000-8000-000000000001", displayName: "Alex Example", organisationName: "Energy Policy Branch",
      roles: [{ id: "r-1", name: "Policy setter", retired: false }, { id: "r-2", name: "Advisor", retired: false }],
      links: [{ linkId: "l-1", roleId: "r-1" }, { linkId: "l-2", roleId: "r-2" }],
    },
    {
      id: "5eed0002-0000-4000-8000-000000000002", displayName: "Sam Client", organisationName: null,
      roles: [{ id: "r-3", name: "Client lead", retired: false }], links: [{ linkId: "l-3", roleId: "r-3" }],
    },
  ],
  source: null, allowedActions: ["view", "edit"],
  interactionActions: { mayEdit: false, mayConfirm: false, maySoftDelete: false, mayArchive: false, mayRestore: false, followUpPlaces: [] },
};

function showPage(followUpPlaces: InteractionView["interactionActions"]["followUpPlaces"]) {
  const view = { ...VIEW, interactionActions: { ...VIEW.interactionActions, followUpPlaces } };
  const client = { getInteraction: vi.fn(async () => view), getTimeline: vi.fn() } as unknown as InteractionClient;
  render(<InteractionSessionProvider client={client}><InteractionRecordPage id={VIEW.id} /></InteractionSessionProvider>);
  return screen.findByRole("heading", { name: "Planning update" });
}

describe("the three places on an interaction's page (FR-025)", () => {
  it("fr_025 shows none of them when no feature has filled any place, even if the door lists them", async () => {
    await showPage(["add-commitment", "add-issue", "add-risk"]);
    for (const label of ["Add commitment", "Add issue", "Add risk"]) expect(screen.queryByRole("button", { name: label })).toBeNull();
  });

  it("fr_025 shows a place that is filled and listed, and not one that is filled but not listed or listed but not filled", async () => {
    removers.push(registerFollowUpPlace({ place: "add-commitment", run: () => undefined }));
    removers.push(registerFollowUpPlace({ place: "add-risk", run: () => undefined }));
    await showPage(["add-commitment", "add-issue"]);
    expect(screen.getByRole("button", { name: "Add commitment" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Add risk" })).toBeNull(); // filled, but this user may not create a risk
    expect(screen.queryByRole("button", { name: "Add issue" })).toBeNull(); // listed, but no feature has filled it
  });

  it("fr_025 hands the filling feature the interaction and each person with their roles", async () => {
    const run = vi.fn();
    removers.push(registerFollowUpPlace({ place: "add-commitment", run }));
    await showPage(["add-commitment"]);
    fireEvent.click(screen.getByRole("button", { name: "Add commitment" }));
    expect(run).toHaveBeenCalledTimes(1);
    expect(run).toHaveBeenCalledWith({
      interactionId: VIEW.id,
      people: [
        { personId: "5eed0002-0000-4000-8000-000000000001", displayName: "Alex Example", roles: [{ roleId: "r-1", roleName: "Policy setter" }, { roleId: "r-2", roleName: "Advisor" }] },
        { personId: "5eed0002-0000-4000-8000-000000000002", displayName: "Sam Client", roles: [{ roleId: "r-3", roleName: "Client lead" }] },
      ],
    });
  });

  it("fr_025 a place that was taken away is no longer shown", async () => {
    registerFollowUpPlace({ place: "add-issue", run: () => undefined })();
    await showPage(["add-issue"]);
    expect(screen.queryByRole("button", { name: "Add issue" })).toBeNull();
  });

  it("nfr_ux_10 the places are reached by keyboard as plain buttons", async () => {
    removers.push(registerFollowUpPlace({ place: "add-issue", run: () => undefined }));
    await showPage(["add-issue"]);
    const button = screen.getByRole("button", { name: "Add issue" });
    button.focus();
    expect(document.activeElement).toBe(button);
    expect(button.tagName).toBe("BUTTON");
  });
});

// ----- the timeline's places -----

const SUBJECT = { recordType: "person", recordId: "00000000-0000-4000-8000-0000000000a1" } as const;
const ENTRY = {
  kind: "interaction", id: "i-1", group: "history" as const, systemEntry: false, date: "2026-11-27T02:00:00Z", hasTime: false, subject: "An earlier meeting",
  status: { word: "Confirmed", tone: "steady" }, people: [], summary: null, source: null, path: "/interactions/i-1",
};
const clientOf = (entries: unknown[]): TimelineClient => ({ getTimeline: vi.fn(async () => ({ entries, pageSize: 25, rollUpComplete: true })) }) as unknown as TimelineClient;
const mayCreate = async () => ({ actions: { business: ["create", "view"] } });
const mayOnlyView = async () => ({ actions: { business: ["view"] } });

async function showTimeline(entries: unknown[], getMyAccess = mayCreate) {
  render(<Timeline client={clientOf(entries)} subject={SUBJECT} getMyAccess={getMyAccess} />);
  await waitFor(() => expect(screen.queryByText("Loading the history…")).toBeNull());
}

describe("the timeline's places (FR-025)", () => {
  it("fr_025 'Log an interaction' opens the form with this person on it", async () => {
    removers.push(registerInteractionPages());
    await showTimeline([ENTRY]);
    fireEvent.click(await screen.findByRole("button", { name: "Log an interaction" }));
    expect(`${window.location.pathname}${window.location.search}`).toBe(`/interactions/new?person=${SUBJECT.recordId}`);
  });

  it("fr_025 'New commitment' and 'Save an email' are shown when filled, beside 'Log an interaction', and not before", async () => {
    removers.push(registerTimelineQuickAction({ key: "log-an-interaction", label: "Log an interaction", kindClass: "business", run: () => undefined }));
    await showTimeline([ENTRY]);
    await screen.findByRole("button", { name: "Log an interaction" });
    expect(screen.queryByRole("button", { name: "New commitment" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Save an email" })).toBeNull();
    cleanup();

    const newCommitment = vi.fn();
    removers.push(registerTimelineQuickAction({ key: "new-commitment", label: "New commitment", kindClass: "business", run: newCommitment }));
    removers.push(registerTimelineQuickAction({ key: "save-an-email", label: "Save an email", kindClass: "business", run: () => undefined }));
    await showTimeline([ENTRY]);
    fireEvent.click(await screen.findByRole("button", { name: "New commitment" }));
    expect(newCommitment).toHaveBeenCalledWith(SUBJECT);
    expect(screen.getByRole("button", { name: "Save an email" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Log an interaction" })).toBeTruthy();
  });

  it("fr_025 an empty timeline keeps its one sentence and 'Log one', and adds the other filled places by name", async () => {
    removers.push(registerTimelineQuickAction({ key: "log-an-interaction", label: "Log an interaction", kindClass: "business", run: () => undefined }));
    removers.push(registerTimelineQuickAction({ key: "new-commitment", label: "New commitment", kindClass: "business", run: () => undefined }));
    await showTimeline([]);
    expect(screen.getByText("No interactions yet.")).toBeTruthy();
    await screen.findByRole("button", { name: "Log one" });
    expect(screen.getByRole("button", { name: "New commitment" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Log an interaction" })).toBeNull();
  });

  it("fr_025 'Log one' logs an interaction even when another feature filled its place first", async () => {
    const newCommitment = vi.fn();
    const logInteraction = vi.fn();
    removers.push(registerTimelineQuickAction({ key: "new-commitment", label: "New commitment", kindClass: "business", run: newCommitment }));
    removers.push(registerTimelineQuickAction({ key: "log-an-interaction", label: "Log an interaction", kindClass: "business", run: logInteraction }));
    await showTimeline([]);
    fireEvent.click(await screen.findByRole("button", { name: "Log one" }));
    expect(logInteraction).toHaveBeenCalledWith(SUBJECT);
    expect(newCommitment).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "New commitment" })).toBeTruthy();
  });

  it("fs_acc_01 a user who may not create that kind of record is shown none of the places", async () => {
    removers.push(registerTimelineQuickAction({ key: "log-an-interaction", label: "Log an interaction", kindClass: "business", run: () => undefined }));
    removers.push(registerTimelineQuickAction({ key: "new-commitment", label: "New commitment", kindClass: "business", run: () => undefined }));
    await showTimeline([ENTRY], mayOnlyView);
    expect(screen.getByRole("heading", { name: "History" })).toBeTruthy();
    expect(within(screen.getByTestId("timeline")).queryAllByRole("button")).toHaveLength(0);
  });
});
