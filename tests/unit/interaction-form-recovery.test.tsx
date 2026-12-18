// @vitest-environment jsdom
// F-016 PR review pass 1, findings 3, 7 and 8 (FR-017, FR-021, FR-025, FR-028, NFR-002, WCAG 2.4.3 and 4.1.3): what the
// interaction form does when something goes wrong, with the clients stubbed.
// - Reload after a save conflict keeps what was typed, says what changed meanwhile and clears the conflict message.
// - Roles and topics say they are loading, or that they failed, with a way to try again.
// - The person the form was opened for is never left out without the user being told.
// - Each refusal is worded for what it refuses, announced, and the field at fault gets focus.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InteractionForm } from "../../apps/web/src/features/interactions/InteractionForm";
import type { InteractionClient, InteractionTypeList, InteractionView } from "../../apps/web/src/features/interactions/interaction-client";
import { InteractionSessionProvider } from "../../apps/web/src/features/interactions/interaction-session";
import type { RegisterClient } from "../../apps/web/src/features/register/register-client";
import { RegisterSessionProvider } from "../../apps/web/src/features/register/register-session";
import { RecordsProblem } from "../../apps/web/src/shared/records/records-client";

afterEach(cleanup);
beforeEach(() => {
  window.history.replaceState({}, "", "/interactions/new");
  window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
});

const PERSON_ID = "5eed0002-0000-4000-8000-000000000001";
const OTHER_ID = "5eed0002-0000-4000-8000-000000000002";
const ROLE_ID = "5eed0004-0000-4000-8000-000000000001";
const TOPIC_ID = "5eed0006-0000-4000-8000-000000000001";
const card = { id: PERSON_ID, displayName: "Alex Example", personType: "external" };
const personRecord = { ...card, details: { personType: "external" } };

const VIEW: InteractionView = {
  id: "5eed0003-0000-4000-8000-000000000042", version: "W/\"7\"", type: { code: "meeting", name: "Meeting", retired: false },
  // Seconds are held although the box shows minutes only.
  occurredAt: "2026-12-01T01:00:42.500Z", subject: "Earlier subject", status: "draft", owner: { id: "me", displayName: "Signed In" },
  sensitivity: "general", removal: null,
  fields: { summary: "Earlier summary", notes: null, decisions: null, outcomes: null, stakeholderViews: null }, maskedFields: ["notes", "stakeholderViews"],
  topics: [], people: [{ id: PERSON_ID, displayName: "Alex Example", organisationName: null, personType: "external", roles: [{ id: ROLE_ID, name: "Policy setter", retired: false }], links: [{ linkId: "5eed0005-0000-4000-8000-000000000001", roleId: ROLE_ID }] }],
  source: null, allowedActions: ["view", "edit"],
  interactionActions: { mayEdit: true, mayConfirm: true, maySoftDelete: false, mayArchive: false, mayRestore: false, followUpPlaces: [] },
};

const referenceValues = async (list: string) => ({
  values: list === "role"
    ? [{ id: ROLE_ID, list, name: "Policy setter", active: true, version: "1", side: "stakeholder" }]
    : [{ id: TOPIC_ID, list, name: "Gas transition", active: true, version: "1" }],
  pageSize: 100,
});

const TYPE_LIST: InteractionTypeList = {
  types: [{ code: "meeting", name: "Meeting" }, { code: "call", name: "Call" }],
  creationChoices: [
    { team: "network", sensitivities: ["general", "sensitive", "restricted"] },
    { team: "retail-facing", sensitivities: ["general"] },
  ],
  hiddenFields: [],
};

function clients() {
  const register = {
    searchStakeholders: vi.fn(async () => ({ cards: [{ ...card, id: OTHER_ID, displayName: "Bo Other" }], count: 1, pageSize: 25 })),
    getPersonRecord: vi.fn(async () => personRecord),
    listReferenceValues: vi.fn(referenceValues),
  };
  const interaction = {
    getInteraction: vi.fn(async () => VIEW),
    // F-015: a draft's form asks for role suggestions; these tests are about the form's recovery, so none are shown.
    listRoleSuggestions: vi.fn(async () => ({ suggestions: [], more: false })),
    newWriteAction: () => ({ idempotencyKey: crypto.randomUUID() }),
    sendWrite: vi.fn(async () => ({ id: VIEW.id, version: "W/\"9\"" })),
    listInteractionTypes: vi.fn(async (): Promise<InteractionTypeList> => TYPE_LIST),
  };
  return { register, interaction };
}

type Setup = ReturnType<typeof clients>;

function renderForm(setup: Setup, editId?: string) {
  return render(
    <RegisterSessionProvider client={setup.register as unknown as RegisterClient} user={{ id: "me", displayName: "Signed In" }}>
      <InteractionSessionProvider client={setup.interaction as unknown as InteractionClient}>
        <InteractionForm editId={editId} />
      </InteractionSessionProvider>
    </RegisterSessionProvider>,
  );
}

const box = (label: RegExp) => screen.getByLabelText(label) as HTMLInputElement;
const type = (label: RegExp, value: string) => fireEvent.change(box(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const sentBody = (setup: Setup, call = 0) => (setup.interaction.sendWrite.mock.calls[call] as unknown as [unknown, { ifMatch?: string; body: Record<string, unknown> }])[1];
const refuseWith = (setup: Setup, problem: RecordsProblem) => setup.interaction.sendWrite.mockRejectedValue(problem);

async function openEdit(setup: Setup) {
  renderForm(setup, VIEW.id);
  await screen.findByDisplayValue("Earlier subject");
}

async function fillNewForm() {
  await screen.findByRole("option", { name: "Meeting" });
  type(/^Subject/, "Planning update");
  type(/^Date and time/, "2026-12-06T10:30");
  type(/^Type/, "meeting");
  type(/^Team/, "network");
}

describe("Reload after a save conflict (finding 3, FR-017)", () => {
  /** Someone else changed the summary and the subject while this user was typing. */
  const THEIRS: InteractionView = { ...VIEW, version: "W/\"8\"", subject: "Their subject", fields: { ...VIEW.fields, summary: "Their summary" } };

  async function conflictThenReload(setup: Setup) {
    await openEdit(setup);
    setup.interaction.getInteraction.mockResolvedValue(THEIRS);
    setup.interaction.sendWrite.mockRejectedValueOnce(new RecordsProblem("conflict"));
    type(/^Subject/, "My subject");
    type(/^Decisions/, "My decision");
    press("Save");
    fireEvent.click(await screen.findByRole("button", { name: "Reload" }));
    await screen.findByDisplayValue("Their summary");
  }

  it("fr_017 keeps what was typed, shows their other changes and clears the conflict message", async () => {
    await conflictThenReload(clients());
    expect(box(/^Subject/).value).toBe("My subject");
    expect(box(/^Decisions/).value).toBe("My decision");
    expect(box(/^Summary/).value).toBe("Their summary");
    expect(screen.queryByTestId("save-problem")).toBeNull();
    expect(screen.queryByRole("button", { name: "Reload" })).toBeNull();
  });

  it("fr_028 says what changed meanwhile, and what saving would replace, and puts focus on it", async () => {
    await conflictThenReload(clients());
    const notice = screen.getByTestId("changed-meanwhile");
    expect(notice.textContent).toContain("Changed while you were typing: Subject, Summary.");
    expect(notice.textContent).toContain("You both changed Subject. Theirs is “Their subject”. Saving puts yours in its place.");
    expect(notice.getAttribute("role")).toBe("status");
    expect(document.activeElement).toBe(notice);
  });

  /** Opens `held`, makes the user's `change`, meets a conflict and reloads onto `theirs`; returns what the form says. */
  async function noticeAfterReload(held: InteractionView, theirs: Partial<InteractionView>, change: () => void) {
    const setup = clients();
    setup.interaction.getInteraction.mockResolvedValue(held);
    await openEdit(setup);
    await screen.findByRole("button", { name: /Gas transition/ });
    setup.interaction.getInteraction.mockResolvedValue({ ...held, ...theirs, version: "W/\"8\"" });
    setup.interaction.sendWrite.mockRejectedValueOnce(new RecordsProblem("conflict"));
    change();
    press("Save");
    fireEvent.click(await screen.findByRole("button", { name: "Reload" }));
    await waitFor(() => expect(screen.getByTestId("changed-meanwhile").textContent).not.toBe(""));
    return screen.getByTestId("changed-meanwhile").textContent;
  }

  it("fr_017 a source the user changed is said to replace the one held now, even when theirs looks the same", async () => {
    // They swapped one email for another: the view gives only the type, so the two cannot be told apart.
    const held = { ...VIEW, source: { sourceType: "email" } as InteractionView["source"] };
    const said = await noticeAfterReload(held, {}, () => type(/^Email link or id/, "abc123"));
    expect(said).toContain("You changed Source. Saving replaces the source this interaction holds now.");
  });

  it("fr_017 when both changed the people, theirs are named with their roles", async () => {
    const bo = { ...VIEW.people[0], id: OTHER_ID, displayName: "Bo Other", links: [{ linkId: "5eed0005-0000-4000-8000-000000000002", roleId: ROLE_ID }] };
    const said = await noticeAfterReload(VIEW, { people: [...VIEW.people, bo] }, () => press("Remove Alex Example"));
    expect(said).toContain("You both changed People. Theirs is “Alex Example (Policy setter), Bo Other (Policy setter)”. Saving puts yours in its place.");
  });

  it("fr_017 when both changed the topics, theirs are named", async () => {
    const topics = [{ id: "5eed0006-0000-4000-8000-000000000002", name: "Water pricing", retired: false }];
    const said = await noticeAfterReload(VIEW, { topics }, () => fireEvent.click(screen.getByRole("button", { name: /Gas transition/ })));
    expect(said).toContain("You both changed Topics. Theirs is “Water pricing”. Saving puts yours in its place.");
  });

  it("fr_017 a change the hub could not confirm offers Reload, and saving then goes on the new version", async () => {
    const setup = clients();
    await openEdit(setup);
    setup.interaction.getInteraction.mockResolvedValue(THEIRS);
    setup.interaction.sendWrite.mockRejectedValueOnce(new RecordsProblem("outcome_unknown"));
    type(/^Decisions/, "My decision");
    press("Save");
    fireEvent.click(await screen.findByRole("button", { name: "Reload" }));
    await screen.findByDisplayValue("Their summary");
    press("Save");
    await waitFor(() => expect(setup.interaction.sendWrite).toHaveBeenCalledTimes(2));
    expect(sentBody(setup, 1).ifMatch).toBe(THEIRS.version);
  });

  it("fr_017 after an unknown outcome, Reload never says someone else made the change: it may be the user's own", async () => {
    const setup = clients();
    await openEdit(setup);
    setup.interaction.getInteraction.mockResolvedValue(THEIRS);
    setup.interaction.sendWrite.mockRejectedValueOnce(new RecordsProblem("outcome_unknown"));
    type(/^Subject/, "My subject");
    press("Save");
    fireEvent.click(await screen.findByRole("button", { name: "Reload" }));
    await screen.findByDisplayValue("Their summary");
    const said = screen.getByTestId("changed-meanwhile").textContent;
    expect(said).toContain("Different since you opened this form: Subject, Summary.");
    expect(said).toContain("Subject is now “Their subject”. Saving puts yours in its place.");
    expect(said).not.toMatch(/both|theirs|them|someone/i);
  });

  it("fr_017 a new interaction the hub could not confirm offers no Reload", async () => {
    const setup = clients();
    refuseWith(setup, new RecordsProblem("outcome_unknown"));
    renderForm(setup);
    await fillNewForm();
    press("Save");
    await screen.findByTestId("save-problem");
    expect(screen.queryByRole("button", { name: "Reload" })).toBeNull();
  });

  it("fr_017 saving again sends only the user's own changes, on the new version", async () => {
    const setup = clients();
    await conflictThenReload(setup);
    press("Save");
    await waitFor(() => expect(setup.interaction.sendWrite).toHaveBeenCalledTimes(2));
    expect(sentBody(setup, 1).ifMatch).toBe(THEIRS.version);
    expect(sentBody(setup, 1).body).toEqual({ subject: "My subject", fields: { decisions: "My decision" } });
  });

  it("fr_017 a reload that fails keeps what was typed and can be tried again", async () => {
    const setup = clients();
    await openEdit(setup);
    setup.interaction.getInteraction.mockRejectedValueOnce(new RecordsProblem("unavailable"));
    refuseWith(setup, new RecordsProblem("conflict"));
    type(/^Subject/, "My subject");
    press("Save");
    fireEvent.click(await screen.findByRole("button", { name: "Reload" }));
    expect(await screen.findByText("The hub could not open this interaction right now. Try again.")).toBeTruthy();
    expect(box(/^Subject/).value).toBe("My subject");
    expect(screen.getByRole("button", { name: "Reload" })).toBeTruthy();
  });
});

describe("a new interaction offers only what the user may create (finding 5, CR-F016-08, FR-013, FR-016)", () => {
  const optionsOf = (label: RegExp) => within(box(label)).getAllByRole("option").map((option) => option.textContent);
  const offering = (setup: Setup, change: Partial<InteractionTypeList>) => setup.interaction.listInteractionTypes.mockResolvedValue({ ...TYPE_LIST, ...change });

  async function openNew(setup: Setup) {
    renderForm(setup);
    await screen.findByRole("option", { name: "Meeting" });
  }

  it("fr_013 offers only the user's teams, and the levels of the chosen team", async () => {
    const setup = clients();
    offering(setup, { creationChoices: [{ team: "retail-facing", sensitivities: ["general", "sensitive"] }] });
    await openNew(setup);
    expect(optionsOf(/^Team/)).toEqual(["Choose a team", "Retail-facing"]);
    expect(optionsOf(/^Sensitivity/)).toEqual(["Choose a team first"]);
    type(/^Team/, "retail-facing");
    expect(optionsOf(/^Sensitivity/)).toEqual(["Choose a sensitivity", "General", "Sensitive"]);
    expect(box(/^Sensitivity/).value).toBe("general");
  });

  it("fr_013 a level the newly chosen team does not allow is taken off, and must be chosen again", async () => {
    const setup = clients();
    await openNew(setup);
    await fillNewForm();
    type(/^Sensitivity/, "restricted");
    type(/^Team/, "retail-facing");
    expect(box(/^Sensitivity/).value).toBe("");
    press("Save");
    expect(await screen.findByText("Sensitivity is needed.")).toBeTruthy();
    expect(setup.interaction.sendWrite).not.toHaveBeenCalled();
  });

  it("fr_013 a user who may create nowhere is told they can't log an interaction", async () => {
    const setup = clients();
    offering(setup, { creationChoices: [] });
    renderForm(setup);
    expect(await screen.findByText("You can't log an interaction. Ask your team lead if you need to.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  });

  it("fr_016 neither shows nor sends a field hidden from the user", async () => {
    const setup = clients();
    offering(setup, { hiddenFields: ["notes", "stakeholderViews"] });
    await openNew(setup);
    await fillNewForm();
    expect(screen.queryByLabelText(/^Notes/)).toBeNull();
    expect(screen.queryByLabelText(/^Stakeholder views/)).toBeNull();
    type(/^Summary/, "Short summary");
    press("Save");
    await waitFor(() => expect(setup.interaction.sendWrite).toHaveBeenCalledTimes(1));
    expect(sentBody(setup).body.fields).toEqual({ summary: "Short summary" });
  });

  it("fr_028 shows no text box until it knows which are hidden, and says it is loading", async () => {
    const setup = clients();
    setup.interaction.listInteractionTypes.mockImplementation(() => new Promise(() => {}));
    renderForm(setup);
    expect(screen.getByText("Loading your teams and types…")).toBeTruthy();
    expect(screen.queryByLabelText(/^Notes/)).toBeNull();
    expect(screen.queryByLabelText(/^Summary/)).toBeNull();
  });

  it("fr_028 says when the teams and types cannot be listed, and can try again", async () => {
    const setup = clients();
    setup.interaction.listInteractionTypes.mockRejectedValueOnce(new RecordsProblem("unavailable"));
    renderForm(setup);
    expect(await screen.findByText("The types and your teams could not be listed right now.")).toBeTruthy();
    press("Try again");
    expect(await screen.findByRole("option", { name: "Retail-facing" })).toBeTruthy();
    expect(screen.getByLabelText(/^Notes/)).toBeTruthy();
  });
});

describe("the date and time is sent only when changed (FR-019)", () => {
  it("fr_019 an unrelated edit of an interaction held with seconds sends no occurredAt", async () => {
    const setup = clients();
    await openEdit(setup);
    type(/^Summary/, "Later summary");
    press("Save");
    await waitFor(() => expect(setup.interaction.sendWrite).toHaveBeenCalledTimes(1));
    expect(sentBody(setup).body).toEqual({ fields: { summary: "Later summary" } });
  });
});

describe("roles and topics while they load or fail (finding 7, FR-028)", () => {
  it("fr_028 a held role is not called retired while the roles are loading", async () => {
    const setup = clients();
    setup.register.listReferenceValues.mockImplementation(() => new Promise(() => {}));
    await openEdit(setup);
    expect(screen.getByText("Loading the roles…")).toBeTruthy();
    expect(screen.getByText("Loading the topics…")).toBeTruthy();
    expect(within(box(/^Role for Alex Example/)).getByRole("option", { name: "Policy setter" })).toBeTruthy();
    expect(screen.queryByText(/retired/)).toBeNull();
  });

  it("fr_028 roles that cannot be listed are said so, never called retired, and can be tried again", async () => {
    const setup = clients();
    setup.register.listReferenceValues.mockImplementation(async (list: string) => {
      if (list === "role") throw new RecordsProblem("unavailable");
      return referenceValues(list);
    });
    await openEdit(setup);
    expect(await screen.findByText("The roles could not be listed right now.")).toBeTruthy();
    expect(screen.queryByText(/retired/)).toBeNull();
    setup.register.listReferenceValues.mockImplementation(referenceValues);
    press("Try the roles again");
    await waitFor(() => expect(screen.queryByText("The roles could not be listed right now.")).toBeNull());
    expect(within(box(/^Role for Alex Example/)).getByRole("option", { name: "Policy setter" })).toBeTruthy();
  });

  it("fr_028 topics that cannot be listed are said so and can be tried again", async () => {
    const setup = clients();
    setup.register.listReferenceValues.mockImplementation(async (list: string) => {
      if (list === "topic") throw new RecordsProblem("unavailable");
      return referenceValues(list);
    });
    renderForm(setup);
    expect(await screen.findByText("The topics could not be listed right now.")).toBeTruthy();
    setup.register.listReferenceValues.mockImplementation(referenceValues);
    press("Try the topics again");
    expect(await screen.findByRole("button", { name: "Add Gas transition" })).toBeTruthy();
  });
});

describe("the person the form was opened for (finding 7, FR-025)", () => {
  beforeEach(() => window.history.replaceState({}, "", `/interactions/new?person=${PERSON_ID}`));

  it("fr_025 is still added when the user added someone else first", async () => {
    const setup = clients();
    let release: (record: typeof personRecord) => void = () => {};
    setup.register.getPersonRecord.mockImplementation(() => new Promise((resolve) => { release = resolve; }));
    renderForm(setup);
    type(/^Find a person/, "Bo");
    press("Search");
    fireEvent.click(await screen.findByRole("button", { name: "Add Bo Other" }));
    release(personRecord);
    expect(await screen.findByLabelText(/^Role for Alex Example/)).toBeTruthy();
    expect(screen.getByLabelText(/^Role for Bo Other/)).toBeTruthy();
  });

  it("fr_025 is waited for: nothing is saved while they are still being read, and the form says so", async () => {
    const setup = clients();
    setup.register.getPersonRecord.mockImplementation(() => new Promise(() => {}));
    renderForm(setup);
    await fillNewForm();
    press("Save");
    expect(screen.getByText("Adding the person you came from. You can save once they are added.")).toBeTruthy();
    expect(setup.interaction.sendWrite).not.toHaveBeenCalled();
  });

  it("fr_025 who cannot be read is said so, and can be tried again", async () => {
    const setup = clients();
    setup.register.getPersonRecord.mockRejectedValueOnce(new RecordsProblem("unavailable"));
    renderForm(setup);
    expect(await screen.findByText("The person you came from could not be added. Try again, or search for them below.")).toBeTruthy();
    press("Try adding them again");
    expect(await screen.findByLabelText(/^Role for Alex Example/)).toBeTruthy();
    expect(screen.queryByText(/could not be added/)).toBeNull();
  });
});

describe("each refusal in its own words (findings 7 and 8; M-14, M-16)", () => {
  async function saveChangedSubject(setup: Setup, subject = "Later subject") {
    await openEdit(setup);
    type(/^Subject/, subject);
    press("Save");
  }

  it("fr_028 a subject that is too long is told so, and is not sent", async () => {
    const setup = clients();
    await saveChangedSubject(setup, "x".repeat(201));
    expect(await screen.findByText("Subject is too long. Use 200 characters or fewer.")).toBeTruthy();
    expect(screen.queryByText("Subject is needed.")).toBeNull();
    expect(document.activeElement).toBe(box(/^Subject/));
    expect(setup.interaction.sendWrite).not.toHaveBeenCalled();
  });

  it("nfr_002 a subject the hub refuses is announced beside it and gets focus", async () => {
    const setup = clients();
    refuseWith(setup, new RecordsProblem("bad_request", "subject"));
    await saveChangedSubject(setup);
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("Check the subject. Use 200 characters or fewer.");
    await waitFor(() => expect(document.activeElement).toBe(box(/^Subject/)));
  });

  it("fr_028 a date the hub refuses is not told it is missing", async () => {
    const setup = clients();
    refuseWith(setup, new RecordsProblem("bad_request", "occurredAt"));
    await saveChangedSubject(setup);
    expect(await screen.findByText("Check the date and time. The hub can't use that one.")).toBeTruthy();
  });

  it("nfr_002 a source the hub refuses is announced beside it and gets focus", async () => {
    const setup = clients();
    refuseWith(setup, new RecordsProblem("bad_request", "source"));
    await openEdit(setup);
    type(/^Source type/, "email");
    type(/^Email link or id/, "abc123");
    press("Save");
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("You can't open that source right now");
    await waitFor(() => expect(document.activeElement).toBe(box(/^Email link or id/)));
  });

  it("fr_028 a refusal of something with no box of its own does not point at a marked field", async () => {
    const setup = clients();
    refuseWith(setup, new RecordsProblem("bad_request", "topics"));
    await saveChangedSubject(setup);
    expect((await screen.findByTestId("save-problem")).textContent).toBe("Something in this change could not be used. Check what you typed and try again.");
  });

  it.each([
    "This interaction includes people you cannot see. Ask the record owner to make this change.",
    "That is too many changes to the people at once. Save some of them first, then make the rest.",
  ])("fr_021 shows the hub's reason beside the people: %s", async (sentence) => {
    const setup = clients();
    refuseWith(setup, new RecordsProblem("bad_request", "people", undefined, sentence));
    await saveChangedSubject(setup);
    expect(await within(screen.getByTestId("people-grid")).findByText(sentence)).toBeTruthy();
  });

  it("fr_028 any other detail from the hub is never put on screen", async () => {
    const setup = clients();
    refuseWith(setup, new RecordsProblem("bad_request", "people", undefined, "link 5eed0005 failed"));
    await saveChangedSubject(setup);
    expect(await screen.findByText("Choose a person and a role from the list.")).toBeTruthy();
    expect(screen.queryByText(/5eed0005/)).toBeNull();
  });

  it("fr_028 an edit that cannot be opened is not about the history, and offers to try again", async () => {
    const setup = clients();
    setup.interaction.getInteraction.mockRejectedValueOnce(new RecordsProblem("unavailable"));
    renderForm(setup, VIEW.id);
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("The hub could not open this interaction right now. Try again.");
    expect(alert.textContent).not.toMatch(/history/i);
    press("Try again");
    expect(await screen.findByDisplayValue("Earlier subject")).toBeTruthy();
  });
});
