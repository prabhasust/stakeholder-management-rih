// @vitest-environment jsdom
// F-016 T021 (web part; TS-18 page part, TS-33 page part; FR-016, FR-018, FR-025, UI-01): the interaction's page, with the
// client stubbed.
// - It shows the type, the date, the subject, the status word, the owner, the people with a chip for each role, the text
//   boxes, the topics (a retired one marked), and the source.
// - A box the user may not read says "Hidden" and is never empty.
// - Buttons are the hints the door gave: Edit only when mayEdit; there is no Delete.
// - A missing or hidden interaction is one "can't find that record" page.
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { InteractionRecordPage } from "../../apps/web/src/features/interactions/InteractionRecordPage";
import type { InteractionClient, InteractionView } from "../../apps/web/src/features/interactions/interaction-client";
import { InteractionSessionProvider } from "../../apps/web/src/features/interactions/interaction-session";
import { RecordsProblem } from "../../apps/web/src/shared/records/records-client";

afterEach(cleanup);

const VIEW: InteractionView = {
  id: "5eed0003-0000-4000-8000-000000000042", version: "W/\"7\"", type: { code: "meeting", name: "Meeting", retired: false },
  occurredAt: "2026-12-01T01:00:00.000Z", subject: "Planning update", status: "draft", owner: { id: "me", displayName: "Signed In" },
  sensitivity: "restricted", removal: null,
  fields: { summary: "A short summary.", notes: null, decisions: "Decisions taken.", outcomes: null, stakeholderViews: null },
  maskedFields: ["notes", "stakeholderViews"],
  topics: [{ id: "t-1", name: "Gas transition", retired: false }, { id: "t-2", name: "Old topic", retired: true }],
  people: [{
    id: "5eed0002-0000-4000-8000-000000000001", displayName: "Alex Example", organisationName: "Energy Policy Branch",
    roles: [{ id: "r-1", name: "Policy setter", retired: false }, { id: "r-2", name: "Advisor", retired: true }],
    links: [{ linkId: "l-1", roleId: "r-1" }, { linkId: "l-2", roleId: "r-2" }],
  }],
  source: { sourceType: "email" }, allowedActions: ["view", "edit"],
  interactionActions: { mayEdit: true, mayConfirm: true, maySoftDelete: false, mayArchive: false, mayRestore: false, followUpPlaces: [] },
};

function renderPage(get: () => Promise<InteractionView>) {
  const client = { getInteraction: vi.fn(get), getTimeline: vi.fn() } as unknown as InteractionClient;
  return render(<InteractionSessionProvider client={client}><InteractionRecordPage id={VIEW.id} /></InteractionSessionProvider>);
}

describe("the interaction page (UI-01)", () => {
  it("fr_018 shows the facts, one chip for each role, the topics and the source", async () => {
    renderPage(async () => VIEW);
    expect(await screen.findByRole("heading", { name: "Planning update" })).toBeTruthy();
    expect(screen.getByText("Draft")).toBeTruthy();
    expect(screen.getByText("Meeting")).toBeTruthy();
    expect(screen.getByText("Signed In")).toBeTruthy();
    expect(screen.getByText("Ministerial – restricted")).toBeTruthy();
    const people = screen.getByTestId("interaction-people");
    expect(within(people).getByText("Alex Example")).toBeTruthy();
    expect(within(people).getByText("Energy Policy Branch")).toBeTruthy();
    expect(within(people).getByText("Policy setter")).toBeTruthy();
    expect(within(people).getByText("Advisor (retired)")).toBeTruthy();
    expect(screen.getByText("Gas transition")).toBeTruthy();
    expect(screen.getByText("Old topic (retired)")).toBeTruthy();
    expect(screen.getByText("A short summary.")).toBeTruthy();
    expect(screen.getByText("Email")).toBeTruthy();
  });

  it("fr_016 a box the user may not read says Hidden, and a box with no text says it has none", async () => {
    renderPage(async () => VIEW);
    await screen.findByRole("heading", { name: "Planning update" });
    expect(within(screen.getByTestId("field-notes")).getByText("Hidden")).toBeTruthy();
    expect(within(screen.getByTestId("field-stakeholderViews")).getByText("Hidden")).toBeTruthy();
    expect(within(screen.getByTestId("field-outcomes")).queryByText("Hidden")).toBeNull();
    expect(within(screen.getByTestId("field-outcomes")).getByText("Nothing recorded.")).toBeTruthy();
  });

  it("fr_025 offers Edit when the door says so, and never Delete", async () => {
    renderPage(async () => VIEW);
    await screen.findByRole("heading", { name: "Planning update" });
    expect(screen.getByRole("link", { name: "Edit" }).getAttribute("href")).toBe(`/interactions/${VIEW.id}/edit`);
    expect(screen.queryByRole("button", { name: /delete/i })).toBeNull();
    cleanup();
    renderPage(async () => ({ ...VIEW, interactionActions: { ...VIEW.interactionActions, mayEdit: false, mayConfirm: false } }));
    await screen.findByRole("heading", { name: "Planning update" });
    expect(screen.queryByRole("link", { name: "Edit" })).toBeNull();
  });

  it("fs_acc_04 a missing or hidden interaction is one page that says it can't be found", async () => {
    renderPage(async () => { throw new RecordsProblem("not_found"); });
    expect(await screen.findByText(/We can't find that record/)).toBeTruthy();
  });

  it("fr_028 a busy hub is said in words with a way to try again", async () => {
    renderPage(async () => { throw new RecordsProblem("unavailable"); });
    expect(await screen.findByRole("button", { name: "Try again" })).toBeTruthy();
  });
});
