// @vitest-environment jsdom
// F-033 T060 (FR-017, NFR-005, NFR-UX-01; US3-s1, US3-s7, US2-s11), screens UI-05 and UI-06: the Import from OneNote dialog and the
// OneNote variant of the capture review. The dialog lists only the notebooks and sections the backend returned, as a checklist; it
// shows progress and ends with created, skipped and not imported with reasons. The review shows the source "OneNote page", the title
// and changed time, the page text read on open, and the `ai_unavailable` words of data-model §8 while no suggestions exist.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OneNoteCaptureReview } from "../../apps/web/src/features/capture/OneNoteCaptureReview";
import { ImportOneNoteDialog } from "../../apps/web/src/features/migration/ImportOneNoteDialog";
import type { ImportResult, NotebookChoice, OneNoteClient } from "../../apps/web/src/features/migration/onenote-client";
import { MIGRATION_WORDS } from "../../apps/web/src/features/migration/migration-messages";
import { RecordsProblem } from "../../apps/web/src/shared/records/records-client";
import { installDialogStandIn } from "../helpers/dialog-stand-in";

afterEach(cleanup);
installDialogStandIn();

const notebooks: NotebookChoice[] = [
  { notebookRef: "NB-1", name: "Network engagement notes", sections: [{ sectionRef: "SEC-1", name: "Meetings" }, { sectionRef: "SEC-2", name: "Calls" }] },
  { notebookRef: "NB-2", name: "Planning relationships", sections: [{ sectionRef: "SEC-3", name: "Briefings" }] },
];
const done = (extra: Partial<ImportResult> = {}): ImportResult => ({ created: 0, skipped: [], notImported: [], next: null, ...extra });
const fakeClient = (overrides: Partial<OneNoteClient> = {}): OneNoteClient => ({
  listNotebooks: vi.fn(async () => notebooks),
  importPages: vi.fn(async () => done()),
  ...overrides,
});
const noop = () => undefined;

describe("UI-05 the Import from OneNote dialog", () => {
  it("us3_s1 lists only the notebooks and sections the backend returned, as a checklist", async () => {
    render(<ImportOneNoteDialog client={fakeClient()} onClose={noop} />);
    expect(await screen.findByRole("checkbox", { name: "Network engagement notes" })).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: "Planning relationships" })).toBeTruthy();
    for (const name of ["Meetings", "Calls", "Briefings"]) expect(screen.getByRole("checkbox", { name })).toBeTruthy();
    expect(screen.getAllByRole("checkbox")).toHaveLength(5);
  });

  it("us3_s1 imports the ticked notebook and the ticked section, repeating the choice with each cursor until there is none", async () => {
    const importPages = vi.fn()
      .mockResolvedValueOnce(done({ created: 20, next: "1.0.0" }))
      .mockResolvedValueOnce(done({ created: 3, skipped: [{ pageRef: "PG-1", reason: "already-imported" }], notImported: [{ pageRef: "PG-9", reason: "bad_data" }] }));
    render(<ImportOneNoteDialog client={fakeClient({ importPages })} onClose={noop} />);
    fireEvent.click(await screen.findByRole("checkbox", { name: "Network engagement notes" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Briefings" }));
    fireEvent.click(screen.getByRole("button", { name: "Import" }));
    await screen.findByText(/Created 23/);
    expect(importPages).toHaveBeenCalledTimes(2);
    expect(importPages.mock.calls[0][1]).toEqual({ notebooks: ["NB-1"], sections: ["SEC-3"] });
    expect(importPages.mock.calls[1][1]).toEqual({ notebooks: ["NB-1"], sections: ["SEC-3"], cursor: "1.0.0" });
    // Each step is a new action, so each carries its own key.
    expect(importPages.mock.calls[0][0].idempotencyKey).not.toBe(importPages.mock.calls[1][0].idempotencyKey);
  });

  it("us3_s1 shows progress while it runs, and ends with created, skipped and not imported with the reason in words", async () => {
    let release: (result: ImportResult) => void = noop;
    const importPages = vi.fn()
      .mockResolvedValueOnce(done({ created: 20, next: "0.0.20" }))
      .mockImplementationOnce(() => new Promise<ImportResult>((resolve) => { release = resolve; }));
    render(<ImportOneNoteDialog client={fakeClient({ importPages })} onClose={noop} />);
    fireEvent.click(await screen.findByRole("checkbox", { name: "Meetings" }));
    fireEvent.click(screen.getByRole("button", { name: "Import" }));
    expect((await screen.findByRole("status")).textContent).toContain("Imported 20 pages so far");
    release(done({ created: 2, skipped: [{ pageRef: "PG-1", reason: "already-imported" }, { pageRef: "PG-2", reason: "already-imported" }], notImported: [{ pageRef: "PG-8", reason: "bad_data" }, { pageRef: "PG-9", reason: "too_large" }] }));
    const summary = await screen.findByTestId("import-summary");
    expect(summary.textContent).toContain("Created 22");
    expect(summary.textContent).toContain("Skipped (already imported) 2");
    expect(summary.textContent).toContain("Not imported 2");
    expect(summary.textContent).toContain("The page could not be read");
    expect(summary.textContent).toContain("The page is too large");
    expect(summary.textContent).not.toMatch(/PG-/);
  });

  it("us2_s11 shows loading, the empty words, an error with Try again, and the refusal words", async () => {
    const listNotebooks = vi.fn()
      .mockRejectedValueOnce(new RecordsProblem("unavailable"))
      .mockResolvedValueOnce([]);
    const { unmount } = render(<ImportOneNoteDialog client={fakeClient({ listNotebooks })} onClose={noop} />);
    expect(screen.getByRole("status")).toBeTruthy();
    await screen.findByRole("alert");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("You have no notebooks.")).toBeTruthy();
    unmount();

    const refused = vi.fn().mockRejectedValue(new RecordsProblem("not_found"));
    render(<ImportOneNoteDialog client={fakeClient({ importPages: refused })} onClose={noop} />);
    fireEvent.click(await screen.findByRole("checkbox", { name: "Calls" }));
    fireEvent.click(screen.getByRole("button", { name: "Import" }));
    await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
    // The refusal gives no hint whether the notebook exists or is someone else's.
    expect(within(screen.getByRole("alert")).queryByText(/NB-|SEC-/)).toBeNull();
  });

  it("nfr_ux_01 the Import button needs a ticked notebook or section, and Cancel closes the dialog", async () => {
    const close = vi.fn();
    render(<ImportOneNoteDialog client={fakeClient()} onClose={close} />);
    await screen.findByRole("checkbox", { name: "Meetings" });
    expect((screen.getByRole("button", { name: "Import" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("checkbox", { name: "Meetings" }));
    expect((screen.getByRole("button", { name: "Import" }) as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("us2_s11 never uses the word scope, and keeps no notebook id in browser storage", async () => {
    const { container } = render(<ImportOneNoteDialog client={fakeClient()} onClose={noop} />);
    fireEvent.click(await screen.findByRole("checkbox", { name: "Meetings" }));
    expect(container.textContent ?? "").not.toMatch(/scope/i);
    expect(JSON.stringify({ ...localStorage })).not.toContain("NB-");
    expect(JSON.stringify({ ...sessionStorage })).not.toContain("NB-");
  });
});

describe("UI-06 the OneNote capture item", () => {
  const review = { id: "i-1", version: "1", status: "new", sourceType: "onenote-page", title: "Gas transition timetable meeting", occurredAt: "2026-11-19T00:00:00.000Z", people: [], attachments: [], marks: [], canConfirm: true, scopeChoices: ["network"], sensitivityChoices: ["general"] } as never;

  it("us3_s7 shows the source as OneNote page, the title, the changed time and the page text read on open", () => {
    render(<OneNoteCaptureReview review={review} source={{ outcome: "opened", subject: "Gas transition timetable meeting", bodyText: "Minutes. Attendees: A and B." }} />);
    expect(screen.getByText("OneNote page")).toBeTruthy();
    expect(screen.getByText("Gas transition timetable meeting")).toBeTruthy();
    expect(screen.getByText(/19 Nov 2026/)).toBeTruthy();
    expect(screen.getByText("Minutes. Attendees: A and B.")).toBeTruthy();
  });

  it("us3_s7 says no text found for an opened page with no text, and that the page is gone or unavailable otherwise", () => {
    const { rerender } = render(<OneNoteCaptureReview review={review} source={{ outcome: "opened", bodyText: "" }} />);
    expect(screen.getByText("No text found")).toBeTruthy();
    rerender(<OneNoteCaptureReview review={review} source={{ outcome: "source_gone" }} />);
    expect(screen.getByRole("status").textContent).toMatch(/no longer/i);
    rerender(<OneNoteCaptureReview review={review} source={{ outcome: "unavailable" }} />);
    expect(screen.getByRole("status").textContent).toMatch(/can't be opened/i);
    rerender(<OneNoteCaptureReview review={review} source={undefined} />);
    expect(screen.getByRole("status").textContent).toMatch(/opening/i);
  });

  it("us3_s7 shows the ai_unavailable words while no suggestions exist, and no AI suggested label", () => {
    const { container } = render(<OneNoteCaptureReview review={review} source={{ outcome: "opened", bodyText: "x" }} />);
    expect(screen.getByText(MIGRATION_WORDS.ai_unavailable)).toBeTruthy();
    expect(container.textContent ?? "").not.toMatch(/AI suggested/);
  });

  it("us3_s7 shows the page text as text, never as HTML", () => {
    const { container } = render(<OneNoteCaptureReview review={review} source={{ outcome: "opened", bodyText: "<img src=x onerror=alert(1)>" }} />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toContain("<img src=x onerror=alert(1)>");
  });
});
