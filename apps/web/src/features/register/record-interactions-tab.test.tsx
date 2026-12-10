// @vitest-environment jsdom
// F-016 pr feedback 6 (design-system.md 12.1): the person and organisation pages hold the history on an "Interactions"
// tab and nowhere under "Summary"; each page offers "Log interaction" once, in its header; and a person's "Last contact"
// is the latest confirmed interaction of the history the page already reads, with no read of its own.
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { registerRecordPageSlots } from "../../shared/records/record-page-slots";
import type { RecordsClient } from "../../shared/records/records-client";
import { RecordsSessionProvider } from "../../shared/records/records-context";
import { Timeline } from "../../shared/timeline/Timeline";
import { registerTimelineQuickAction } from "../../shared/timeline/timeline-place";
import type { TimelineClient, TimelineEntryView } from "../../shared/timeline/timeline-client";
import { OrganisationRecordContent } from "./OrganisationRecordPage";
import { PersonRecordContent } from "./PersonRecordPage";
import type { OrganisationRecordView, PersonRecordView, RegisterClient } from "./register-client";
import { RegisterSessionProvider } from "./register-session";

const trust = { whoCanSee: "People in the first team area can see this.", source: "manual", sourceLink: null, checked: "person", unverified: false, aiSuggestedFields: [] };

const PERSON = {
  id: "p1", version: "1", displayName: "Adele Garrick", organisation: null, sensitivity: "general", archived: false, unverified: false,
  maskedFields: [], trust, details: { familyName: "Garrick", personType: "external", personStatus: "active" }, rolesSeen: [],
  linked: { commitments: [], issues: [], risks: [], documents: [] }, owners: { primary: null, secondary: [], ended: [] }, allowedActions: ["read"],
  registerActions: { mayArchive: false, mayConfirm: false, mayChangePrimaryOwner: false, mayChangeSecondaryOwners: false },
} as unknown as PersonRecordView;

const ORGANISATION = {
  id: "o1", version: "1", displayName: "Test Office", sensitivity: "general", archived: false, unverified: false, maskedFields: [], trust,
  details: { name: "Test Office", group: null, parent: null, organisationType: null, organisationStatus: null, earlierName: null, nameChangedOn: null },
  lastContact: null, rollUpComplete: true, linked: { commitments: [], issues: [], risks: [], documents: [] },
  owners: { primary: null, secondary: [], ended: [] }, allowedActions: ["read"],
  registerActions: { mayArchive: false, mayConfirm: false, mayMove: false, mayChangePrimaryOwner: false, mayChangeSecondaryOwners: false },
} as unknown as OrganisationRecordView;

const entryOf = (id: string, extra: Partial<TimelineEntryView>): TimelineEntryView => ({
  kind: "interaction", id, group: "history", systemEntry: false, date: "2026-11-27T02:00:00Z", hasTime: false, subject: `Subject ${id}`,
  status: { word: "Confirmed", tone: "steady" }, people: [], summary: null, source: null, path: `/interactions/${id}`, ...extra,
});

const removers: Array<() => void> = [];
const getTimeline = vi.fn();
let history: { entries: TimelineEntryView[]; nextCursor?: string } = { entries: [] };

beforeEach(() => {
  getTimeline.mockReset();
  getTimeline.mockImplementation(async () => ({ ...history, pageSize: 25, rollUpComplete: true }));
  const client = { getTimeline } as unknown as TimelineClient;
  for (const table of ["person", "organisation"] as const) {
    removers.push(registerRecordPageSlots(table, { timeline: (record) => <Timeline client={client} subject={{ recordType: table, recordId: record.id }} /> }));
  }
  removers.push(registerTimelineQuickAction({ key: "log-an-interaction", label: "Log an interaction", kindClass: "business", run: () => {} }));
});
afterEach(() => {
  cleanup();
  while (removers.length > 0) removers.pop()!();
});

const getMyAccess = async () => ({ actions: { business: ["create", "view"] } });
const records = { getMyAccess } as unknown as RecordsClient;
const never = () => new Promise(() => {});
const register = { getOrganisationTree: never, listOrganisationPeople: never } as unknown as RegisterClient;

async function show(page: ReactNode) {
  render(
    <RecordsSessionProvider session={{ client: records, userId: "u1" }}>
      <RegisterSessionProvider client={register} user={{ id: "u1", displayName: "Test User" }}>{page}</RegisterSessionProvider>
    </RecordsSessionProvider>,
  );
  await act(async () => {});
}

const tabNames = () => screen.getAllByRole("tab").map((tab) => tab.textContent);
const lastContact = () => within(screen.getByTestId("key-facts")).getByText("Last contact:").nextElementSibling?.textContent;

describe.each([
  ["person", () => <PersonRecordContent person={PERSON} />, ["Summary", "Commitments", "Interactions", "Details", "Roles seen"]],
  ["organisation", () => <OrganisationRecordContent organisation={ORGANISATION} />, ["Summary", "Commitments", "Interactions"]],
] as const)("the %s page", (_kind, page, tabs) => {
  it("fr_005 holds the history on the Interactions tab, not under Summary", async () => {
    history = { entries: [entryOf("a", {})] };
    await show(page());
    expect(tabNames()).toEqual(tabs);
    expect(screen.queryByRole("link", { name: "Subject a" })).toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Interactions" }));
    expect(screen.getAllByRole("link", { name: "Subject a" }).length).toBeGreaterThan(0);
  });

  it("fr_025 offers logging once, as the header's primary action", async () => {
    history = { entries: [] };
    await show(page());
    fireEvent.click(screen.getByRole("tab", { name: "Interactions" }));
    const offered = screen.getAllByRole("button", { name: /^log/i });
    expect(offered.map((button) => button.textContent)).toEqual(["Log interaction"]);
    expect(screen.getByTestId("header-band").contains(offered[0])).toBe(true);
  });
});

describe("a person's Last contact", () => {
  it("is the latest confirmed past interaction of the history, which is read once", async () => {
    history = { entries: [
      entryOf("next", { group: "upcoming", date: "2026-12-20T02:00:00Z" }),
      entryOf("draft", { status: { word: "Draft", tone: "steady" }, date: "2026-11-30T02:00:00Z" }),
      entryOf("a", { date: "2026-11-27T02:00:00Z" }),
      entryOf("b", { date: "2026-10-01T02:00:00Z" }),
    ] };
    await show(<PersonRecordContent person={PERSON} />);
    expect(lastContact()).toBe("27 Nov 2026");
    expect(getTimeline).toHaveBeenCalledTimes(1);
  });

  it("says None yet only when the whole history holds no confirmed interaction", async () => {
    history = { entries: [] };
    await show(<PersonRecordContent person={PERSON} />);
    expect(lastContact()).toBe("None yet");
  });

  it("claims nothing while older pages could still hold one", async () => {
    history = { entries: [entryOf("draft", { status: { word: "Draft", tone: "steady" } })], nextCursor: "more" };
    await show(<PersonRecordContent person={PERSON} />);
    expect(lastContact()).toBe("");
  });

  it("claims nothing when the history could not be read", async () => {
    getTimeline.mockRejectedValue(new Error("down"));
    await show(<PersonRecordContent person={PERSON} />);
    expect(lastContact()).toBe("");
  });
});
