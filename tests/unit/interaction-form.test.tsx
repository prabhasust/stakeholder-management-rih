// @vitest-environment jsdom
// F-016 T021 (web part; TS-10, TS-12, TS-27 form part, TS-33 form part; FR-013 to FR-016, FR-019, FR-028, NFR-UX-09,
// UI-02, UI-07 M-08, M-09, M-14, M-16, M-17): the interaction form, with the clients stubbed.
// - It shows the fields and the professional-and-factual reminder beside Notes and Stakeholder views.
// - Saving with a required field empty says so in words, moves focus to the first one, and sends nothing.
// - A save sends one create with the body the contract takes (type, occurredAt, subject, people, scope, sensitivity), and one
//   Idempotency-Key, and opens the new interaction's page.
// - "Log an interaction" from a person's timeline opens the form with that person already on it.
// - A refusal that names a field is shown beside it; not allowed, conflict, could-not-confirm and log-unavailable are said in words.
// - Editing sends only what changed on the version the page read (If-Match); a conflict says so and offers Reload.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InteractionForm } from "../../apps/web/src/features/interactions/InteractionForm";
import type { InteractionClient, InteractionView } from "../../apps/web/src/features/interactions/interaction-client";
import { InteractionSessionProvider } from "../../apps/web/src/features/interactions/interaction-session";
import type { RegisterClient } from "../../apps/web/src/features/register/register-client";
import { RegisterSessionProvider } from "../../apps/web/src/features/register/register-session";
import { RecordsProblem } from "../../apps/web/src/shared/records/records-client";
import { navigate } from "../../apps/web/src/shared/shell/routing";

afterEach(cleanup);
beforeEach(() => {
  window.history.replaceState({}, "", "/interactions/new");
  // jsdom has no matchMedia; the form asks it whether the screen is narrow. A wide screen is enough here.
  window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
});

const PERSON_ID = "5eed0002-0000-4000-8000-000000000001";
const ROLE_ID = "5eed0004-0000-4000-8000-000000000001";
const card = { id: PERSON_ID, kind: "person", displayName: "Alex Example", positionTitle: null, organisation: null, personType: "external", personStatus: "active", lastContact: null, primaryOwner: null, sensitivity: "general", archived: false, unverified: false };

function clients(overrides: { send?: ReturnType<typeof vi.fn>; view?: InteractionView } = {}) {
  const send = overrides.send ?? vi.fn(async () => ({ id: "5eed0003-0000-4000-8000-000000000999", version: "W/\"2\"" }));
  const register = {
    searchStakeholders: vi.fn(async () => ({ cards: [card], count: 1, pageSize: 25 })),
    getPersonRecord: vi.fn(async () => ({ ...card, details: { personType: "external" } })),
    listReferenceValues: vi.fn(async () => ({ values: [{ id: ROLE_ID, list: "role", name: "Policy setter", active: true, version: "1", side: "stakeholder" }], pageSize: 100 })),
  } as unknown as RegisterClient;
  const interaction = {
    getInteraction: vi.fn(async () => overrides.view),
    // F-015: a draft's form asks for role suggestions; these tests are about the form's other behaviour, so none are shown.
    listRoleSuggestions: vi.fn(async () => ({ suggestions: [], more: false })),
    newWriteAction: () => ({ idempotencyKey: crypto.randomUUID() }),
    sendWrite: send,
    getTimeline: vi.fn(),
    listInteractionTypes: vi.fn(async () => ({
      types: [{ code: "meeting", name: "Meeting" }, { code: "site-visit", name: "Site visit" }],
      creationChoices: [{ team: "network", sensitivities: ["general"] }], hiddenFields: [],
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

async function fillValidForm() {
  // The types arrive from the door, so the form is filled once they are there.
  await screen.findByRole("option", { name: "Meeting" });
  fireEvent.change(screen.getByLabelText(/^Subject/), { target: { value: "Planning update" } });
  fireEvent.change(screen.getByLabelText(/^Date and time/), { target: { value: "2026-12-06T10:30" } });
  fireEvent.change(screen.getByLabelText(/^Type/), { target: { value: "meeting" } });
  fireEvent.change(screen.getByLabelText(/^Team/), { target: { value: "network" } });
  fireEvent.change(screen.getByLabelText(/^Find a person/), { target: { value: "Alex" } });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  fireEvent.click(await screen.findByRole("button", { name: "Add Alex Example" }));
  fireEvent.change(await screen.findByLabelText(/^Role for Alex Example/), { target: { value: ROLE_ID } });
}

describe("the interaction form (UI-02)", () => {
  it("fr_013 shows the fields, never the word scope, and the reminder beside Notes and Stakeholder views", async () => {
    renderForm(clients());
    // The text boxes appear once the form knows which of them are hidden from the user.
    await screen.findByLabelText(/^Notes/);
    for (const label of ["Type", "Date and time", "Subject", "Summary", "Notes", "Decisions", "Outcomes", "Stakeholder views", "Team", "Sensitivity"]) {
      expect(screen.getByLabelText(new RegExp(`^${label}`))).toBeTruthy();
    }
    for (const label of ["Notes", "Stakeholder views"]) {
      const box = screen.getByLabelText(new RegExp(`^${label}`));
      expect(within(box.closest("[data-testid='form-field']") as HTMLElement).getByText("Keep this professional and factual. Write only what you would be happy for the person to read.")).toBeTruthy();
    }
    expect(screen.queryByText(/scope/i)).toBeNull();
  });

  it("fr_013 saving with the required fields empty says so in words, focuses the first, and sends nothing", async () => {
    const setup = clients();
    renderForm(setup);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Subject is needed.")).toBeTruthy();
    expect(screen.getByText("Date and time is needed.")).toBeTruthy();
    expect(screen.getByText("Type is needed.")).toBeTruthy();
    expect(screen.getByText("Team is needed.")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText(/^Type/));
    expect(setup.send).not.toHaveBeenCalled();
  });

  it("fr_013 a valid form sends one create with one Idempotency-Key and opens the new interaction", async () => {
    const setup = clients();
    renderForm(setup);
    await fillValidForm();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(setup.send).toHaveBeenCalledTimes(1));
    const [action, write] = setup.send.mock.calls[0] as [{ idempotencyKey: string }, { method: string; body: Record<string, unknown> }];
    expect(action.idempotencyKey).toMatch(/^[0-9a-f-]{36}$/);
    expect(write.method).toBe("POST");
    expect(write.body).toMatchObject({ type: "meeting", subject: "Planning update", people: [{ person: PERSON_ID, role: ROLE_ID }], scope: "network", sensitivity: "general" });
    expect(String(write.body.occurredAt)).toMatch(/^2026-12-0[5-6]T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(write.body).not.toHaveProperty("status");
    await waitFor(() => expect(window.location.pathname).toBe("/interactions/5eed0003-0000-4000-8000-000000000999"));
  });

  it("fr_015 a second role for one person is a second row, and each row is one person and one role", async () => {
    const setup = clients();
    renderForm(setup);
    await fillValidForm();
    fireEvent.click(screen.getByRole("button", { name: "Add another role for Alex Example" }));
    expect(screen.getAllByLabelText(/^Role for Alex Example/)).toHaveLength(2);
  });

  it("fr_025 opened from a person's timeline the person is already on the form", async () => {
    window.history.replaceState({}, "", `/interactions/new?person=${PERSON_ID}`);
    const setup = clients();
    renderForm(setup);
    expect(await screen.findByLabelText(/^Role for Alex Example/)).toBeTruthy();
  });

  it("fr_028 Cancel on a new interaction goes back to the page the user came from (T056)", async () => {
    window.history.replaceState({}, "", `/stakeholders/people/${PERSON_ID}`);
    navigate(`/interactions/new?person=${PERSON_ID}`);
    renderForm(clients());
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(window.location.pathname).toBe(`/stakeholders/people/${PERSON_ID}`));
  });

  it("fr_028 Cancel on a form that was the first page opened goes to Interactions (T056)", async () => {
    window.history.replaceState(null, "", "/interactions/new");
    renderForm(clients());
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(window.location.pathname).toBe("/interactions"));
  });

  it("fr_028 a refusal that names a field is shown beside it, in words", async () => {
    const send = vi.fn(async () => { throw new RecordsProblem("bad_request", "people"); });
    renderForm(clients({ send }));
    await fillValidForm();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const grid = await screen.findByTestId("people-grid");
    expect(await within(grid).findByText("Choose a person and a role from the list.")).toBeTruthy();
  });

  it("fr_021 a save that would break the confirm rule says which rule, beside the people (T053)", async () => {
    const sentence = "Add at least one person from your organisation before you confirm.";
    renderForm(clients({ send: vi.fn(async () => { throw new RecordsProblem("bad_request", "people", undefined, sentence); }) }));
    await fillValidForm();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await within(screen.getByTestId("people-grid")).findByText(sentence)).toBeTruthy();
  });

  it.each([
    ["not_allowed","You can't log or change interactions with your role. Ask your team lead if you need to."],
    ["outcome_unknown", "The hub could not confirm the change. Open the interaction again to check."],
    ["unavailable", "The hub could not save this change. Nothing was changed. Try again."],
  ] as const)("fr_028 a %s refusal is said in words, with no code", async (kind, words) => {
    renderForm(clients({ send: vi.fn(async () => { throw new RecordsProblem(kind); }) }));
    await fillValidForm();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const alert = await screen.findByTestId("save-problem");
    expect(alert.textContent).toContain(words);
    expect(alert.textContent).not.toMatch(/\b(403|412|503|urn:|not_allowed)\b/);
  });
});

const optionsOf = (label: RegExp) => within(screen.getByLabelText(label)).getAllByRole("option").map((option) => option.textContent);

describe("the types the form offers (FR-026, T043)", () => {
  it("fr_026 sc_009 offers exactly the types the door lists, one the administrator added included", async () => {
    renderForm(clients());
    await screen.findByRole("option", { name: "Site visit" });
    expect(optionsOf(/^Type/)).toEqual(["Choose a type", "Meeting", "Site visit"]);
  });

  it("fr_026 a retired type the interaction holds stays chosen, marked retired", async () => {
    renderForm(clients({ view: { ...VIEW, type: { code: "fax", name: "Fax", retired: true } } }), { editId: VIEW.id });
    await screen.findByRole("option", { name: "Site visit" });
    expect(optionsOf(/^Type/)).toContain("Fax (retired)");
    expect((screen.getByLabelText(/^Type/) as HTMLSelectElement).value).toBe("fax");
  });

  it("fr_026 when the types cannot be listed the form says so and offers to try again", async () => {
    const setup = clients();
    const list = vi.mocked(setup.interaction.listInteractionTypes);
    list.mockRejectedValueOnce(new RecordsProblem("unavailable"));
    renderForm(setup);
    expect(await screen.findByText("The types and your teams could not be listed right now.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("option", { name: "Site visit" })).toBeTruthy();
  });
});

const SIDED_ROLES = [
  { id: ROLE_ID, list: "role", name: "Policy setter", active: true, version: "1", side: "stakeholder" },
  { id: "5eed0004-0000-4000-8000-000000000009", list: "role", name: "Meeting lead", active: true, version: "1", side: "client" },
];
const STAFF_ID = "5eed0002-0000-4000-8000-000000000002";

describe("the roles offered for each person (FR-015, Story 3 sc. 3, T044)", () => {
  async function addFound(found: object) {
    const setup = clients();
    vi.mocked(setup.register.listReferenceValues).mockResolvedValue({ values: SIDED_ROLES, pageSize: 100 } as never);
    vi.mocked(setup.register.searchStakeholders).mockResolvedValue({ cards: [found], count: 1, pageSize: 25 } as never);
    renderForm(setup);
    fireEvent.change(screen.getByLabelText(/^Find a person/), { target: { value: "Alex" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    fireEvent.click(await screen.findByRole("button", { name: `Add ${(found as { displayName: string }).displayName}` }));
  }

  it("fr_015 an external person is offered stakeholder-side roles only", async () => {
    await addFound(card);
    await screen.findByRole("option", { name: "Policy setter" });
    expect(optionsOf(/^Role for Alex Example/)).toEqual(["Choose a role", "Policy setter"]);
  });

  it("fr_015 an internal person is offered client-side roles only", async () => {
    await addFound({ ...card, id: STAFF_ID, displayName: "Sam Staff", personType: "internal" });
    await screen.findByRole("option", { name: "Meeting lead" });
    expect(optionsOf(/^Role for Sam Staff/)).toEqual(["Choose a role", "Meeting lead"]);
  });

  it("fr_015 a person already on the interaction is offered their own side's roles", async () => {
    const view = { ...VIEW, people: [{ ...VIEW.people[0], personType: "internal" as const, links: [{ linkId: "5eed0005-0000-4000-8000-000000000001", roleId: SIDED_ROLES[1].id }] }] };
    const setup = clients({ view });
    vi.mocked(setup.register.listReferenceValues).mockResolvedValue({ values: SIDED_ROLES, pageSize: 100 } as never);
    renderForm(setup, { editId: VIEW.id });
    await screen.findByRole("option", { name: "Meeting lead" });
    expect(optionsOf(/^Role for Alex Example/)).toEqual(["Choose a role", "Meeting lead"]);
  });
});

const VIEW: InteractionView = {
  id: "5eed0003-0000-4000-8000-000000000042", version: "W/\"7\"", type: { code: "meeting", name: "Meeting", retired: false },
  occurredAt: "2026-12-01T01:00:00.000Z", subject: "Earlier subject", status: "draft", owner: { id: "me", displayName: "Signed In" },
  sensitivity: "general", removal: null,
  fields: { summary: "Earlier summary", notes: null, decisions: null, outcomes: null, stakeholderViews: null }, maskedFields: ["notes", "stakeholderViews"],
  topics: [], people: [{ id: PERSON_ID, displayName: "Alex Example", organisationName: null, roles: [{ id: ROLE_ID, name: "Policy setter", retired: false }], links: [{ linkId: "5eed0005-0000-4000-8000-000000000001", roleId: ROLE_ID }] }],
  source: null, allowedActions: ["view", "edit"],
  interactionActions: { mayEdit: true, mayConfirm: true, maySoftDelete: false, mayArchive: false, mayRestore: false, followUpPlaces: [] },
};

const ROLE_NEEDED = "Every person needs a role. Choose a role or remove: Alex Example.";

describe("no person is dropped for want of a role (FR-013, FR-017, FR-021, Story 4 sc. 4, T047)", () => {
  const draftWithRoleLess: InteractionView = {
    ...VIEW, people: [], peopleWithoutRole: [{ id: PERSON_ID, displayName: "Alex Example", organisationName: null, personType: "external" }],
  };
  const saved = () => vi.fn(async () => ({ id: VIEW.id, version: "W/\"8\"" }));

  it("fr_013 a new interaction with a row that has no role is not sent, and the form says why", async () => {
    const setup = clients();
    renderForm(setup);
    await fillValidForm();
    fireEvent.click(screen.getByRole("button", { name: "Add another role for Alex Example" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await within(screen.getByTestId("people-grid")).findByText(ROLE_NEEDED)).toBeTruthy();
    expect(setup.send).not.toHaveBeenCalled();
  });

  it("fr_017 a draft's person with no role is a row of the edit form, and their role can be added", async () => {
    const setup = clients({ view: draftWithRoleLess, send: saved() });
    renderForm(setup, { editId: VIEW.id });
    await screen.findByRole("option", { name: "Policy setter" });
    fireEvent.change(screen.getByLabelText(/^Role for Alex Example/), { target: { value: ROLE_ID } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(setup.send).toHaveBeenCalledTimes(1));
    const [, write] = setup.send.mock.calls[0] as unknown as [unknown, { body: Record<string, unknown> }];
    expect(write.body).toEqual({ people: [{ person: PERSON_ID, role: ROLE_ID }] });
  });

  it("fr_021 another change is not saved while that row has no role", async () => {
    const setup = clients({ view: draftWithRoleLess, send: saved() });
    renderForm(setup, { editId: VIEW.id });
    fireEvent.change(await screen.findByDisplayValue("Earlier subject"), { target: { value: "Later subject" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText(ROLE_NEEDED)).toBeTruthy();
    expect(setup.send).not.toHaveBeenCalled();
  });

  it("fr_013 removing the row is a change the user made, and is sent", async () => {
    const setup = clients({ view: draftWithRoleLess, send: saved() });
    renderForm(setup, { editId: VIEW.id });
    fireEvent.click(await screen.findByRole("button", { name: "Remove Alex Example" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(setup.send).toHaveBeenCalledTimes(1));
    const [, write] = setup.send.mock.calls[0] as unknown as [unknown, { body: Record<string, unknown> }];
    expect(write.body).toEqual({ people: [] });
  });
});

/** Zones far from Canberra on both sides, and Canberra itself: the form must behave the same in each. */
const BROWSER_ZONES = ["Australia/Perth", "America/New_York", "Australia/Sydney"];

describe.each(BROWSER_ZONES)("Date and time is Canberra time with the browser in %s (FR-028, T049)", (zone) => {
  const machineZone = process.env.TZ;
  beforeEach(() => { process.env.TZ = zone; });
  afterEach(() => {
    if (machineZone === undefined) delete process.env.TZ;
    else process.env.TZ = machineZone;
  });

  it("fr_028 a new interaction is sent as the instant the typed time names in Canberra", async () => {
    const setup = clients();
    renderForm(setup);
    await fillValidForm();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(setup.send).toHaveBeenCalledTimes(1));
    const [, write] = setup.send.mock.calls[0] as unknown as [unknown, { body: Record<string, unknown> }];
    // 10:30 am on 6 Dec in Canberra (daylight time, UTC+11).
    expect(write.body.occurredAt).toBe("2026-12-05T23:30:00.000Z");
  });

  it("fr_028 an interaction is shown at its Canberra time, and a new time is read as Canberra time", async () => {
    const setup = clients({ view: VIEW, send: vi.fn(async () => ({ id: VIEW.id, version: "W/\"8\"" })) });
    renderForm(setup, { editId: VIEW.id });
    await screen.findByDisplayValue("Earlier subject");
    const box = screen.getByLabelText(/^Date and time/) as HTMLInputElement;
    expect(box.value).toBe("2026-12-01T12:00");
    // A winter time (standard time, UTC+10).
    fireEvent.change(box, { target: { value: "2026-06-15T09:00" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(setup.send).toHaveBeenCalledTimes(1));
    const [, write] = setup.send.mock.calls[0] as unknown as [unknown, { body: Record<string, unknown> }];
    expect(write.body).toEqual({ occurredAt: "2026-06-14T23:00:00.000Z" });
  });
});

describe("editing an interaction (UI-02, FR-019)", () => {
  it("fr_019 shows what is held, sends only what changed on the version read, and keeps the hidden boxes out of the change", async () => {
    const setup = clients({ view: VIEW, send: vi.fn(async () => ({ id: VIEW.id, version: "W/\"8\"" })) });
    renderForm(setup, { editId: VIEW.id });
    const subject = await screen.findByDisplayValue("Earlier subject");
    fireEvent.change(subject, { target: { value: "Later subject" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(setup.send).toHaveBeenCalledTimes(1));
    const [, write] = setup.send.mock.calls[0] as [unknown, { method: string; id: string; ifMatch: string; body: Record<string, unknown> }];
    expect([write.method, write.id, write.ifMatch]).toEqual(["PATCH", VIEW.id, VIEW.version]);
    expect(write.body).toEqual({ subject: "Later subject" });
  });

  it("fr_019 a masked box is shown as hidden and cannot be changed", async () => {
    renderForm(clients({ view: VIEW }), { editId: VIEW.id });
    await screen.findByDisplayValue("Earlier subject");
    const notes = screen.getByLabelText(/^Notes/) as HTMLTextAreaElement;
    expect(notes.disabled).toBe(true);
    expect(notes.value).toBe("");
    expect(screen.getAllByText("Hidden").length).toBeGreaterThan(0);
  });

  it("fr_017 a conflict says someone changed it first and offers Reload", async () => {
    const setup = clients({ view: VIEW, send: vi.fn(async () => { throw new RecordsProblem("conflict"); }) });
    renderForm(setup, { editId: VIEW.id });
    fireEvent.change(await screen.findByDisplayValue("Earlier subject"), { target: { value: "Later subject" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const alert = await screen.findByTestId("save-problem");
    expect(alert.textContent).toContain("Someone changed this interaction first. Nothing was changed. Reload to see their change.");
    expect(screen.getByRole("button", { name: "Reload" })).toBeTruthy();
  });
});
