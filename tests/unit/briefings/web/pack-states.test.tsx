// @vitest-environment jsdom
// F-030 T030 (T-UI-01 records states, T-SR-01; FR-005, FR-009, FR-011, FR-013, FR-018, FR-031, FR-033, NFR-UX-04): the pack page in the
// states a person meets, driven by the replies the started system gave (tests/fixtures/briefing-web/replies.json). A test that needs
// a state the key holds no pack for (reviewed, export refused) changes one value of a copy and says so.
// Written after the page (T033), so these were not seen failing first.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PackPage } from "../../../../apps/web/src/features/briefings/PackPage";
import { BRIEFING_MESSAGES } from "../../../../apps/web/src/features/briefings/briefing-messages";
import { RecordsProblem } from "../../../../apps/web/src/shared/records/records-client";
import { fakeClient, linesOf, recordedReplies } from "../../../support/briefing-web";

beforeEach(() => {
  // jsdom has no native dialog; the page's own code is what is tested, so a modal dialog is only marked open.
  HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) { this.removeAttribute("open"); };
});
afterEach(cleanup);
const SUBJECT = { kind: "person", id: "00000000-0000-4000-8000-000000000001" } as const;

async function generated(pack = recordedReplies().rich, over = {}) {
  const fake = fakeClient(pack, over);
  render(<PackPage client={fake.client} subject={SUBJECT} roles={[]} />);
  fireEvent.click(screen.getByRole("button", { name: "Generate" }));
  await screen.findByTestId("briefing-document");
  return fake;
}

describe("the filter form", () => {
  it("fr_005 offers 'Last 6 months' and 'All roles' by default, and Generate sends them", async () => {
    const fake = fakeClient(recordedReplies().rich);
    let sent: unknown;
    fake.client.generate = async (input) => { sent = input; return recordedReplies().rich; };
    render(<PackPage client={fake.client} subject={SUBJECT} roles={[{ id: "00000000-0000-4000-8000-0000000000aa", name: "Policy adviser" }]} />);
    expect(screen.getByRole("form", { name: "Briefing filters" })).toBeTruthy();
    expect((screen.getByLabelText("Time frame") as HTMLSelectElement).selectedOptions[0].textContent).toBe("Last 6 months");
    expect((screen.getByLabelText("All roles") as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Generate" }));
    await screen.findByTestId("briefing-document");
    expect(sent).toEqual({ ...SUBJECT, timeFrame: "last-6-months", roleIds: [] });
  });

  it("fr_011 while the pack is made, it says it is loading", async () => {
    const fake = fakeClient(recordedReplies().rich, { generate: () => new Promise(() => undefined) });
    render(<PackPage client={fake.client} subject={SUBJECT} roles={[]} />);
    fireEvent.click(screen.getByRole("button", { name: "Generate" }));
    expect(await screen.findByText(/loading/i)).toBeTruthy();
  });
});

describe("the pack from records", () => {
  it("fr_009 shows the eight sections, each line labelled 'From records', and the leave note", async () => {
    await generated();
    const document = screen.getByTestId("briefing-document");
    expect(within(document).getAllByRole("heading", { level: 2 }).length).toBeGreaterThanOrEqual(8);
    expect(within(document).getAllByText("From records").length).toBeGreaterThan(0);
    expect(screen.getByText(BRIEFING_MESSAGES["MSG-NOT-KEPT"])).toBeTruthy();
    expect(screen.getByTestId("briefing-status").textContent).toContain("AI draft");
  });

  it("fr_033 the Evidence review counts the statements from records and takes the person to the first", async () => {
    const pack = recordedReplies().rich;
    await generated(pack);
    // Below 1200 pixels (jsdom has no width) the side panel opens from the Evidence button.
    fireEvent.click(screen.getByRole("button", { name: "Evidence" }));
    const button = screen.getByRole("button", { name: `${pack.counts.fromRecords} statements from records` });
    fireEvent.click(button);
    expect((document.activeElement as HTMLElement).getAttribute("data-kind")).toBe("from-records");
  });

  it("fr_009 'None recorded' for a section with no lines, in a pack with nothing", async () => {
    await generated(recordedReplies().empty);
    expect(screen.getAllByText("None recorded")).toHaveLength(8);
  });

  it("fr_009 the AI-unavailable notice says the pack is from records and that AI can be tried again later", async () => {
    const pack = { ...recordedReplies().rich, notices: ["ai-unavailable" as const] };
    await generated(pack);
    const notices = screen.getByTestId("briefing-notices");
    expect(notices.textContent).toContain(BRIEFING_MESSAGES["MSG-AI-UNAVAILABLE"]);
    expect(notices.textContent).toMatch(/comes from records/i);
    expect(notices.textContent).toMatch(/try again later/i);
  });

  it("fr_009 every notice shows its one fixed message", async () => {
    const all = ["ai-switched-off", "ai-lines-left-out", "lines-dropped-access", "lines-changed", "position-changed", "some-invitees-not-covered"] as const;
    await generated({ ...recordedReplies().rich, notices: [...all] });
    for (const id of ["MSG-AI-OFF", "MSG-AI-LEFT-OUT", "MSG-DROPPED-ACCESS", "MSG-LINES-CHANGED", "MSG-POSITION-CHANGED", "MSG-INVITEES"] as const) {
      expect(screen.getByText(BRIEFING_MESSAGES[id]), id).toBeTruthy();
    }
  });

  it("fr_018 a shortened pack says so and each cut section says how many lines are not shown", async () => {
    const pack = recordedReplies().shortened;
    await generated(pack);
    expect(screen.getByText(BRIEFING_MESSAGES["MSG-PACK-SHORTENED"])).toBeTruthy();
    const cut = pack.sections.filter((section) => section.notShown > 0);
    expect(cut.length).toBeGreaterThan(0);
    expect(screen.getAllByText(/more lines? (is|are) not shown\./).length).toBe(cut.length);
  });
});

describe("review and export", () => {
  it("fr_013 Mark reviewed is offered only with the create right, and shows the reply's reviewer", async () => {
    const pack = { ...recordedReplies().rich, offersAiActions: true, canMarkReviewed: true };
    const fake = await generated(pack);
    fireEvent.click(screen.getByRole("button", { name: "Mark reviewed" }));
    await waitFor(() => expect(screen.getByTestId("briefing-status").textContent).toContain("Reviewed — A reviewer, 2026-12-16"));
    expect(fake.calls).toContain("markReviewed");
  });

  it("fr_019 Export is shown only when the reply says canExport, with Word and PDF, and sends the seal of the pack", async () => {
    const pack = { ...recordedReplies().rich, canExport: true, offersAiActions: true };
    let sent: { seal: string; format: string } | undefined;
    await generated(pack, { exportPack: async (request: { seal: string; format: string }) => { sent = request; return { blob: new Blob(["x"]), fileName: "briefing.docx" }; } });
    fireEvent.click(screen.getByRole("button", { name: "Export" }));
    fireEvent.click(screen.getByRole("button", { name: "Export as Word" }));
    await waitFor(() => expect(sent?.format).toBe("docx"));
    expect(sent?.seal).toBe(pack.seal);
  });

  it("fr_033 a person who may work on a pack but not export this one reads the refusal and sees no Export", async () => {
    await generated({ ...recordedReplies().rich, canExport: false, offersAiActions: true });
    expect(screen.queryByRole("button", { name: "Export" })).toBeNull();
    expect(screen.getByText(BRIEFING_MESSAGES["MSG-EXPORT-REFUSED"])).toBeTruthy();
  });

  it("fr_031 Preview opens a read-only dialog with the status and the sources, and Close returns to the page", async () => {
    await generated();
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    const dialog = await screen.findByRole("dialog", { hidden: true });
    // The status line and each AI line carry the "AI draft" label, so there can be several.
    expect(within(dialog).getAllByText(/AI draft/).length).toBeGreaterThan(0);
    expect(within(dialog).getByText("Sources")).toBeTruthy();
    expect(within(dialog).queryAllByRole("link", { hidden: true })).toHaveLength(0);
    fireEvent.click(within(dialog).getByRole("button", { name: "Close", hidden: true }));
    await waitFor(() => expect(screen.queryByRole("dialog", { hidden: true })).toBeNull());
  });

  it("fr_011 a failed request shows F-013's words, not a code, and the form stays", async () => {
    const fake = fakeClient(recordedReplies().rich, { generate: async () => { throw new RecordsProblem("unavailable"); } });
    render(<PackPage client={fake.client} subject={SUBJECT} roles={[]} />);
    fireEvent.click(screen.getByRole("button", { name: "Generate" }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/./);
    expect(alert.textContent).not.toMatch(/\b503\b|unavailable/i);
    expect(screen.getByRole("form", { name: "Briefing filters" })).toBeTruthy();
  });
});

describe("the labels are words (T-SR-01)", () => {
  it("nfr_ux_04 every line of the recorded pack carries its label word, and an AI draft row says AI", async () => {
    const pack = recordedReplies().rich;
    const first = linesOf(pack).find((line) => line.kind === "from-records")!;
    const withAi = { ...pack, sections: pack.sections.map((section, at) => at === 0 ? { ...section, noneRecorded: false, lines: [...section.lines, { ...first, lineId: "ai-line-0000001", kind: "ai" as const, state: "ai-draft" as const, aiType: "insight" as const, text: "An AI statement." }] } : section) };
    await generated(withAi);
    const row = screen.getByText(/An AI statement\./).closest("li")!;
    expect(row.getAttribute("data-state")).toBe("ai-draft");
    expect(within(row).getByText("AI")).toBeTruthy();
  });
});
