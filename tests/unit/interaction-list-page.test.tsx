// @vitest-environment jsdom
// The Interactions page as a list (owner, 16 Dec 2026; DEC-F016-12 decided by the owner): the interactions the user may
// open, read through the shared records door as the signed-in user, so the access rules, masking and the removed rule
// (F-016 FR-035) apply as on Home. The client is stubbed.
// - Every user who may open the item sees the list, newest first; nobody sees the "not ready yet" words any more.
// - Each row links to the interaction's page and says its type, its date, "Draft" for a draft and "Upcoming" when it
//   is still ahead.
// - Type and status filter through the list door; a keyword uses the search door, which takes no filter or sort, so
//   the filters step aside while searching.
// - An empty list says so, and offers "Log an interaction" only to a user who may create.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { InteractionsHomePage } from "../../apps/web/src/features/interactions/InteractionsHomePage";
import type { InteractionClient } from "../../apps/web/src/features/interactions/interaction-client";
import { InteractionSessionProvider } from "../../apps/web/src/features/interactions/interaction-session";
import type { RecordView, RecordsClient } from "../../apps/web/src/shared/records/records-client";
import { RecordsSessionProvider } from "../../apps/web/src/shared/records/records-context";

afterEach(cleanup);

const NOW = Date.now();
const DAY = 24 * 60 * 60 * 1000;

function interaction(id: string, subject: string, daysFromNow: number, status: "draft" | "confirmed", type = "meeting"): RecordView {
  return {
    id, table: "interaction", version: "W/\"1\"", displayName: subject, state: "active", sensitivity: "general",
    fields: { subject, occurredAt: new Date(NOW + daysFromNow * DAY).toISOString(), status, interactionType: type },
    maskedFields: [], allowedActions: ["view"], trust: {} as RecordView["trust"],
    referenceNames: { interactionType: { name: type === "meeting" ? "Meeting" : "Call", retired: false } },
  };
}

const ROWS = [
  interaction("i-ahead", "Quarterly planning session", 3, "draft"),
  interaction("i-past", "Follow-up call on the network plan", -2, "confirmed", "call"),
];

function show({ records = ROWS, mayCreate = true }: { records?: RecordView[]; mayCreate?: boolean } = {}) {
  const listRecords = vi.fn(async () => ({ page: { records, pageSize: 25 }, startedAgain: false }));
  const searchRecords = vi.fn(async () => ({ page: { records: records.slice(0, 1), pageSize: 25, count: 1 }, startedAgain: false }));
  const getMyAccess = vi.fn(async () => ({ roles: ["engager"], actions: mayCreate ? { business: ["create"] } : {} }));
  const records_ = { client: { listRecords, searchRecords, getMyAccess } as unknown as RecordsClient, userId: "me" };
  const interactions = {
    listInteractionTypes: vi.fn(async () => ({ types: [{ code: "meeting", name: "Meeting" }, { code: "call", name: "Call" }], creationChoices: [], hiddenFields: [] })),
  } as unknown as InteractionClient;
  render(
    <RecordsSessionProvider session={records_}>
      <InteractionSessionProvider client={interactions}><InteractionsHomePage /></InteractionSessionProvider>
    </RecordsSessionProvider>,
  );
  return { listRecords, searchRecords };
}

describe("the Interactions page lists the interactions the user may open", () => {
  it("reads newest first through the records door and links each row to its page, with no not-ready words", async () => {
    const { listRecords } = show();
    const table = await screen.findByTestId("interaction-table");
    expect(listRecords).toHaveBeenCalledWith("interaction", expect.objectContaining({ sort: "occurredAt", order: "desc", pageSize: 25 }));
    const link = within(table).getByRole("link", { name: "Follow-up call on the network plan" });
    expect(link.getAttribute("href")).toBe("/interactions/i-past");
    expect(within(table).getByText("Call")).toBeTruthy();
    expect(screen.queryByText("This part of the hub is not ready yet. Go to Home.")).toBeNull();
  });

  it("marks a draft and an interaction still ahead in words", async () => {
    show();
    const row = (await screen.findByRole("link", { name: "Quarterly planning session" })).closest("tr")!;
    expect(within(row).getByText("Draft")).toBeTruthy();
    expect(within(row).getByText("Upcoming")).toBeTruthy();
    const past = screen.getByRole("link", { name: "Follow-up call on the network plan" }).closest("tr")!;
    expect(within(past).getByText("Confirmed")).toBeTruthy();
    expect(within(past).queryByText("Upcoming")).toBeNull();
  });

  it("filters by type through the list door", async () => {
    const { listRecords } = show();
    await screen.findByTestId("interaction-table");
    await screen.findByRole("option", { name: "Meeting" });
    fireEvent.change(screen.getByLabelText("Type"), { target: { value: "meeting" } });
    await waitFor(() => expect(listRecords).toHaveBeenLastCalledWith("interaction", expect.objectContaining({ filter: { interactionType: "meeting" } })));
  });

  it("searches through the search door, and the filters step aside while it does", async () => {
    const { searchRecords } = show();
    await screen.findByTestId("interaction-table");
    fireEvent.change(screen.getByLabelText("Search interactions"), { target: { value: "planning" } });
    await waitFor(() => expect(searchRecords).toHaveBeenCalledWith("interaction", expect.objectContaining({ keyword: "planning" })));
    await waitFor(() => expect(screen.queryByLabelText("Type")).toBeNull());
  });

  it("says when there is nothing to show, and offers to log one only to a user who may create", async () => {
    show({ records: [] });
    expect(await screen.findByText("No interactions yet.")).toBeTruthy();
    await waitFor(() => expect(screen.getAllByRole("button", { name: "Log an interaction" }).length).toBeGreaterThan(0));
    cleanup();
    show({ records: [], mayCreate: false });
    expect(await screen.findByText("No interactions yet.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Log an interaction" })).toBeNull();
  });
});
