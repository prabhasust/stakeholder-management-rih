// @vitest-environment jsdom
// F-045 T064 (FR-008, UI-F045-04, UI-F045-08, US2-4), screen W4 (`watch-link-dialog`): linking a person or an issue by hand, on the F-022
// `LinkDialog` pattern. The search lists only records the hub lets the user open; a target the hub cannot find is said in words, and the
// words never repeat what was typed.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { installDialogStandIn } from "../../../../../../tests/helpers/dialog-stand-in";
import { WatchProblemError } from "../policy-watch-write-door";
import { WatchItem } from "../WatchItemPage";
import { ISSUE_ID, ITEM_ID, PERSON_ID, ROLE_ID, clientOf, itemWith, lookups } from "./watch-fixtures";

beforeAll(installDialogStandIn);
afterEach(cleanup);

async function openDialog(link: ReturnType<typeof vi.fn>) {
  const client = clientOf(itemWith({ suggestions: { people: [], issues: [], moreNotShown: false } }), { linkItem: link as never });
  render(<WatchItem client={client} itemId={ITEM_ID} lookups={lookups()} />);
  fireEvent.click(await screen.findByRole("button", { name: "Link by hand" }));
  return within(await screen.findByTestId("watch-link-dialog"));
}

async function choosePerson(dialog: ReturnType<typeof within>) {
  fireEvent.change(dialog.getByLabelText("Search people"), { target: { value: "Alex" } });
  fireEvent.click(dialog.getAllByRole("button", { name: "Search" })[0]);
  fireEvent.click(await dialog.findByRole("option", { name: /SIMULATED Alex Example/ }));
}

describe("T064 W4 link by hand", () => {
  it("US2-4 links a person with the chosen role and closes, sending a key and only the contract's two properties", async () => {
    const link = vi.fn(async () => itemWith());
    const dialog = await openDialog(link);
    await choosePerson(dialog);
    fireEvent.change(await dialog.findByLabelText("Role on this link"), { target: { value: ROLE_ID } });
    fireEvent.click(dialog.getByRole("button", { name: "Link" }));
    await waitFor(() => expect(link).toHaveBeenCalledTimes(1));
    const [key, itemId, body] = link.mock.calls[0] as unknown[];
    expect(key).toMatch(/^[0-9a-f-]{36}$/);
    expect([itemId, body]).toEqual([ITEM_ID, { person: PERSON_ID, role: ROLE_ID }]);
    await waitFor(() => expect(screen.queryByTestId("watch-link-dialog")).toBeNull());
  });

  it("says a role is missing and sends nothing", async () => {
    const link = vi.fn();
    const dialog = await openDialog(link);
    await choosePerson(dialog);
    fireEvent.click(dialog.getByRole("button", { name: "Link" }));
    expect(await dialog.findByText("Choose one role for this person.")).toBeTruthy();
    expect(link).not.toHaveBeenCalled();
  });

  it("US2-4 links an issue with no role, after switching to issues", async () => {
    const link = vi.fn(async () => itemWith());
    const dialog = await openDialog(link);
    fireEvent.click(dialog.getByRole("radio", { name: "An issue" }));
    fireEvent.change(dialog.getByLabelText("Search issues"), { target: { value: "Grid" } });
    fireEvent.click(dialog.getAllByRole("button", { name: "Search" })[0]);
    fireEvent.click(await dialog.findByRole("option", { name: /SIMULATED Grid connection delays/ }));
    fireEvent.click(dialog.getByRole("button", { name: "Link" }));
    await waitFor(() => expect(link).toHaveBeenCalledTimes(1));
    expect((link.mock.calls[0] as unknown[])[2]).toEqual({ issue: ISSUE_ID });
  });

  it("UI-F045-04 says the record was not found, without repeating what was typed", async () => {
    const link = vi.fn(async () => { throw new WatchProblemError({ status: 400, field: "person" }); });
    const dialog = await openDialog(link);
    await choosePerson(dialog);
    fireEvent.change(await dialog.findByLabelText("Role on this link"), { target: { value: ROLE_ID } });
    fireEvent.click(dialog.getByRole("button", { name: "Link" }));
    expect(await dialog.findByText("We could not find that record. Check the name and try again.")).toBeTruthy();
  });

  it("UI-F045-08 says nothing was changed when the store is unavailable", async () => {
    const link = vi.fn(async () => { throw new WatchProblemError({ status: 503 }); });
    const dialog = await openDialog(link);
    await choosePerson(dialog);
    fireEvent.change(await dialog.findByLabelText("Role on this link"), { target: { value: ROLE_ID } });
    fireEvent.click(dialog.getByRole("button", { name: "Link" }));
    expect(await dialog.findByText("We could not save this just now. Nothing was changed. Try again in a minute.")).toBeTruthy();
  });
});
