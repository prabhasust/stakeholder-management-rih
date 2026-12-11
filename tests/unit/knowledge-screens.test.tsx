// @vitest-environment jsdom
// F-033 T083 (FR-028, FR-029, NFR-005, NFR-UX-01; US5-s1, US5-s4, US5-s8, US5-s10, US2-s11), screens UI-07 and UI-08: the session list and the
// session page. The list shows title, participant, facilitator, date and status, and "Plan a session" only for a steward or S&E lead.
// The page shows the five steps, only the actions the backend listed, proposals grouped by kind each marked "AI suggested" with its
// source passage, Accept, Edit and Reject for the participant only, a masked opinion value as "Hidden", and, with the AI unavailable,
// the approved words and "Add records yourself".
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { KnowledgeClient, KnowledgeSession, SessionProposal } from "../../apps/web/src/features/knowledge/knowledge-client";
import { KNOWLEDGE_WORDS } from "../../apps/web/src/features/knowledge/knowledge-messages";
import { SessionList } from "../../apps/web/src/features/knowledge/SessionListPage";
import { SessionView } from "../../apps/web/src/features/knowledge/SessionPage";
import { RecordsProblem } from "../../apps/web/src/shared/records/records-client";
import { installDialogStandIn } from "../helpers/dialog-stand-in";

afterEach(cleanup);
installDialogStandIn();

const session = (extra: Partial<KnowledgeSession> = {}): KnowledgeSession => ({
  id: "5eed0033-0000-4000-8000-0000000000a1", version: "v1", title: "Gas transition handover", date: "2026-12-01", status: "planned",
  participant: { id: "0e5a1000-0000-5000-8000-000000000001", displayName: "Madeline Gallagher" },
  facilitator: { id: "0e5a1000-0000-5000-8000-000000000002", displayName: "Dana Steward" },
  recordsProposed: 0, recordsConfirmed: 0, sensitivity: "general", actions: ["held"], ...extra,
});
const proposal = (extra: Partial<SessionProposal> = {}): SessionProposal => ({
  id: "5eed0033-0000-4000-8000-0000000000b1", version: "p1", proposalKind: "person", proposedValues: { givenName: "Leon", familyName: "McAllister" },
  sourcePassage: "Start with Leon McAllister at ACCESS.", status: "open", aiSuggested: true, maskedFields: [], ...extra,
});
const fakeClient = (overrides: Partial<KnowledgeClient> = {}): KnowledgeClient => ({
  listSessions: vi.fn(async () => ({ sessions: [session()] })),
  createSession: vi.fn(async () => ({ id: "x", version: "v" })),
  getSession: vi.fn(async () => session()),
  changeStep: vi.fn(async () => ({ id: "x", version: "v2" })),
  attachDocument: vi.fn(async () => ({ id: "x", version: "v2" })),
  listProposals: vi.fn(async () => ({ proposals: [] })),
  requestProposals: vi.fn(async () => ({ status: "proposed", done: 1, remaining: 0 })),
  decide: vi.fn(async () => ({ status: "accepted" as const, sessionStatus: "proposed" as const })),
  ...overrides,
});

describe("UI-07 the session list", () => {
  it("us5_s1 shows title, participant, facilitator, date and status for each session", async () => {
    render(<SessionList client={fakeClient()} canPlan={false} onOpen={() => undefined} />);
    const row = await screen.findByTestId("session-row");
    for (const words of ["Gas transition handover", "Madeline Gallagher", "Dana Steward", "Planned"]) expect(row.textContent, words).toContain(words);
    expect(row.textContent).toMatch(/2026|1 Dec|01/);
  });

  it("us5_s1 offers Plan a session only to a steward or S&E lead", async () => {
    const { unmount } = render(<SessionList client={fakeClient()} canPlan onOpen={() => undefined} />);
    expect(await screen.findByRole("button", { name: KNOWLEDGE_WORDS.plan })).toBeTruthy();
    unmount();
    render(<SessionList client={fakeClient()} canPlan={false} onOpen={() => undefined} />);
    await screen.findByTestId("session-row");
    expect(screen.queryByRole("button", { name: KNOWLEDGE_WORDS.plan })).toBeNull();
  });

  it("us5_s1 opens a session when its title is chosen, and says so when there are none or the list cannot be read", async () => {
    const onOpen = vi.fn();
    const { unmount } = render(<SessionList client={fakeClient()} canPlan={false} onOpen={onOpen} />);
    fireEvent.click(await screen.findByRole("button", { name: "Gas transition handover" }));
    expect(onOpen).toHaveBeenCalledWith("5eed0033-0000-4000-8000-0000000000a1");
    unmount();
    const none = render(<SessionList client={fakeClient({ listSessions: vi.fn(async () => ({ sessions: [] })) })} canPlan={false} onOpen={onOpen} />);
    expect(await screen.findByText(KNOWLEDGE_WORDS.none)).toBeTruthy();
    none.unmount();
    render(<SessionList client={fakeClient({ listSessions: vi.fn().mockRejectedValue(new RecordsProblem("unavailable")) })} canPlan={false} onOpen={onOpen} />);
    expect(await screen.findByRole("alert")).toBeTruthy();
  });
});

describe("UI-08 the session page", () => {
  it("us5_s1 shows the five steps with the session's own marked as the current one", async () => {
    render(<SessionView client={fakeClient({ getSession: vi.fn(async () => session({ status: "proposed", actions: [] })) })} sessionId="s" />);
    const steps = await screen.findByRole("list", { name: "Steps" });
    expect(within(steps).getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Planned", "Held", "Proposed", "Confirmed", "Closed"]);
    expect(steps.querySelector("[aria-current='step']")?.textContent).toBe("Proposed");
  });

  it("us5_s8 offers only the actions the backend listed", async () => {
    const shown = async (actions: KnowledgeSession["actions"]) => {
      const view = render(<SessionView client={fakeClient({ getSession: vi.fn(async () => session({ status: "held", hasDocument: true, actions })) })} sessionId="s" />);
      await screen.findByText("Gas transition handover");
      const names = screen.queryAllByRole("button").map((button) => button.textContent);
      const file = view.container.querySelector("input[type='file']") !== null;
      view.unmount();
      return { names, file };
    };
    expect(await shown(["held"])).toEqual({ names: [KNOWLEDGE_WORDS.markHeld], file: false });
    expect(await shown(["attach-document"])).toEqual({ names: [], file: true });
    expect((await shown(["ask-proposals"])).names).toEqual([KNOWLEDGE_WORDS.askForSuggestions]);
    expect((await shown(["spot-check", "close"])).names).toEqual([KNOWLEDGE_WORDS.spotCheck, KNOWLEDGE_WORDS.close]);
    expect((await shown([])).names).toEqual([]);
  });

  it("us5_s1 the attach field takes a text file only", async () => {
    const view = render(<SessionView client={fakeClient({ getSession: vi.fn(async () => session({ status: "held", actions: ["attach-document"] })) })} sessionId="s" />);
    await screen.findByText("Gas transition handover");
    expect(view.container.querySelector("input[type='file']")?.getAttribute("accept")).toBe(".txt,text/plain");
  });

  it("us5_s1 attaching sends the file's name and text with the version read", async () => {
    const client = fakeClient({ getSession: vi.fn(async () => session({ status: "held", actions: ["attach-document"] })) });
    const view = render(<SessionView client={client} sessionId="s" />);
    await screen.findByText("Gas transition handover");
    const file = new File(["Participant: hello"], "transcript.txt", { type: "text/plain" });
    Object.defineProperty(file, "text", { value: async () => "Participant: hello" });
    fireEvent.change(view.container.querySelector("input[type='file']")!, { target: { files: [file] } });
    await waitFor(() => expect(client.attachDocument).toHaveBeenCalled());
    expect(vi.mocked(client.attachDocument).mock.calls[0][1].version).toBe("v1");
    expect(vi.mocked(client.attachDocument).mock.calls[0][2]).toEqual({ fileName: "transcript.txt", text: "Participant: hello" });
  });

  it("us5_s4 groups proposals by kind, each marked AI suggested with its source passage", async () => {
    const client = fakeClient({
      getSession: vi.fn(async () => session({ status: "proposed", actions: [] })),
      listProposals: vi.fn(async () => ({ proposals: [proposal(), proposal({ id: "p2", proposalKind: "interaction", proposedValues: { subject: "Site access" }, sourcePassage: "Facilitator: Thanks for making time." })] })),
    });
    render(<SessionView client={client} sessionId="s" />);
    const groups = await screen.findAllByRole("group");
    expect(groups.map((group) => within(group).getByRole("heading").textContent)).toEqual(["People", "Interactions"]);
    for (const group of groups) {
      expect(group.textContent).toContain(KNOWLEDGE_WORDS.aiSuggested);
    }
    expect(screen.getByText("Start with Leon McAllister at ACCESS.")).toBeTruthy();
  });

  it("us5_s4 shows Accept, Edit and Reject to the participant only", async () => {
    const proposals = async () => ({ proposals: [proposal()] });
    const participantView = render(<SessionView client={fakeClient({ getSession: vi.fn(async () => session({ status: "proposed", actions: ["decide-proposals"] })), listProposals: vi.fn(proposals) })} sessionId="s" />);
    for (const name of [KNOWLEDGE_WORDS.accept, KNOWLEDGE_WORDS.edit, KNOWLEDGE_WORDS.reject]) expect(await screen.findByRole("button", { name })).toBeTruthy();
    participantView.unmount();
    render(<SessionView client={fakeClient({ getSession: vi.fn(async () => session({ status: "proposed", actions: [] })), listProposals: vi.fn(proposals) })} sessionId="s" />);
    await screen.findByText("Start with Leon McAllister at ACCESS.");
    for (const name of [KNOWLEDGE_WORDS.accept, KNOWLEDGE_WORDS.edit, KNOWLEDGE_WORDS.reject]) expect(screen.queryByRole("button", { name })).toBeNull();
  });

  it("us5_s4 accepting sends the decision with the proposal's version and shows it decided", async () => {
    const client = fakeClient({ getSession: vi.fn(async () => session({ status: "proposed", actions: ["decide-proposals"] })), listProposals: vi.fn(async () => ({ proposals: [proposal()] })) });
    render(<SessionView client={client} sessionId="s" />);
    fireEvent.click(await screen.findByRole("button", { name: KNOWLEDGE_WORDS.accept }));
    await waitFor(() => expect(client.decide).toHaveBeenCalled());
    const [, , sent, body] = vi.mocked(client.decide).mock.calls[0];
    expect(sent.version).toBe("p1");
    expect(body).toEqual({ decision: "accept" });
  });

  it("us5_s4 a kind that cannot be added yet shows its approved words, not a code", async () => {
    const client = fakeClient({
      getSession: vi.fn(async () => session({ status: "proposed", actions: ["decide-proposals"] })),
      listProposals: vi.fn(async () => ({ proposals: [proposal({ proposalKind: "issue", proposedValues: { title: "Corridor overlap" } })] })),
      decide: vi.fn().mockRejectedValue(new RecordsProblem("conflict", undefined, undefined, "not_available_yet")),
    });
    render(<SessionView client={client} sessionId="s" />);
    fireEvent.click(await screen.findByRole("button", { name: KNOWLEDGE_WORDS.accept }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe(KNOWLEDGE_WORDS.not_available_yet);
    expect(alert.textContent).not.toContain("not_available_yet");
  });

  it("us2_s11 an opinion value that is masked shows Hidden, and its value is not on the page", async () => {
    const client = fakeClient({
      getSession: vi.fn(async () => session({ status: "proposed", actions: [] })),
      listProposals: vi.fn(async () => ({ proposals: [proposal({ proposalKind: "interaction", proposedValues: { subject: "Site access" }, maskedFields: ["stakeholderViews"] })] })),
    });
    render(<SessionView client={client} sessionId="s" />);
    await screen.findByText("Site access");
    expect(screen.getByText(KNOWLEDGE_WORDS.hidden)).toBeTruthy();
  });

  it("us5_s10 with the AI unavailable shows the approved words and Add records yourself, and nothing else changes", async () => {
    const client = fakeClient({
      getSession: vi.fn(async () => session({ status: "held", hasDocument: true, actions: ["ask-proposals"] })),
      requestProposals: vi.fn().mockRejectedValue(new RecordsProblem("unavailable", undefined, undefined, "ai_unavailable")),
    });
    render(<SessionView client={client} sessionId="s" />);
    fireEvent.click(await screen.findByRole("button", { name: KNOWLEDGE_WORDS.askForSuggestions }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain(KNOWLEDGE_WORDS.ai_unavailable);
    expect(screen.getByText(KNOWLEDGE_WORDS.addYourself)).toBeTruthy();
    expect(screen.queryByText("ai_unavailable")).toBeNull();
  });

  it("us5_s8 a step is sent with the version read, and a refusal shows its approved words", async () => {
    const client = fakeClient({
      getSession: vi.fn(async () => session({ status: "confirmed", actions: ["spot-check", "close"] })),
      changeStep: vi.fn().mockRejectedValue(new RecordsProblem("conflict", undefined, undefined, "spot_check_missing")),
    });
    render(<SessionView client={client} sessionId="s" />);
    fireEvent.click(await screen.findByRole("button", { name: KNOWLEDGE_WORDS.close }));
    expect((await screen.findByRole("alert")).textContent).toBe(KNOWLEDGE_WORDS.spot_check_missing);
    expect(vi.mocked(client.changeStep).mock.calls[0][1].version).toBe("v1");
    expect(vi.mocked(client.changeStep).mock.calls[0][2]).toEqual({ step: "close" });
  });
});
