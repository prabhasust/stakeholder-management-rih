// @vitest-environment jsdom
// F-015 T021 (TS-04, TS-26; FR-004, FR-008, NFR-UX-09): the restore list sends the chosen roles, says W-08 when a role is chosen
// and nothing matches, W-10 with Try again when the hub is busy, and sends no lens at All contexts.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RemovedInteractionsPage } from "../../features/interactions/RemovedInteractionsPage";
import type { InteractionClient } from "../../features/interactions/interaction-client";
import { InteractionSessionProvider } from "../../features/interactions/interaction-session";
import { RecordsProblem } from "../records/records-client";
import { ROLE_LENS_KEY } from "../shell/browser-marks";
import type { RoleLensClient } from "./role-lens-client";
import { RoleLensProvider } from "./role-lens-session";

const REGULATOR = "22222222-2222-4222-8222-222222222222";
const roles: RoleLensClient = {
  getChoices: async () => ({ internalRoles: [], externalRoles: [{ id: REGULATOR, name: "Regulator", retired: false }] }),
};

function show(list: InteractionClient["listRemovedInteractions"]) {
  const client = { newWriteAction: vi.fn(), listRemovedInteractions: list } as unknown as InteractionClient;
  return render(
    <InteractionSessionProvider client={client}>
      <RoleLensProvider client={roles}><RemovedInteractionsPage removal="soft-deleted" /></RoleLensProvider>
    </InteractionSessionProvider>,
  );
}

beforeEach(() => { window.sessionStorage.clear(); });
afterEach(cleanup);

describe("TS-04 the restore list with the lens", () => {
  it("fr_004 asks with the chosen role, and with no lens argument at All contexts", async () => {
    const list = vi.fn(async () => ({ items: [], complete: true }));
    show(list as unknown as InteractionClient["listRemovedInteractions"]);
    await screen.findByTestId("empty-state");
    expect(list).toHaveBeenLastCalledWith("soft-deleted", undefined);
    fireEvent.click(await screen.findByRole("radio", { name: "Regulator" }));
    await vi.waitFor(() => expect(list).toHaveBeenLastCalledWith("soft-deleted", undefined, { externalRole: REGULATOR }));
  });

  it("fr_008 a chosen role with no removed interaction says W-08, not 'Nothing to restore'", async () => {
    window.sessionStorage.setItem(ROLE_LENS_KEY, JSON.stringify({ internalRole: null, externalRole: REGULATOR }));
    show((async () => ({ items: [], complete: true })) as unknown as InteractionClient["listRemovedInteractions"]);
    expect((await screen.findByTestId("empty-state")).textContent).toContain("None of the records you can see had someone in the chosen role.");
  });

  it("nfr_ux_09 a busy answer with a role chosen shows W-10 and Try again", async () => {
    window.sessionStorage.setItem(ROLE_LENS_KEY, JSON.stringify({ internalRole: null, externalRole: REGULATOR }));
    let calls = 0;
    show((async () => {
      calls += 1;
      if (calls === 1) throw new RecordsProblem("throttled");
      return { items: [], complete: true };
    }) as unknown as InteractionClient["listRemovedInteractions"]);
    expect((await screen.findByTestId("role-lens-busy")).textContent).toContain("The hub is busy right now");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByTestId("empty-state")).toBeTruthy();
  });
});
