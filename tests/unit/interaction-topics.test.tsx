// @vitest-environment jsdom
// F-016 T033 (web part; TS-26; FR-027, FS-DM-06, BRU-09): the topic choice on the interaction form.
// - The form offers the active topics of the `topic` list, and only those, under "Topics"; a chosen one is a removable
//   chip (design-system.md 12.4).
// - A save sends the chosen topics as `topics` on a new interaction.
// - An interaction that holds a retired topic shows it chosen and marked "(retired)", keeps it when nothing about topics
//   changes (no `topics` in the change), and drops it only when the user removes it (the whole new list is sent).
// - The form's titled sections and the icon on the people error (design-system.md 12.4).
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InteractionForm } from "../../apps/web/src/features/interactions/InteractionForm";
import type { InteractionClient, InteractionView } from "../../apps/web/src/features/interactions/interaction-client";
import { InteractionSessionProvider } from "../../apps/web/src/features/interactions/interaction-session";
import type { RegisterClient } from "../../apps/web/src/features/register/register-client";
import { RegisterSessionProvider } from "../../apps/web/src/features/register/register-session";

afterEach(cleanup);
beforeEach(() => {
  window.history.replaceState({}, "", "/interactions/new");
  window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
});

const PERSON_ID = "5eed0002-0000-4000-8000-000000000001";
const ROLE_ID = "5eed0004-0000-4000-8000-000000000001";
const ACTIVE_TOPIC = "5eed0006-0000-4000-8000-000000000001";
const OTHER_ACTIVE_TOPIC = "5eed0006-0000-4000-8000-000000000002";
const RETIRED_TOPIC = "5eed0006-0000-4000-8000-000000000003";
const card = { id: PERSON_ID, kind: "person", displayName: "Alex Example", positionTitle: null, organisation: null, personType: "external", personStatus: "active", lastContact: null, primaryOwner: null, sensitivity: "general", archived: false, unverified: false };

/** The `topic` list as the door gives it with retired values left out; any other list is the one role. */
function listOf(list: string) {
  const topics = [
    { id: ACTIVE_TOPIC, list: "topic", name: "Grid planning", active: true, version: "1" },
    { id: OTHER_ACTIVE_TOPIC, list: "topic", name: "Safety reviews", active: true, version: "1" },
  ];
  return list === "topic" ? topics : [{ id: ROLE_ID, list: "role", name: "Policy setter", active: true, version: "1", side: "stakeholder" }];
}

function clients(view?: InteractionView) {
  const send = vi.fn(async () => ({ id: "5eed0003-0000-4000-8000-000000000999", version: "W/\"2\"" }));
  const register = {
    searchStakeholders: vi.fn(async () => ({ cards: [card], count: 1, pageSize: 25 })),
    getPersonRecord: vi.fn(async () => card),
    listReferenceValues: vi.fn(async (list: string) => ({ values: listOf(list), pageSize: 100 })),
  } as unknown as RegisterClient;
  const interaction = {
    getInteraction: vi.fn(async () => view),
    // F-015: a draft's form asks for role suggestions; these tests are about topics, so none are shown.
    listRoleSuggestions: vi.fn(async () => ({ suggestions: [], more: false })),
    newWriteAction: () => ({ idempotencyKey: crypto.randomUUID() }),
    sendWrite: send,
    getTimeline: vi.fn(),
    listInteractionTypes: vi.fn(async () => ({
      types: [{ code: "meeting", name: "Meeting" }], creationChoices: [{ team: "network", sensitivities: ["general"] }], hiddenFields: [],
    })),
  } as unknown as InteractionClient;
  return { register, interaction, send };
}

function renderForm(setup: ReturnType<typeof clients>, props: { editId?: string } = {}) {
  return render(
    <RegisterSessionProvider client={setup.register} user={{ id: "me", displayName: "Signed In" }}>
      <InteractionSessionProvider client={setup.interaction}>
        <InteractionForm {...props} />
      </InteractionSessionProvider>
    </RegisterSessionProvider>,
  );
}

const VIEW: InteractionView = {
  id: "5eed0003-0000-4000-8000-000000000042", version: "W/\"7\"", type: { code: "meeting", name: "Meeting", retired: false },
  occurredAt: "2026-12-01T01:00:00.000Z", subject: "Earlier subject", status: "draft", owner: { id: "me", displayName: "Signed In" },
  sensitivity: "general", removal: null,
  fields: { summary: null, notes: null, decisions: null, outcomes: null, stakeholderViews: null }, maskedFields: [],
  topics: [{ id: RETIRED_TOPIC, name: "Old programme", retired: true }],
  people: [{ id: PERSON_ID, displayName: "Alex Example", organisationName: null, roles: [{ id: ROLE_ID, name: "Policy setter", retired: false }], links: [{ linkId: "5eed0005-0000-4000-8000-000000000001", roleId: ROLE_ID }] }],
  source: null, allowedActions: ["view", "edit"],
  interactionActions: { mayEdit: true, mayConfirm: true, maySoftDelete: false, mayArchive: false, mayRestore: false, followUpPlaces: [] },
};

describe("the topic choice on the interaction form (TS-26)", () => {
  it("fr_027 offers the active topics under Topics, and no retired one", async () => {
    renderForm(clients());
    const add = await screen.findByRole("button", { name: "Add Grid planning" });
    expect(screen.getByRole("group", { name: "Topics" }).contains(add)).toBe(true);
    expect(screen.getByRole("button", { name: "Add Safety reviews" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Old programme/ })).toBeNull();
  });

  it("fr_027 a chosen topic is a removable chip, and focus follows what was chosen", async () => {
    renderForm(clients());
    fireEvent.click(await screen.findByRole("button", { name: "Add Safety reviews" }));
    const remove = screen.getByRole("button", { name: "Remove Safety reviews" });
    expect(document.activeElement).toBe(remove);
    expect(screen.queryByRole("button", { name: "Add Safety reviews" })).toBeNull();
    fireEvent.click(remove);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Add Safety reviews" }));
    expect(screen.queryByRole("button", { name: "Remove Safety reviews" })).toBeNull();
  });

  it("design_12_4 the form's fields sit in titled sections", async () => {
    renderForm(clients());
    await screen.findByRole("group", { name: "Topics" });
    for (const name of ["About the interaction", "People", "What happened", "Topics", "Source"]) {
      expect(screen.getByRole("group", { name })).toBeTruthy();
    }
  });

  it("design_12_4 the people error carries an icon", async () => {
    renderForm(clients());
    fireEvent.change(await screen.findByLabelText(/^Find a person/), { target: { value: "Alex" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    fireEvent.click(await screen.findByRole("button", { name: "Add Alex Example" }));
    fireEvent.change(screen.getByLabelText(/^Subject/), { target: { value: "Planning update" } });
    fireEvent.change(screen.getByLabelText(/^Date and time/), { target: { value: "2026-12-06T10:30" } });
    fireEvent.change(screen.getByLabelText(/^Type/), { target: { value: "meeting" } });
    fireEvent.change(screen.getByLabelText(/^Team/), { target: { value: "network" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect((await screen.findByRole("alert")).querySelector('[data-icon="error"]')).not.toBeNull();
  });

  it("fr_027 sends the chosen topics on a new interaction", async () => {
    const setup = clients();
    renderForm(setup);
    fireEvent.click(await screen.findByRole("button", { name: "Add Safety reviews" }));
    fireEvent.change(screen.getByLabelText(/^Subject/), { target: { value: "Planning update" } });
    fireEvent.change(screen.getByLabelText(/^Date and time/), { target: { value: "2026-12-06T10:30" } });
    fireEvent.change(screen.getByLabelText(/^Type/), { target: { value: "meeting" } });
    fireEvent.change(screen.getByLabelText(/^Team/), { target: { value: "network" } });
    fireEvent.change(screen.getByLabelText(/^Find a person/), { target: { value: "Alex" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    fireEvent.click(await screen.findByRole("button", { name: "Add Alex Example" }));
    fireEvent.change(await screen.findByLabelText(/^Role for Alex Example/), { target: { value: ROLE_ID } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(setup.send).toHaveBeenCalledTimes(1));
    const [, write] = setup.send.mock.calls[0] as unknown as [unknown, { body: Record<string, unknown> }];
    expect(write.body.topics).toEqual([OTHER_ACTIVE_TOPIC]);
  });

  it("fr_027 a held retired topic is shown chosen and marked retired, and kept when topics are not touched", async () => {
    const setup = clients(VIEW);
    renderForm(setup, { editId: VIEW.id });
    expect(await screen.findByRole("button", { name: "Remove Old programme (retired)" })).toBeTruthy();
    fireEvent.change(screen.getByDisplayValue("Earlier subject"), { target: { value: "Later subject" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(setup.send).toHaveBeenCalledTimes(1));
    const [, write] = setup.send.mock.calls[0] as unknown as [unknown, { body: Record<string, unknown> }];
    expect(write.body).toEqual({ subject: "Later subject" });
  });

  it("fr_027 removing a held retired topic sends the whole new list", async () => {
    const setup = clients(VIEW);
    renderForm(setup, { editId: VIEW.id });
    fireEvent.click(await screen.findByRole("button", { name: "Remove Old programme (retired)" }));
    fireEvent.click(await screen.findByRole("button", { name: "Add Grid planning" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(setup.send).toHaveBeenCalledTimes(1));
    const [, write] = setup.send.mock.calls[0] as unknown as [unknown, { body: Record<string, unknown> }];
    expect(write.body).toEqual({ topics: [ACTIVE_TOPIC] });
  });
});
