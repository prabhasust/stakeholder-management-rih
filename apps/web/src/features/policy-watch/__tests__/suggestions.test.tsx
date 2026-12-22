// @vitest-environment jsdom
// F-045 T064 (FR-007, FR-009, FR-015, NFR-UX-10, US2-1, US2-2), screen W2: the suggestions and links sections of the watch item page.
//   - suggestions shown with Accept and Reject for a user with the Q4 right, and none of those buttons for a read-only user;
//   - no suggestions ("No suggestions. You can link an issue or person by hand."), and "more not shown";
//   - the linked people and issues, with Remove only for a user who may unlink; an issue's Open or Closed in words.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { installDialogStandIn } from "../../../../../../tests/helpers/dialog-stand-in";
import { WatchItem } from "../WatchItemPage";
import { ISSUE_ID, ITEM_ID, LINK_ID, NO_ACTIONS, SUGGESTED_ISSUE, SUGGESTED_PERSON, clientOf, itemWith, lookups } from "./watch-fixtures";

beforeAll(installDialogStandIn);
afterEach(cleanup);

const show = (item = itemWith(), client = clientOf(item)) => {
  render(<WatchItem client={client} itemId={ITEM_ID} lookups={lookups()} />);
  return client;
};

describe("T064 W2 suggestions", () => {
  it("US2-1 shows each suggested person and issue, with Accept and Reject for a user with the Q4 right", async () => {
    show();
    const section = await screen.findByTestId("watch-suggestions");
    expect(within(section).getByText(/SIMULATED Alex Example/)).toBeTruthy();
    expect(within(section).getByText(/SIMULATED Grid connection delays/)).toBeTruthy();
    expect(within(section).getByRole("button", { name: "Accept SIMULATED Alex Example" })).toBeTruthy();
    expect(within(section).getByRole("button", { name: "Reject SIMULATED Alex Example" })).toBeTruthy();
    expect(within(section).getByRole("button", { name: "Accept SIMULATED Grid connection delays" })).toBeTruthy();
  });

  it("US2-8 shows the suggestions to a read-only user with no Accept, Reject, Remove or link buttons", async () => {
    show(itemWith({ actions: NO_ACTIONS }));
    const section = await screen.findByTestId("watch-suggestions");
    expect(within(section).getByText(/SIMULATED Alex Example/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Accept/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Reject/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Link by hand" })).toBeNull();
  });

  it("US2-1 says so in words when nothing is suggested, and still offers the hand link to a Q4 user", async () => {
    show(itemWith({ suggestions: { people: [], issues: [], moreNotShown: false } }));
    expect(await screen.findByText("No suggestions. You can link an issue or person by hand.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Link by hand" })).toBeTruthy();
  });

  it("US2-1 says more are not shown when the list was cut", async () => {
    show(itemWith({ suggestions: { people: [SUGGESTED_PERSON], issues: [], moreNotShown: true } }));
    expect(await screen.findByText("More people or issues match than are shown here. You can link others by hand.")).toBeTruthy();
  });

  it("US2-2 Reject of an issue sends the decision with a key and shows the item the reply gives", async () => {
    const after = itemWith({ suggestions: { people: [SUGGESTED_PERSON], issues: [], moreNotShown: false } });
    const client = show(itemWith(), clientOf(itemWith(), { decideSuggestion: vi.fn(async () => after) }));
    fireEvent.click(await screen.findByRole("button", { name: "Reject SIMULATED Grid connection delays" }));
    await waitFor(() => expect(client.decideSuggestion).toHaveBeenCalledTimes(1));
    const [key, itemId, body] = (client.decideSuggestion as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(key).toMatch(/^[0-9a-f-]{36}$/);
    expect([itemId, body]).toEqual([ITEM_ID, { targetKind: "issue", targetId: ISSUE_ID, outcome: "reject" }]);
    await waitFor(() => expect(screen.queryByText(/SIMULATED Grid connection delays/)).toBeNull());
  });
});

describe("T064 W2 links", () => {
  const withLinks = () => itemWith({
    suggestions: { people: [], issues: [], moreNotShown: false },
    links: [
      { linkId: LINK_ID, version: "7", linkSource: "suggestion", roleName: "Subject-matter expert", person: SUGGESTED_PERSON },
      { linkId: "0a45b000-0000-4000-8000-0000000000d2", version: "3", linkSource: "by_hand", issue: { ...SUGGESTED_ISSUE, issueStatus: "closed" } },
    ],
  });

  it("US2-4 lists a linked person with the role on this link and an issue with Open or Closed in words", async () => {
    show(withLinks());
    const section = await screen.findByTestId("watch-links");
    expect(within(section).getByText(/SIMULATED Alex Example/)).toBeTruthy();
    expect(within(section).getByText(/Subject-matter expert/)).toBeTruthy();
    expect(within(section).getByText(/Closed/)).toBeTruthy();
  });

  it("US2-6 removes a link with its version, and shows the item the reply gives", async () => {
    const after = itemWith({ suggestions: { people: [], issues: [], moreNotShown: false }, links: [] });
    const client = show(withLinks(), clientOf(withLinks(), { removeLink: vi.fn(async () => after) }));
    fireEvent.click(await screen.findByRole("button", { name: "Remove link to SIMULATED Alex Example" }));
    await waitFor(() => expect(client.removeLink).toHaveBeenCalledTimes(1));
    const [, itemId, linkId, version] = (client.removeLink as ReturnType<typeof vi.fn>).mock.calls[0];
    expect([itemId, linkId, version]).toEqual([ITEM_ID, LINK_ID, "7"]);
    await waitFor(() => expect(screen.queryByText(/Subject-matter expert/)).toBeNull());
  });

  it("US2-8 shows no Remove button to a user who may not unlink", async () => {
    show({ ...withLinks(), actions: NO_ACTIONS });
    await screen.findByTestId("watch-links");
    expect(screen.queryByRole("button", { name: /^Remove link/ })).toBeNull();
  });
});
