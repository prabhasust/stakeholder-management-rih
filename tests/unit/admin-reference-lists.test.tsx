// @vitest-environment jsdom
// F-034 T023 (T-AREF-07, T-AREF-14, T-AACC-06, T-ALOG-02, T-AUX-03, screen parts; FR-002, FR-003, FR-004, FR-018, FR-030,
// US4-s6, US4-s7, US7-s5; contracts/admin-area-ui.md section 2): the Reference lists section, with a fake admin client so every
// refusal and fault can be sent. The browser specs run the same screen against the started system.
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installDialogStandIn } from "../helpers/dialog-stand-in";
import { AdminSessionProvider } from "../../apps/web/src/features/admin/api/admin-session";
import type { AdminClient, AdminReferenceList, ReferenceValue } from "../../apps/web/src/features/admin/api/admin-client";
import { ReferenceListsSection } from "../../apps/web/src/features/admin/reference-lists/ReferenceListsSection";
import { RecordsProblem } from "../../apps/web/src/shared/records/records-client";

installDialogStandIn();
afterEach(cleanup);

const value = (list: AdminReferenceList, name: string, extra: Partial<ReferenceValue> = {}): ReferenceValue => ({
  id: `${list}-${name}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"), list, name, active: true, version: "1", ...extra,
});

/** A fake client over a small store: one list read gives that list's values; each write is a spy a test can make fail. */
function fakeClient(lists: Partial<Record<AdminReferenceList, ReferenceValue[]>>) {
  const client = {
    readReferenceList: vi.fn(async (list: AdminReferenceList) => (lists[list] ?? []).map((entry) => ({ ...entry }))),
    addReferenceValue: vi.fn(async (list: AdminReferenceList, body: { name: string }, _idempotencyKey: string) => value(list, body.name)),
    changeReferenceValue: vi.fn(async (list: AdminReferenceList, id: string) => value(list, id)),
    reorderReferenceValues: vi.fn(async () => ({})),
  };
  return client as typeof client & AdminClient;
}

const roles = [value("role", "Briefer", { side: "stakeholder", order: 1 }), value("role", "Sponsor", { side: "stakeholder", order: 2 }), value("role", "Former Liaison", { active: false, side: "stakeholder", order: 3 })];

function show(client: AdminClient, list?: AdminReferenceList) {
  const view = render(<AdminSessionProvider client={client}><ReferenceListsSection initialList={list} /></AdminSessionProvider>);
  return view;
}
const rowOf = (name: string) => screen.getAllByTestId("reference-value-row").find((row) => within(row).queryByText(name) !== null)!;
const rowNames = () => screen.getAllByTestId("reference-value-row").map((row) => within(row).getByTestId("reference-value-name").textContent);

async function openAdd(name?: string) {
  fireEvent.click(await screen.findByRole("button", { name: "Add value" }));
  if (name !== undefined) fireEvent.change(within(screen.getByTestId("reference-value-form")).getByLabelText(/^Name/), { target: { value: name } });
}
const save = () => fireEvent.click(within(screen.getByTestId("reference-value-form")).getByRole("button", { name: "Save" }));

describe("the list picker and the whole list", () => {
  it("offers the nine lists, with the status rating shown as Status scale", async () => {
    show(fakeClient({ role: roles }));
    const picker = await screen.findByRole("group", { name: "Reference list" });
    const names = within(picker).getAllByRole("button").map((button) => button.textContent);
    expect(names).toHaveLength(9);
    expect(names).toContain("Status scale");
    expect(names).not.toContain("Status rating");
  });

  it("reads the whole list before it offers any action, and shows every value with its state in words", async () => {
    let finish: (values: ReferenceValue[]) => void = () => {};
    const client = fakeClient({});
    client.readReferenceList.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
    show(client);
    expect(screen.queryByRole("button", { name: "Add value" })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Retire/ })).toBeNull();
    await act(async () => { finish(roles); });
    expect(rowNames()).toEqual(["Briefer", "Sponsor", "Former Liaison"]);
    expect(within(rowOf("Briefer")).getByText("Active")).toBeTruthy();
    expect(within(rowOf("Former Liaison")).getByText("Retired")).toBeTruthy();
    expect(client.readReferenceList).toHaveBeenCalledWith("role");
  });

  it("says the list cannot be read, with Try again, when the read fails", async () => {
    const client = fakeClient({ role: roles });
    client.readReferenceList.mockRejectedValueOnce(new RecordsProblem("unavailable"));
    show(client);
    expect((await screen.findByRole("alert")).textContent).toContain("Something went wrong getting these records");
    expect(screen.queryByRole("button", { name: "Add value" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("button", { name: "Add value" })).toBeTruthy();
  });

  it("switches list when a pill is pressed", async () => {
    const client = fakeClient({ role: roles, topic: [value("topic", "Housing")] });
    show(client);
    await screen.findByText("Briefer");
    fireEvent.click(screen.getByRole("button", { name: "Topic" }));
    expect(await screen.findByText("Housing")).toBeTruthy();
    expect(client.readReferenceList).toHaveBeenLastCalledWith("topic");
  });
});

describe("adding a value", () => {
  it("sends the name once and says the change is live for the next pick list", async () => {
    const client = fakeClient({ role: roles });
    show(client);
    await openAdd("  Convener ");
    save();
    await waitFor(() => expect(client.addReferenceValue).toHaveBeenCalledTimes(1));
    expect(client.addReferenceValue).toHaveBeenCalledWith("role", { name: "Convener", side: "stakeholder" }, expect.any(String));
    expect((await screen.findByTestId("reference-status")).textContent).toBe("Saved. Users see the change on their next pick list.");
    expect(screen.queryByTestId("reference-value-form")).toBeNull();
    expect(client.readReferenceList).toHaveBeenCalledTimes(2);
  });

  it("has no Add value on the status scale, and says it has exactly four values", async () => {
    show(fakeClient({ "status-rating": [value("status-rating", "Strong", { order: 1 })] }), "status-rating");
    await screen.findByText("Strong");
    expect(screen.queryByRole("button", { name: "Add value" })).toBeNull();
    expect(screen.getByText("This scale has exactly four values.")).toBeTruthy();
  });

  it.each([
    ["an empty name", "   ", "Enter a name of 1 to 200 characters."],
    ["a name over 200 characters", "x".repeat(201), "Enter a name of 1 to 200 characters."],
    ["a name an active value has, in other case", "briefer", "Another value in this list already has this name."],
    ["a name a retired value has", "former liaison", "A retired value has this name. Reinstate it instead."],
  ])("refuses %s before sending anything", async (_case, name, words) => {
    const client = fakeClient({ role: roles });
    show(client);
    await openAdd(name);
    save();
    expect((await screen.findByTestId("field-error")).textContent).toContain(words);
    expect(client.addReferenceValue).not.toHaveBeenCalled();
  });

  it("refuses the two reserved category names", async () => {
    const client = fakeClient({ category: [value("category", "Housing")] });
    show(client, "category");
    await openAdd("organisation TYPE");
    save();
    expect((await screen.findByTestId("field-error")).textContent).toContain("This name is reserved.");
    expect(client.addReferenceValue).not.toHaveBeenCalled();
  });

  it("refuses a description over 1,500 characters", async () => {
    const client = fakeClient({ role: roles });
    show(client);
    await openAdd("Convener");
    fireEvent.change(within(screen.getByTestId("reference-value-form")).getByLabelText(/^Description/), { target: { value: "d".repeat(1501) } });
    save();
    expect((await screen.findByTestId("field-error")).textContent).toContain("Enter a description of at most 1,500 characters.");
    expect(client.addReferenceValue).not.toHaveBeenCalled();
  });
});

describe("changing a value", () => {
  it("renames on the version read", async () => {
    const client = fakeClient({ role: roles });
    show(client);
    await screen.findByText("Briefer");
    fireEvent.click(within(rowOf("Briefer")).getByRole("button", { name: "Rename Briefer" }));
    fireEvent.change(within(screen.getByTestId("reference-value-form")).getByLabelText(/^Name/), { target: { value: "Lead briefer" } });
    save();
    await waitFor(() => expect(client.changeReferenceValue).toHaveBeenCalledTimes(1));
    expect(client.changeReferenceValue).toHaveBeenCalledWith("role", roles[0]!.id, { name: "Lead briefer" }, "1", expect.any(String));
  });

  it("retires an active value and reinstates a retired one", async () => {
    const client = fakeClient({ role: roles });
    show(client);
    await screen.findByText("Briefer");
    fireEvent.click(within(rowOf("Briefer")).getByRole("button", { name: "Retire Briefer" }));
    await waitFor(() => expect(client.changeReferenceValue).toHaveBeenCalledWith("role", roles[0]!.id, { active: false }, "1", expect.any(String)));
    await screen.findByTestId("reference-status");
    fireEvent.click(within(rowOf("Former Liaison")).getByRole("button", { name: "Reinstate Former Liaison" }));
    await waitFor(() => expect(client.changeReferenceValue).toHaveBeenCalledWith("role", roles[2]!.id, { active: true }, "1", expect.any(String)));
  });

  it.each([
    ["active", "This is the last active value in this list."],
    ["parent", "Choose a parent from this list that is not this value or one of the values under it."],
    ["list", "This scale has exactly four values."],
  ])("shows the words for a refusal that names %s", async (field, words) => {
    const client = fakeClient({ topic: [value("topic", "Housing")] });
    client.changeReferenceValue.mockRejectedValueOnce(new RecordsProblem("bad_request", field));
    show(client, "topic");
    await screen.findByText("Housing");
    fireEvent.click(within(rowOf("Housing")).getByRole("button", { name: "Retire Housing" }));
    expect((await screen.findByTestId("reference-problem")).textContent).toContain(words);
    expect(screen.queryByTestId("reference-status")).toBeNull();
  });

  it("names the side when the refused retire is the last active role of a side", async () => {
    const client = fakeClient({ role: [value("role", "Convener", { side: "client", order: 1 }), value("role", "Briefer", { side: "stakeholder", order: 2 })] });
    client.changeReferenceValue.mockRejectedValueOnce(new RecordsProblem("bad_request", "active"));
    show(client);
    await screen.findByText("Convener");
    fireEvent.click(screen.getByRole("button", { name: "Retire Convener" }));
    expect((await screen.findByTestId("reference-problem")).textContent).toContain("This is the last active role on the client side. Every link needs one.");
  });
});

describe("moving a value (T-AREF-14, screen parts)", () => {
  it("offers Move up and Move down only on a list with a set order, and sends the whole list in the new order", async () => {
    const client = fakeClient({ role: roles });
    show(client);
    await screen.findByText("Briefer");
    expect(within(rowOf("Briefer")).queryByRole("button", { name: "Move up Briefer" })).toBeNull();
    fireEvent.click(within(rowOf("Briefer")).getByRole("button", { name: "Move down Briefer" }));
    await waitFor(() => expect(client.reorderReferenceValues).toHaveBeenCalledTimes(1));
    expect(client.reorderReferenceValues).toHaveBeenCalledWith(
      "role", [{ id: roles[1]!.id, version: "1" }, { id: roles[0]!.id, version: "1" }, { id: roles[2]!.id, version: "1" }], expect.any(String),
    );
  });

  it("offers no move on a list with no set order", async () => {
    show(fakeClient({ topic: [value("topic", "Housing"), value("topic", "Transport")] }), "topic");
    await screen.findByText("Housing");
    expect(screen.queryByRole("button", { name: /^Move (up|down)/ })).toBeNull();
  });

  it("offers no move on a list of more than 200 values, and says why", async () => {
    const many = Array.from({ length: 201 }, (_, index) => value("role", `Role ${index}`, { order: index }));
    show(fakeClient({ role: many }));
    await screen.findByText("Role 0");
    expect(screen.queryByRole("button", { name: /^Move (up|down)/ })).toBeNull();
    expect(screen.getByText("This list has more than 200 values, so its order cannot be changed here.")).toBeTruthy();
  });

  it("shows the reload words when the list changed while it was being ordered", async () => {
    const client = fakeClient({ role: roles });
    client.reorderReferenceValues.mockRejectedValueOnce(new RecordsProblem("bad_request", "values"));
    show(client);
    await screen.findByText("Briefer");
    fireEvent.click(within(rowOf("Briefer")).getByRole("button", { name: "Move down Briefer" }));
    expect((await screen.findByTestId("reference-problem")).textContent).toContain("The list changed while you were ordering it. Reload and try again.");
  });
});

describe("a failed save (T-AACC-06, T-ALOG-02, T-AUX-03)", () => {
  it("says someone changed it first on a stale version and offers Reload, which reads the list again", async () => {
    const client = fakeClient({ role: roles });
    client.changeReferenceValue.mockRejectedValueOnce(new RecordsProblem("conflict"));
    show(client);
    await screen.findByText("Briefer");
    fireEvent.click(within(rowOf("Briefer")).getByRole("button", { name: "Retire Briefer" }));
    expect((await screen.findByTestId("reference-problem")).textContent).toContain("Someone changed this first. Nothing was changed.");
    fireEvent.click(screen.getByRole("button", { name: "Reload" }));
    await waitFor(() => expect(client.readReferenceList).toHaveBeenCalledTimes(2));
    expect(screen.queryByTestId("reference-problem")).toBeNull();
  });

  it("says the change was not saved when the hub could not log it", async () => {
    const client = fakeClient({ role: roles });
    client.addReferenceValue.mockRejectedValueOnce(new RecordsProblem("log_unavailable"));
    show(client);
    await openAdd("Convener");
    save();
    const words = (await screen.findByTestId("reference-problem")).textContent!;
    expect(words).toContain("Your change was not saved.");
    expect(words).toContain("Nothing was changed.");
  });

  it.each([
    ["busy", new RecordsProblem("throttled", undefined, 30), "The hub is busy right now. Your change was not saved. Try again in a minute."],
    ["slow", new RecordsProblem("unavailable"), "The hub could not save this change. Nothing was changed. Try again."],
    ["down", new RecordsProblem("no_answer"), "The hub is not available right now. Nothing you saved has been lost. Try again in a few minutes."],
  ])("keeps what was typed and never says Saved when the hub is %s", async (_state, problem, words) => {
    const client = fakeClient({ role: roles });
    client.addReferenceValue.mockRejectedValue(problem);
    show(client);
    await openAdd("Convener");
    fireEvent.change(within(screen.getByTestId("reference-value-form")).getByLabelText(/^Description/), { target: { value: "Convenes meetings" } });
    save();
    expect((await screen.findByTestId("reference-problem")).textContent).toContain(words);
    const form = screen.getByTestId("reference-value-form");
    expect((within(form).getByLabelText(/^Name/) as HTMLInputElement).value).toBe("Convener");
    expect((within(form).getByLabelText(/^Description/) as HTMLTextAreaElement).value).toBe("Convenes meetings");
    expect(screen.queryByTestId("reference-status")).toBeNull();
    expect(screen.queryByText(/Saved/)).toBeNull();
  });

  it("sends a second press on the same failed change with the same Idempotency-Key", async () => {
    const client = fakeClient({ role: roles });
    client.addReferenceValue.mockRejectedValueOnce(new RecordsProblem("unavailable"));
    show(client);
    await openAdd("Convener");
    save();
    await screen.findByTestId("reference-problem");
    save();
    await waitFor(() => expect(client.addReferenceValue).toHaveBeenCalledTimes(2));
    const [first, second] = client.addReferenceValue.mock.calls;
    expect(second![2]).toBe(first![2]);
  });
});
