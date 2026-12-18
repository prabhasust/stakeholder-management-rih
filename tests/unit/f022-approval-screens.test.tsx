// @vitest-environment jsdom
// F-022 T048/T049 (FR-015, FR-016, FR-017, FR-025, NFR-UX-10; T-WORDS-01): the approval screens' own rules, run without a browser: what the editor
// and the dialog check before they send, what each button sends, and that a refusal is said in the contract's words. The browser run is
// tests/e2e/f022-approval.spec.ts (not run here; GEN-034). The client is a stand-in that records what it was asked, never a mock of the rules.
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installDialogStandIn } from "../helpers/dialog-stand-in";
import { decisionTextProblem, versionChangeOf, versionFieldProblems } from "../../apps/web/src/features/message-library/approval-input";
import { DecisionDialog } from "../../apps/web/src/features/message-library/DecisionDialog";
import { LibraryProblemError } from "../../apps/web/src/features/message-library/library-door";
import { APPROVAL_WORDS, LIBRARY_WORDS, REFUSAL_WORDS } from "../../apps/web/src/features/message-library/library-messages";
import type { LibraryClient } from "../../apps/web/src/features/message-library/library-client";
import type { PositionView } from "../../apps/web/src/features/message-library/library-types";
import { VersionEditor, startingValuesOf } from "../../apps/web/src/features/message-library/VersionEditor";

const client = vi.hoisted(() => ({ current: undefined as unknown as LibraryClient }));
vi.mock("../../apps/web/src/features/message-library/library-session", () => ({ useLibraryClient: () => client.current }));

const DRAFT = {
  id: "00000000-0000-4000-8000-000000000011", version: "7", number: 4, status: "in-review" as const, title: "Synthetic pricing position", positionType: "position-statement" as const,
  wording: "Synthetic wording.", authors: [], submissionNumber: 2,
};
const POSITION = {
  id: "00000000-0000-4000-8000-000000000010", version: "3", title: "Synthetic pricing position", positionType: "position-statement", viewerStatus: "approved", reviewOverdue: false,
  owner: { id: "o", displayName: "Synthetic Owner" }, sensitivity: "general", currentApproved: { id: "a", number: 3, title: "Synthetic pricing position", wording: "Approved synthetic wording.", approvedBy: { id: "x", displayName: "Synthetic Approver" }, approvedOn: "2026-11-27", current: true },
  history: [], openDraft: DRAFT, people: [], allowedActions: [],
} as unknown as PositionView;

const refusing = (reason: string) => vi.fn(async () => { throw new LibraryProblemError({ kind: "refused", reason }); });
function useClient(overrides: Partial<LibraryClient>): void {
  client.current = { approveVersion: vi.fn(async () => POSITION), returnVersion: vi.fn(async () => POSITION), returnVersionToDraft: vi.fn(async () => POSITION),
    discardVersion: vi.fn(async () => POSITION), startVersion: vi.fn(async () => POSITION), saveVersion: vi.fn(async () => POSITION), ...overrides } as unknown as LibraryClient;
}
beforeEach(installDialogStandIn);
afterEach(cleanup);

describe("T048 what the screens check before they send", () => {
  it("fr_015 an empty title, type or wording is named; a full one is not", () => {
    expect(versionFieldProblems({ title: " ", positionType: "", wording: "" })).toEqual({
      title: APPROVAL_WORDS.titleRequired, positionType: APPROVAL_WORDS.typeRequired, wording: APPROVAL_WORDS.wordingRequired,
    });
    expect(versionFieldProblems({ title: "A title", positionType: "template", wording: "Some wording." })).toEqual({});
  });

  it("fr_015 only the fields that changed are sent, and an unchanged save sends nothing", () => {
    const shown = { title: "A", positionType: "template" as const, wording: "B" };
    expect(versionChangeOf({ ...shown, wording: " C " }, shown)).toEqual({ wording: "C" });
    expect(versionChangeOf(shown, shown)).toBeUndefined();
  });

  it("fr_017 Return needs a comment and Return to draft needs a reason, each in its own words", () => {
    expect(decisionTextProblem("return", "  ")).toBe(LIBRARY_WORDS.addComment);
    expect(decisionTextProblem("return-to-draft", "")).toBe(APPROVAL_WORDS.addReason);
    expect(decisionTextProblem("return", "Say what the range applies to.")).toBeUndefined();
  });

  it("dec_f022_13 a new version of a position never approved starts empty; of an approved one, from the approved wording", () => {
    const neverApproved = { ...POSITION, currentApproved: null } as PositionView;
    expect(startingValuesOf(neverApproved, "new")).toEqual({ title: "", positionType: "", wording: "" });
    expect(startingValuesOf(POSITION, "new").wording).toBe("Approved synthetic wording.");
    expect(startingValuesOf(POSITION, "edit").wording).toBe("Synthetic wording.");
  });
});

describe("T049 the decision dialog", () => {
  const noop = () => undefined;
  it("fr_016 Approve sends the submission number the page showed and the row version it read", async () => {
    const approveVersion = vi.fn(async () => POSITION);
    useClient({ approveVersion });
    const done = vi.fn();
    render(<DecisionDialog position={POSITION} decision="approve" onDone={done} onReturnedOut={noop} onClose={noop} />);
    fireEvent.click(screen.getByRole("button", { name: APPROVAL_WORDS.approveConfirm }));
    await waitFor(() => expect(done).toHaveBeenCalled());
    expect(approveVersion).toHaveBeenCalledWith(expect.any(String), POSITION.id, DRAFT.id, "7", 2);
  });

  it("fr_017 Return without a comment sends nothing and says what to add", async () => {
    const returnVersion = vi.fn(async () => POSITION);
    useClient({ returnVersion });
    render(<DecisionDialog position={POSITION} decision="return" onDone={noop} onReturnedOut={noop} onClose={noop} />);
    fireEvent.click(screen.getByRole("button", { name: APPROVAL_WORDS.returnConfirm }));
    expect(await screen.findByText(LIBRARY_WORDS.addComment)).toBeTruthy();
    expect(returnVersion).not.toHaveBeenCalled();
  });

  it("fr_017 a return that leaves the approver with no page says so and leaves the position", async () => {
    useClient({ returnVersion: vi.fn(async () => ({ returned: true as const })) });
    const out = vi.fn();
    render(<DecisionDialog position={POSITION} decision="return" onDone={noop} onReturnedOut={out} onClose={noop} />);
    fireEvent.change(screen.getByLabelText(/Comment/), { target: { value: "Say what the range applies to." } });
    fireEvent.click(screen.getByRole("button", { name: APPROVAL_WORDS.returnConfirm }));
    await waitFor(() => expect(out).toHaveBeenCalled());
  });

  it.each(["own_draft", "stale_submission", "approver_not_eligible"])("fr_025 the refusal %s is said in the contract's words and the dialog stays open", async (reason) => {
    useClient({ approveVersion: refusing(reason) });
    const done = vi.fn();
    render(<DecisionDialog position={POSITION} decision="approve" onDone={done} onReturnedOut={noop} onClose={noop} />);
    fireEvent.click(screen.getByRole("button", { name: APPROVAL_WORDS.approveConfirm }));
    expect(await screen.findByText(REFUSAL_WORDS[reason])).toBeTruthy();
    expect(done).not.toHaveBeenCalled();
    expect(document.body.textContent).not.toMatch(/\bscope\b/i);
  });

  it("fr_025 a change the hub could not confirm is tried again with the same key", async () => {
    const keys: string[] = [];
    let first = true;
    useClient({ approveVersion: vi.fn(async (key: string) => { keys.push(key); if (first) { first = false; throw new LibraryProblemError({ kind: "no_answer" }); } return POSITION; }) });
    render(<DecisionDialog position={POSITION} decision="approve" onDone={noop} onReturnedOut={noop} onClose={noop} />);
    fireEvent.click(screen.getByRole("button", { name: APPROVAL_WORDS.approveConfirm }));
    await waitFor(() => expect(keys.length).toBe(1));
    fireEvent.click(await screen.findByRole("button", { name: APPROVAL_WORDS.approveConfirm }));
    await waitFor(() => expect(keys.length).toBe(2));
    expect(keys[1]).toBe(keys[0]);
  });
});

describe("T049 the version editor", () => {
  it("fr_015 an empty wording sends nothing and names the field", async () => {
    const saveVersion = vi.fn(async () => POSITION);
    useClient({ saveVersion });
    render(<VersionEditor position={{ ...POSITION, openDraft: { ...DRAFT, status: "draft" } } as PositionView} mode="edit" onSaved={() => undefined} onClose={() => undefined} />);
    fireEvent.change(screen.getByLabelText(/Wording/), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: APPROVAL_WORDS.saveDraft }));
    expect(await screen.findByText(APPROVAL_WORDS.wordingRequired)).toBeTruthy();
    expect(saveVersion).not.toHaveBeenCalled();
  });

  it("fr_015 a changed wording is saved against the Draft's row version", async () => {
    const saveVersion = vi.fn(async () => POSITION);
    useClient({ saveVersion });
    const saved = vi.fn();
    render(<VersionEditor position={{ ...POSITION, openDraft: { ...DRAFT, status: "draft" } } as PositionView} mode="edit" onSaved={saved} onClose={() => undefined} />);
    fireEvent.change(screen.getByLabelText(/Wording/), { target: { value: "Synthetic new wording." } });
    fireEvent.click(screen.getByRole("button", { name: APPROVAL_WORDS.saveDraft }));
    await waitFor(() => expect(saved).toHaveBeenCalled());
    expect(saveVersion).toHaveBeenCalledWith(expect.any(String), POSITION.id, DRAFT.id, "7", { wording: "Synthetic new wording." });
  });
});
