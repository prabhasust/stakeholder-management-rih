// @vitest-environment jsdom
// F-015 T015 (TS-19; FR-007, FR-016, NFR-UX-10): the role lens choice for the signed-in session. It is kept across pages and
// a reload, cleared at sign-out, kept when the chosen role is retired or renamed meanwhile, dropped only when the backend says
// the id is no role, and never put in the address.
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RecordsProblem } from "../records/records-client";
import { clearSessionMarks, ROLE_LENS_KEY } from "../shell/browser-marks";
import type { RoleLensChoices, RoleLensClient } from "./role-lens-client";
import { RoleLens } from "./RoleLens";
import { RoleLensProvider, useRoleLens } from "./role-lens-session";

/** A click, as the person's tap on a control (the repository holds no user-event package, so fireEvent stands in). */
const userEvent = { click: async (element: Element) => { fireEvent.click(element); } };

const OWNER = "11111111-1111-4111-8111-111111111111";
const REGULATOR = "22222222-2222-4222-8222-222222222222";
const DISTRIBUTOR = "33333333-3333-4333-8333-333333333333";

const roles = (overrides: Partial<RoleLensChoices> = {}): RoleLensChoices => ({
  internalRoles: [{ id: DISTRIBUTOR, name: "Distributor", retired: false }],
  externalRoles: [{ id: OWNER, name: "Owner", retired: false }, { id: REGULATOR, name: "Regulator", retired: false }],
  ...overrides,
});

const clientOf = (answer: (chosen: Parameters<RoleLensClient["getChoices"]>[0]) => Promise<RoleLensChoices>): RoleLensClient => ({ getChoices: vi.fn(answer) });

/** Shows the chosen ids as text, so a test can read the session's choice. */
function Choice() {
  const { choice } = useRoleLens();
  return <p data-testid="choice">{`${choice.internalRole ?? "any"}|${choice.externalRole ?? "any"}`}</p>;
}

const app = (client: RoleLensClient) => (
  <RoleLensProvider client={client}><RoleLens /><Choice /></RoleLensProvider>
);

beforeEach(() => { window.sessionStorage.clear(); });
afterEach(cleanup);

describe("TS-19 the lens choice for the session", () => {
  it("fr_007 starts at All contexts and keeps a choice across a reload of the page", async () => {
    const client = clientOf(async () => roles());
    const first = render(app(client));
    expect(screen.getByTestId("choice").textContent).toBe("any|any");
    await userEvent.click(await screen.findByRole("radio", { name: "Regulator" }));
    expect(screen.getByTestId("choice").textContent).toBe(`any|${REGULATOR}`);
    first.unmount();
    // A reload: a new provider reads the mark again.
    render(app(client));
    expect(screen.getByTestId("choice").textContent).toBe(`any|${REGULATOR}`);
    expect(await screen.findByRole("radio", { name: "Regulator", checked: true })).toBeTruthy();
  });

  it("fr_007 keeps the choice while the person moves between pages (the provider stays mounted)", async () => {
    const client = clientOf(async () => roles());
    const { rerender } = render(app(client));
    await userEvent.click(await screen.findByRole("radio", { name: "Owner" }));
    rerender(app(client));
    expect(screen.getByTestId("choice").textContent).toBe(`any|${OWNER}`);
  });

  it("fr_007 signing out clears it: the next session starts at All contexts", async () => {
    const client = clientOf(async () => roles());
    const first = render(app(client));
    await userEvent.click(await screen.findByRole("radio", { name: "Distributor" }));
    expect(window.sessionStorage.getItem(ROLE_LENS_KEY)).not.toBeNull();
    first.unmount();
    clearSessionMarks();
    expect(window.sessionStorage.getItem(ROLE_LENS_KEY)).toBeNull();
    render(app(client));
    expect(screen.getByTestId("choice").textContent).toBe("any|any");
  });

  it("fr_007 'All contexts' leaves nothing in the session mark, as comfortable density leaves nothing", async () => {
    render(app(clientOf(async () => roles())));
    await userEvent.click(await screen.findByRole("radio", { name: "Owner" }));
    await userEvent.click(screen.getByRole("button", { name: "All contexts" }));
    expect(window.sessionStorage.getItem(ROLE_LENS_KEY)).toBeNull();
  });

  it("fr_016 a chosen role that is retired meanwhile stays chosen and is shown with Retired", async () => {
    window.sessionStorage.setItem(ROLE_LENS_KEY, JSON.stringify({ internalRole: null, externalRole: REGULATOR }));
    const client = clientOf(async () => roles({ externalRoles: [{ id: OWNER, name: "Owner", retired: false }, { id: REGULATOR, name: "Regulator", retired: true }] }));
    render(app(client));
    expect(await screen.findByRole("radio", { name: "Regulator Retired", checked: true })).toBeTruthy();
    expect(screen.getByTestId("choice").textContent).toBe(`any|${REGULATOR}`);
    // The chosen ids are what the backend is asked with, so it can keep the retired role in the list.
    expect(client.getChoices).toHaveBeenCalledWith({ internalRole: null, externalRole: REGULATOR });
  });

  it("fr_016 a chosen role that is renamed meanwhile stays chosen and shows its new name", async () => {
    window.sessionStorage.setItem(ROLE_LENS_KEY, JSON.stringify({ internalRole: null, externalRole: OWNER }));
    render(app(clientOf(async () => roles({ externalRoles: [{ id: OWNER, name: "Lead owner", retired: false }, { id: REGULATOR, name: "Regulator", retired: false }] }))));
    expect(await screen.findByRole("radio", { name: "Lead owner", checked: true })).toBeTruthy();
    expect(screen.queryByRole("radio", { name: "Owner" })).toBeNull();
  });

  it("fr_007 an id the backend says is no role is removed from the choice and the roles are asked for again", async () => {
    window.sessionStorage.setItem(ROLE_LENS_KEY, JSON.stringify({ internalRole: null, externalRole: OWNER }));
    const client = clientOf(async (chosen) => {
      if (chosen.externalRole !== null) throw new RecordsProblem("bad_request", "externalRole");
      return roles();
    });
    render(app(client));
    await waitFor(() => expect(screen.getByTestId("choice").textContent).toBe("any|any"));
    expect(window.sessionStorage.getItem(ROLE_LENS_KEY)).toBeNull();
    expect(await screen.findByRole("radio", { name: "Owner" })).toBeTruthy();
  });

  it("fr_007 the choice is never in the address", async () => {
    const before = window.location.href;
    render(app(clientOf(async () => roles())));
    await userEvent.click(await screen.findByRole("radio", { name: "Regulator" }));
    expect(window.location.href).toBe(before);
    expect(window.location.search).toBe("");
    expect(window.location.hash).toBe("");
  });

  it("fr_007 a mark that holds anything but the two ids is read as All contexts", () => {
    window.sessionStorage.setItem(ROLE_LENS_KEY, JSON.stringify({ internalRole: "Distributor", externalRole: null }));
    render(app(clientOf(async () => roles())));
    expect(screen.getByTestId("choice").textContent).toBe("any|any");
  });
});
