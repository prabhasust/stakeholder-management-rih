// @vitest-environment jsdom
// F-045 T064 (FR-007, NFR-UX-10, UI-F045-02, UI-F045-03, UI-F045-08, US2-2), screen W3 (`watch-accept-person`): accepting a suggested person.
// The dialog asks for one Stakeholder-side role, says what went wrong in plain words and never repeats what the user typed.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { installDialogStandIn } from "../../../../../../tests/helpers/dialog-stand-in";
import { WatchProblemError } from "../policy-watch-write-door";
import { WatchItem } from "../WatchItemPage";
import { ITEM_ID, PERSON_ID, ROLE_ID, clientOf, itemWith, lookups } from "./watch-fixtures";

beforeAll(installDialogStandIn);
afterEach(cleanup);

async function openDialog(decide: ReturnType<typeof vi.fn>) {
  const client = clientOf(itemWith(), { decideSuggestion: decide as never });
  render(<WatchItem client={client} itemId={ITEM_ID} lookups={lookups()} />);
  fireEvent.click(await screen.findByRole("button", { name: "Accept SIMULATED Alex Example" }));
  const dialog = await screen.findByTestId("watch-accept-person");
  await waitFor(() => expect(within(dialog).getByRole("option", { name: "Subject-matter expert" })).toBeTruthy());
  return { client, dialog };
}

const submit = (dialog: HTMLElement) => fireEvent.click(within(dialog).getByRole("button", { name: "Link" }));
const chooseRole = (dialog: HTMLElement) => fireEvent.change(within(dialog).getByLabelText("Role on this link"), { target: { value: ROLE_ID } });

describe("T064 W3 accept a suggested person", () => {
  it("offers only the active Stakeholder-side roles", async () => {
    const { dialog } = await openDialog(vi.fn());
    const names = within(dialog).getAllByRole("option").map((option) => option.textContent);
    expect(names).toContain("Subject-matter expert");
    expect(names).not.toContain("Client lead");
  });

  it("US2-2 with no role chosen it says so under the field and sends nothing", async () => {
    const decide = vi.fn();
    const { dialog } = await openDialog(decide);
    submit(dialog);
    expect(await within(dialog).findByText("Choose one role for this person.")).toBeTruthy();
    expect(decide).not.toHaveBeenCalled();
  });

  it("US2-2 sends the accept with the chosen role and closes, showing the item the reply gives", async () => {
    const after = itemWith({ suggestions: { people: [], issues: [], moreNotShown: false } });
    const decide = vi.fn(async () => after);
    const { dialog } = await openDialog(decide);
    chooseRole(dialog);
    submit(dialog);
    await waitFor(() => expect(decide).toHaveBeenCalledTimes(1));
    const [, itemId, body] = decide.mock.calls[0] as unknown[];
    expect([itemId, body]).toEqual([ITEM_ID, { targetKind: "person", targetId: PERSON_ID, outcome: "accept", role: ROLE_ID }]);
    await waitFor(() => expect(screen.queryByTestId("watch-accept-person")).toBeNull());
    expect(screen.queryByRole("button", { name: "Accept SIMULATED Alex Example" })).toBeNull();
  });

  it("shows Saving, and the button is off, while the change is sent", async () => {
    let finish: (value: unknown) => void = () => undefined;
    const decide = vi.fn(() => new Promise((resolve) => { finish = resolve; }));
    const { dialog } = await openDialog(decide);
    chooseRole(dialog);
    submit(dialog);
    const saving = await within(dialog).findByRole("button", { name: "Saving" });
    expect((saving as HTMLButtonElement).disabled).toBe(true);
    finish(itemWith());
  });

  it("UI-F045-02 says who decided already, in words, and keeps the dialog open to read it", async () => {
    const decide = vi.fn(async () => { throw new WatchProblemError({ status: 409, reason: "already_decided", decidedByRole: "S&E Lead", decidedOutcome: "accepted" }); });
    const { dialog } = await openDialog(decide);
    chooseRole(dialog);
    submit(dialog);
    expect(await within(dialog).findByText("This suggestion was already accepted by S&E Lead. Nothing else was changed.")).toBeTruthy();
  });

  it("UI-F045-03 says the suggestion has gone and that a hand link is still possible", async () => {
    const decide = vi.fn(async () => { throw new WatchProblemError({ status: 409, reason: "not_suggested" }); });
    const { dialog } = await openDialog(decide);
    chooseRole(dialog);
    submit(dialog);
    expect(await within(dialog).findByText("This is no longer a suggestion for this item. You can still link a record by hand.")).toBeTruthy();
  });

  it("UI-F045-08 says nothing was changed when the store is unavailable, and the choice stays so the user can try again", async () => {
    const decide = vi.fn(async () => { throw new WatchProblemError({ status: 503 }); });
    const { dialog } = await openDialog(decide);
    chooseRole(dialog);
    submit(dialog);
    expect(await within(dialog).findByText("We could not save this just now. Nothing was changed. Try again in a minute.")).toBeTruthy();
    expect((within(dialog).getByLabelText("Role on this link") as HTMLSelectElement).value).toBe(ROLE_ID);
  });

  it("closes on Cancel and on Escape", async () => {
    const { dialog } = await openDialog(vi.fn());
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByTestId("watch-accept-person")).toBeNull());
    fireEvent.click(screen.getByRole("button", { name: "Accept SIMULATED Alex Example" }));
    const again = await screen.findByTestId("watch-accept-person");
    // The dialog closes on Escape wherever focus is (ModalCard listens on the document), and the browser's own `cancel` is held back.
    expect(fireEvent(again, new Event("cancel", { cancelable: true }))).toBe(false);
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(screen.queryByTestId("watch-accept-person")).toBeNull());
  });
});
