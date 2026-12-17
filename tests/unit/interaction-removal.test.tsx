// @vitest-environment jsdom
// F-016 T034 (web part; TS-25, TS-33 restore list part; FR-035, UI-04, UI-05, UI-07 M-18, M-19): removing and restoring an
// interaction on the screens, with the client stubbed.
// - "Soft delete" and "Archive" are shown only as the door's hints say (`maySoftDelete`, `mayArchive`); each opens a confirm
//   step that says what removing does, with the kind's button and "Cancel". Cancel changes nothing and focus returns.
// - Confirming sends one removal of that kind on the version the page read, then goes to the Interactions page.
// - A refusal says "Only a ... can do this." and the page stays.
// - The restore list shows the removed interactions of one kind with "Restore" on each, and "Nothing to restore." when empty;
//   restoring takes the row away. `/interactions` links only to the lists the user's rights allow (beside its list).
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InteractionRecordPage } from "../../apps/web/src/features/interactions/InteractionRecordPage";
import { InteractionsHomePage } from "../../apps/web/src/features/interactions/InteractionsHomePage";
import { RemovedInteractionsPage } from "../../apps/web/src/features/interactions/RemovedInteractionsPage";
import type { InteractionClient, InteractionView } from "../../apps/web/src/features/interactions/interaction-client";
import { InteractionSessionProvider } from "../../apps/web/src/features/interactions/interaction-session";
import { RecordsProblem, type RecordsClient } from "../../apps/web/src/shared/records/records-client";
import { RecordsSessionProvider } from "../../apps/web/src/shared/records/records-context";

afterEach(cleanup);
beforeEach(() => window.history.replaceState({}, "", "/interactions/x"));

const BASE: InteractionView = {
  id: "5eed0003-0000-4000-8000-000000000042", version: "W/\"7\"", type: { code: "meeting", name: "Meeting", retired: false },
  occurredAt: "2026-12-01T01:00:00.000Z", subject: "Planning update", status: "confirmed", owner: { id: "me", displayName: "Signed In" },
  sensitivity: "general", removal: null,
  fields: { summary: null, notes: null, decisions: null, outcomes: null, stakeholderViews: null }, maskedFields: [],
  topics: [], people: [], source: null, allowedActions: ["view"],
  interactionActions: { mayEdit: false, mayConfirm: false, maySoftDelete: false, mayArchive: false, mayRestore: false, followUpPlaces: [] },
};
const viewWith = (actions: Partial<InteractionView["interactionActions"]>): InteractionView => ({ ...BASE, interactionActions: { ...BASE.interactionActions, ...actions } });

function clientOf(parts: Partial<InteractionClient>) {
  return { newWriteAction: () => ({ idempotencyKey: crypto.randomUUID() }), getTimeline: vi.fn(), ...parts } as unknown as InteractionClient;
}
const withClient = (client: InteractionClient, children: React.ReactNode) => render(<InteractionSessionProvider client={client}>{children}</InteractionSessionProvider>);

describe("the remove buttons and their confirm step (UI-04)", () => {
  it("fr_035 shows Soft delete and Archive only as the door's hints say, and none by default", async () => {
    for (const [actions, soft, archive] of [[{}, 0, 0], [{ maySoftDelete: true }, 1, 0], [{ mayArchive: true }, 0, 1], [{ maySoftDelete: true, mayArchive: true }, 1, 1]] as const) {
      const view = viewWith(actions);
      const { unmount } = withClient(clientOf({ getInteraction: vi.fn(async () => view) }), <InteractionRecordPage id={view.id} />);
      await screen.findByRole("heading", { name: "Planning update" });
      expect(screen.queryAllByRole("button", { name: "Soft delete" }), JSON.stringify(actions)).toHaveLength(soft);
      expect(screen.queryAllByRole("button", { name: "Archive" }), JSON.stringify(actions)).toHaveLength(archive);
      unmount();
    }
  });

  it("fr_035 Soft delete opens a confirm step that says what it does; Cancel closes it and returns focus", async () => {
    const view = viewWith({ maySoftDelete: true });
    withClient(clientOf({ getInteraction: vi.fn(async () => view) }), <InteractionRecordPage id={view.id} />);
    const open = await screen.findByRole("button", { name: "Soft delete" });
    fireEvent.click(open);
    const step = screen.getByTestId("remove-confirm");
    expect(step.textContent).toContain("This takes the interaction out of every list and timeline. It is kept, and a S&E lead can restore it.");
    fireEvent.click(within(step).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByTestId("remove-confirm")).toBeNull();
    expect(document.activeElement).toBe(open);
  });

  it("fr_035 Archive's confirm step names the Data Steward", async () => {
    const view = viewWith({ mayArchive: true });
    withClient(clientOf({ getInteraction: vi.fn(async () => view) }), <InteractionRecordPage id={view.id} />);
    fireEvent.click(await screen.findByRole("button", { name: "Archive" }));
    expect(screen.getByTestId("remove-confirm").textContent).toContain("a data steward can restore it.");
  });

  it("fr_035 confirming sends one removal of that kind on the version read, then goes to the Interactions page", async () => {
    const view = viewWith({ maySoftDelete: true });
    const removeInteraction = vi.fn(async () => ({ id: view.id, version: "W/\"8\"" }));
    withClient(clientOf({ getInteraction: vi.fn(async () => view), removeInteraction }), <InteractionRecordPage id={view.id} />);
    fireEvent.click(await screen.findByRole("button", { name: "Soft delete" }));
    fireEvent.click(within(screen.getByTestId("remove-confirm")).getByRole("button", { name: "Soft delete" }));
    await waitFor(() => expect(removeInteraction).toHaveBeenCalledTimes(1));
    const [, id, ifMatch, removal] = removeInteraction.mock.calls[0] as unknown as [unknown, string, string, string];
    expect([id, ifMatch, removal]).toEqual([view.id, view.version, "soft-deleted"]);
    await waitFor(() => expect(window.location.pathname).toBe("/interactions"));
  });

  it("fr_035 a refusal says who can do it, in words, and the page stays", async () => {
    const view = viewWith({ maySoftDelete: true });
    const removeInteraction = vi.fn(async () => { throw new RecordsProblem("not_allowed"); });
    withClient(clientOf({ getInteraction: vi.fn(async () => view), removeInteraction }), <InteractionRecordPage id={view.id} />);
    fireEvent.click(await screen.findByRole("button", { name: "Soft delete" }));
    fireEvent.click(within(screen.getByTestId("remove-confirm")).getByRole("button", { name: "Soft delete" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Only a S&E lead can do this.");
    expect(window.location.pathname).toBe("/interactions/x");
  });
});

const ITEM = { id: "5eed0003-0000-4000-8000-000000000099", subject: "Removed meeting", occurredAt: "2026-11-30T01:00:00.000Z", type: { code: "meeting", name: "Meeting", retired: false }, removal: "soft-deleted" as const, removedOn: "2026-12-02T01:00:00.000Z" };

describe("the restore list (UI-05)", () => {
  it("fr_035 is titled for its kind and lists each removed interaction with a Restore button", async () => {
    const listRemovedInteractions = vi.fn(async () => ({ items: [ITEM], pageSize: 100, complete: true }));
    withClient(clientOf({ listRemovedInteractions }), <RemovedInteractionsPage removal="soft-deleted" />);
    expect(await screen.findByRole("heading", { name: "Soft-deleted interactions" })).toBeTruthy();
    const row = await screen.findByText("Removed meeting");
    expect(row.closest("li")?.textContent).toContain("Meeting");
    expect(screen.getByRole("button", { name: "Restore" })).toBeTruthy();
    expect(listRemovedInteractions).toHaveBeenCalledWith("soft-deleted", undefined);
  });

  it("fr_035 restoring sends one restore and takes the row away; when none is left it says there is nothing to restore", async () => {
    const restoreInteraction = vi.fn(async () => ({ id: ITEM.id, version: "W/\"9\"" }));
    withClient(clientOf({ listRemovedInteractions: vi.fn(async () => ({ items: [ITEM], pageSize: 100, complete: true })), restoreInteraction }), <RemovedInteractionsPage removal="archived" />);
    expect(await screen.findByRole("heading", { name: "Archived interactions" })).toBeTruthy();
    fireEvent.click(await screen.findByRole("button", { name: "Restore" }));
    await waitFor(() => expect(restoreInteraction).toHaveBeenCalledTimes(1));
    expect((restoreInteraction.mock.calls[0] as unknown as [unknown, string])[1]).toBe(ITEM.id);
    expect(await screen.findByText("Nothing to restore.")).toBeTruthy();
    expect(screen.queryByText("Removed meeting")).toBeNull();
  });

  // T054: the shell gives the page its one `main` and its one `h1`, which already shows the list's title.
  it("nfr_002 adds no second main and does not show the title a second time", async () => {
    const { container } = withClient(clientOf({ listRemovedInteractions: vi.fn(async () => ({ items: [ITEM], pageSize: 100, complete: true })) }), <RemovedInteractionsPage removal="soft-deleted" />);
    await screen.findByText("Removed meeting");
    expect(container.querySelectorAll("main, h1")).toHaveLength(0);
    expect(screen.getByRole("heading", { name: "Soft-deleted interactions" }).style.position).toBe("absolute");
  });

  it("fr_035 an empty list says there is nothing to restore (M-19)", async () => {
    withClient(clientOf({ listRemovedInteractions: vi.fn(async () => ({ items: [], pageSize: 100, complete: true })) }), <RemovedInteractionsPage removal="soft-deleted" />);
    expect(await screen.findByText("Nothing to restore.")).toBeTruthy();
  });

  it("fr_035 a user who may not restore that kind is told so (M-18)", async () => {
    withClient(clientOf({ listRemovedInteractions: vi.fn(async () => { throw new RecordsProblem("not_allowed"); }) }), <RemovedInteractionsPage removal="archived" />);
    expect((await screen.findByRole("alert")).textContent).toContain("Only a data steward can do this.");
  });
});

describe("retry keys and an incomplete restore list (PR review pass 1)", () => {
  const keyOf = (call: unknown[]) => (call[0] as { idempotencyKey: string }).idempotencyKey;

  it("fr_017 Soft delete and Archive never share one retry key", async () => {
    const view = viewWith({ maySoftDelete: true, mayArchive: true });
    const removeInteraction = vi.fn(async () => { throw new RecordsProblem("outcome_unknown"); });
    withClient(clientOf({ getInteraction: vi.fn(async () => view), removeInteraction }), <InteractionRecordPage id={view.id} />);
    fireEvent.click(await screen.findByRole("button", { name: "Soft delete" }));
    fireEvent.click(within(screen.getByTestId("remove-confirm")).getByRole("button", { name: "Soft delete" }));
    await screen.findByRole("alert");
    // The user turns to the other action without choosing Cancel.
    fireEvent.click(screen.getByRole("button", { name: "Archive" }));
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.click(within(screen.getByTestId("remove-confirm")).getByRole("button", { name: "Archive" }));
    await waitFor(() => expect(removeInteraction).toHaveBeenCalledTimes(2));
    const calls = removeInteraction.mock.calls as unknown as unknown[][];
    expect(keyOf(calls[1])).not.toBe(keyOf(calls[0]));
  });

  it("fr_035 says when not all removed interactions are shown", async () => {
    const listRemovedInteractions = vi.fn(async () => ({ items: [ITEM], pageSize: 100, complete: false }));
    withClient(clientOf({ listRemovedInteractions }), <RemovedInteractionsPage removal="soft-deleted" />);
    expect(await screen.findByText("Not all removed interactions are shown.")).toBeTruthy();
  });

  it("fr_035 does not say there is nothing to restore when the list is not complete", async () => {
    const listRemovedInteractions = vi.fn(async () => ({ items: [], pageSize: 100, complete: false }));
    withClient(clientOf({ listRemovedInteractions }), <RemovedInteractionsPage removal="soft-deleted" />);
    expect(await screen.findByText("Not all removed interactions are shown.")).toBeTruthy();
    expect(screen.queryByText("Nothing to restore.")).toBeNull();
  });
});

// The page decides its links from the access the web app already holds (GET /api/v1/me/access). It asks for no restore
// list to find out, so a user without the right leaves no refusal in the access log.
function showHome(roles: string[]) {
  const listRemovedInteractions = vi.fn(async () => ({ items: [], pageSize: 1, complete: true }));
  const listRecords = async () => ({ page: { records: [], pageSize: 25 }, startedAgain: false });
  const records = { client: { getMyAccess: async () => ({ roles, actions: {} }), listRecords } as unknown as RecordsClient, userId: "me" };
  const listInteractionTypes = async () => ({ types: [], creationChoices: [], hiddenFields: [] });
  withClient(clientOf({ listRemovedInteractions, listInteractionTypes } as Partial<InteractionClient>), <RecordsSessionProvider session={records}><InteractionsHomePage /></RecordsSessionProvider>);
  return { listRemovedInteractions };
}

describe("the Interactions page (UI-05)", () => {
  it("fr_035 links only to the restore lists the user's rights allow", async () => {
    const { listRemovedInteractions } = showHome(["se_lead"]);
    const link = await screen.findByRole("link", { name: "Soft-deleted interactions" });
    expect(link.getAttribute("href")).toBe("/interactions/removed?removal=soft-deleted");
    expect(screen.queryByRole("link", { name: "Archived interactions" })).toBeNull();
    expect(listRemovedInteractions).not.toHaveBeenCalled();
  });

  it("fr_035 links the archived list to a data steward", async () => {
    showHome(["data_steward"]);
    expect(await screen.findByRole("link", { name: "Archived interactions" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Soft-deleted interactions" })).toBeNull();
  });

  // Owner, 16 Dec 2026 (DEC-F016-12): the page is now the list of interactions, so this user sees the list, not the
  // shell's not-ready words, and still no link to a restore list.
  it("fr_035 shows a user who holds neither right the list and no restore link, and asks for no restore list", async () => {
    const { listRemovedInteractions } = showHome(["engager", "relationship_owner"]);
    expect(await screen.findByTestId("interaction-list")).toBeTruthy();
    expect(screen.queryByText("This part of the hub is not ready yet. Go to Home.")).toBeNull();
    expect(screen.queryByRole("link", { name: /Soft-deleted interactions|Archived interactions/ })).toBeNull();
    expect(listRemovedInteractions).not.toHaveBeenCalled();
  });
});
