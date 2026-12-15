// @vitest-environment jsdom
// F-015 T032 and T035 (TS-13; FR-011, FR-013, FR-014, NFR-UX-04, NFR-UX-10; contracts/role-lens-ui.md section 5): the role suggestions in
// the form of a draft, with the clients stubbed.
// - A suggestion with a role is a row with the role pre-filled, the "AI suggested" mark and "Confirm"; one with no role is a plain row.
// - An undecided row stops the save with the W-19 sentence naming the person; confirming it, picking a role or removing it decides it.
// - The save sends `suggestion` on each kept row and `rejectedSuggestions` for each removed row, and never a role source.
// - 503 on the load: W-18 with "Try again", no Save, what was typed is kept; a retry that answers brings the rows and Save.
// - `more`: W-21. A confirmed interaction asks for no suggestions.
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RecordsProblem } from "../../shared/records/records-client";
import { RegisterSessionProvider } from "../register/register-session";
import type { RegisterClient } from "../register/register-client";
import { InteractionForm } from "./InteractionForm";
import type { InteractionClient, InteractionView, RoleSuggestionList } from "./interaction-client";
import { InteractionSessionProvider } from "./interaction-session";

afterEach(cleanup);
beforeEach(() => {
  window.history.replaceState({}, "", "/interactions/x/edit");
  window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
});

const PERSON = "5eed0002-0000-4000-8000-000000000001";
const SUGGESTED_A = "5eed0002-0000-4000-8000-0000000000a1";
const SUGGESTED_B = "5eed0002-0000-4000-8000-0000000000b2";
const ROLE_REGULATOR = "5eed0004-0000-4000-8000-0000000000c1";
const ROLE_OWNER = "5eed0004-0000-4000-8000-0000000000c2";
const SUG_A = "5eed0023-0000-4000-8000-0000000000a1";
const SUG_B = "5eed0023-0000-4000-8000-0000000000b2";

const VIEW: InteractionView = {
  id: "5eed0003-0000-4000-8000-000000000042", version: "W/\"7\"", type: { code: "meeting", name: "Meeting", retired: false },
  occurredAt: "2026-12-01T01:00:00.000Z", subject: "A draft", status: "draft", owner: { id: "me", displayName: "Signed In" },
  sensitivity: "general", removal: null,
  fields: { summary: null, notes: null, decisions: null, outcomes: null, stakeholderViews: null }, maskedFields: [],
  topics: [], people: [{ id: PERSON, displayName: "Held Person", organisationName: null, personType: "external", roles: [{ id: ROLE_OWNER, name: "Owner", retired: false }], links: [{ linkId: "5eed0005-0000-4000-8000-000000000001", roleId: ROLE_OWNER }] }],
  source: null, allowedActions: ["view", "edit"],
  interactionActions: { mayEdit: true, mayConfirm: true, maySoftDelete: false, mayArchive: false, mayRestore: false, followUpPlaces: [] },
};

const LIST: RoleSuggestionList = {
  suggestions: [
    { suggestionId: SUG_A, person: { id: SUGGESTED_A, displayName: "Alex Suggested", organisationName: "Synthetic Org", personType: "external" }, role: { id: ROLE_REGULATOR, name: "Regulator", retired: false } },
    { suggestionId: SUG_B, person: { id: SUGGESTED_B, displayName: "Bo Suggested", organisationName: null, personType: "external" }, role: null },
  ],
  more: false,
};

function clients(options: { view?: InteractionView; list?: RoleSuggestionList | RecordsProblem } = {}) {
  const register = {
    searchStakeholders: vi.fn(async () => ({ cards: [], count: 0, pageSize: 25 })),
    getPersonRecord: vi.fn(),
    listReferenceValues: vi.fn(async (list: string) => ({
      values: list === "role"
        ? [{ id: ROLE_REGULATOR, list, name: "Regulator", active: true, version: "1", side: "stakeholder" }, { id: ROLE_OWNER, list, name: "Owner", active: true, version: "1", side: "stakeholder" }]
        : [],
      pageSize: 100,
    })),
  };
  const listRoleSuggestions = vi.fn(async () => {
    const answer = options.list ?? LIST;
    if (answer instanceof RecordsProblem) throw answer;
    return answer;
  });
  const interaction = {
    getInteraction: vi.fn(async () => options.view ?? VIEW),
    listRoleSuggestions,
    newWriteAction: () => ({ idempotencyKey: crypto.randomUUID() }),
    sendWrite: vi.fn(async () => ({ id: VIEW.id, version: "W/\"9\"" })),
    getTimeline: vi.fn(),
    listInteractionTypes: vi.fn(async () => ({ types: [{ code: "meeting", name: "Meeting" }], creationChoices: [{ team: "network", sensitivities: ["general"] }], hiddenFields: [] })),
  };
  return { register, interaction };
}
type Setup = ReturnType<typeof clients>;

async function openDraft(setup: Setup) {
  render(
    <RegisterSessionProvider client={setup.register as unknown as RegisterClient} user={{ id: "me", displayName: "Signed In" }}>
      <InteractionSessionProvider client={setup.interaction as unknown as InteractionClient}>
        <InteractionForm editId={VIEW.id} />
      </InteractionSessionProvider>
    </RegisterSessionProvider>,
  );
  await screen.findByDisplayValue("A draft");
}

const body = (setup: Setup) => (setup.interaction.sendWrite.mock.calls[0] as unknown as [unknown, { body: Record<string, unknown> }])[1].body;

describe("TS-13 the suggested rows of a draft's form (FR-014)", () => {
  it("fr_014 a suggestion with a role is a row with the role pre-filled, the AI suggested mark and Confirm; one with no role is plain", async () => {
    await openDraft(clients());
    const withRole = await screen.findByLabelText(/^Role for Alex Suggested/) as HTMLSelectElement;
    expect(withRole.value).toBe(ROLE_REGULATOR);
    expect(screen.getAllByTestId("ai-suggested-mark")).toHaveLength(1);
    expect(screen.getByText("AI suggested")).toBeTruthy();
    // What a screen reader says (W-17) is in the page, tied to the mark.
    expect(screen.getByText("Role suggested by AI. Confirm it, choose another role or remove the person.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Confirm the suggested role for Alex Suggested" })).toBeTruthy();
    const plain = screen.getByLabelText(/^Role for Bo Suggested/) as HTMLSelectElement;
    expect(plain.value).toBe("");
    expect(screen.queryByRole("button", { name: "Confirm the suggested role for Bo Suggested" })).toBeNull();
  });

  it("fr_014 saving with an undecided row sends nothing and says W-19 naming the people left", async () => {
    const setup = clients();
    await openDraft(setup);
    await screen.findByLabelText(/^Role for Alex Suggested/);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Every person needs a role. Choose a role or remove: Alex Suggested, Bo Suggested.")).toBeTruthy();
    expect(setup.interaction.sendWrite).not.toHaveBeenCalled();
  });

  it("fr_014 Confirm, a picked role and Remove decide rows; the save sends suggestion on kept rows, rejectedSuggestions on removed ones, no role source", async () => {
    const setup = clients();
    await openDraft(setup);
    fireEvent.click(await screen.findByRole("button", { name: "Confirm the suggested role for Alex Suggested" }));
    // Once confirmed the role is the person's own: the mark goes.
    expect(screen.queryByTestId("ai-suggested-mark")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Remove Bo Suggested" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(setup.interaction.sendWrite).toHaveBeenCalledTimes(1));
    const sent = body(setup);
    expect(sent.people).toEqual(expect.arrayContaining([{ person: SUGGESTED_A, role: ROLE_REGULATOR, suggestion: SUG_A }, { person: PERSON, role: ROLE_OWNER }]));
    expect(sent.rejectedSuggestions).toEqual([SUG_B]);
    expect(JSON.stringify(sent)).not.toMatch(/roleSource/);
  });

  it("fr_014 picking another role for a suggested row decides it and sends that role with the suggestion", async () => {
    const setup = clients();
    await openDraft(setup);
    fireEvent.change(await screen.findByLabelText(/^Role for Bo Suggested/), { target: { value: ROLE_OWNER } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm the suggested role for Alex Suggested" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(setup.interaction.sendWrite).toHaveBeenCalledTimes(1));
    expect(body(setup).people).toEqual(expect.arrayContaining([{ person: SUGGESTED_B, role: ROLE_OWNER, suggestion: SUG_B }]));
  });

  it("fr_014 on a 503 the form says W-18 with Try again, offers no Save, keeps what was typed; a retry that answers brings the rows and Save", async () => {
    const setup = clients({ list: new RecordsProblem("unavailable") });
    await openDraft(setup);
    fireEvent.change(screen.getByLabelText(/^Subject/), { target: { value: "Typed subject" } });
    expect(await screen.findByText("Suggested people could not be loaded, so this draft cannot be saved yet. Your changes are still here. Try again.")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Save" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByTestId("ai-suggested-mark")).toBeNull();
    setup.interaction.listRoleSuggestions.mockResolvedValueOnce(LIST);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await screen.findByLabelText(/^Role for Alex Suggested/);
    expect((screen.getByRole("button", { name: "Save" }) as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByLabelText(/^Subject/) as HTMLInputElement).value).toBe("Typed subject");
  });

  it("fr_014 more suggestions waiting say W-21 under the people", async () => {
    await openDraft(clients({ list: { ...LIST, more: true } }));
    expect(await screen.findByText("There are more suggested people. Save, then edit this draft again to see them.")).toBeTruthy();
  });

  it("fr_014 a confirmed interaction asks for no suggestions", async () => {
    const setup = clients({ view: { ...VIEW, status: "confirmed" } });
    await openDraft(setup);
    expect(setup.interaction.listRoleSuggestions).not.toHaveBeenCalled();
  });
});
