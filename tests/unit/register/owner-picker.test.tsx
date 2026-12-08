// @vitest-environment jsdom
// F-014 T020 (FR-012, FR-014; UI-05): the owner picker. It lists internal people through the list door with
// `personType=internal`, and choosing one sends that person's hub user id (`hubUser`), never the person's record id.
// An internal person with no paired hub user account cannot be chosen: a hub user owns a stakeholder, not a record.
// The pack pairs every internal person (T013), so the unpaired case is tried here with a stub client.
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OwnerPicker } from "../../../apps/web/src/features/register/OwnerPicker";
import type { RegisterClient, StakeholderQuery } from "../../../apps/web/src/features/register/register-client";
import { RegisterSessionProvider } from "../../../apps/web/src/features/register/register-session";
import { installDialogStandIn } from "../../helpers/dialog-stand-in";

// F-051: the picker is now a native modal dialog, which jsdom cannot open by itself.
installDialogStandIn();

afterEach(cleanup);

const card = (id: string, displayName: string, hubUser?: string) => ({
  id, kind: "person", displayName, positionTitle: null, organisation: null, personType: "internal", ...(hubUser ? { hubUser } : {}),
  personStatus: "active", lastContact: null, primaryOwner: null, sensitivity: "general", archived: false, unverified: false,
});

function renderPicker(onChoose: (hubUser: string) => Promise<void>) {
  const queries: StakeholderQuery[] = [];
  const client = {
    listStakeholders: vi.fn(async (query: StakeholderQuery) => {
      queries.push(query);
      return { cards: [card("p-1", "Paired Person", "u-1"), card("p-2", "Unpaired Person")], pageSize: 100 };
    }),
  } as unknown as RegisterClient;
  render(
    <RegisterSessionProvider client={client} user={{ id: "me", displayName: "Signed In" }}>
      <OwnerPicker title="Change primary owner" onChoose={onChoose} onClose={() => undefined} />
    </RegisterSessionProvider>,
  );
  return queries;
}

describe("the owner picker (UI-05)", () => {
  it("lists internal people through personType=internal and sends the chosen person's hub user id", async () => {
    const onChoose = vi.fn(async () => undefined);
    const queries = renderPicker(onChoose);
    const picker = await screen.findByTestId("owner-picker");
    expect(picker.getAttribute("role")).toBe("dialog");
    await waitFor(() => expect(queries.length).toBeGreaterThan(0));
    expect(queries.every((query) => query.kind === "person" && query.personType === "internal")).toBe(true);

    fireEvent.click(await screen.findByRole("option", { name: /Paired Person/ }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onChoose).toHaveBeenCalledWith("u-1"));
  });

  it("does not let an internal person with no hub user account be chosen", async () => {
    renderPicker(async () => undefined);
    await screen.findByRole("option", { name: /Paired Person/ });
    const unpaired = screen.queryByRole("option", { name: /Unpaired Person/ });
    // Either left out, or shown and marked as not available.
    if (unpaired) expect(unpaired.getAttribute("aria-disabled")).toBe("true");
  });
});
