// @vitest-environment jsdom
// F-033 T047 (FR-011, NFR-005, NFR-UX-01; US2-s1, US2-s2, US2-s11), screens UI-01 to UI-04: the batch list, the batch page and the
// exception actions. Each screen shows only what the backend returned, offers an action only when the backend allowed it,
// uses the words of data-model §8 and never the word "scope". The pages that fetch are covered by the system tests.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BatchList, type BatchListView } from "../../apps/web/src/features/migration/BatchList";
import { BatchPage, BatchView } from "../../apps/web/src/features/migration/BatchPage";
import type { RegisterClient } from "../../apps/web/src/features/register/register-client";
import { RegisterSessionProvider } from "../../apps/web/src/features/register/register-session";
import { installDialogStandIn } from "../helpers/dialog-stand-in";
import { StartImportDialog } from "../../apps/web/src/features/migration/StartImportDialog";
import { MigrationSessionProvider } from "../../apps/web/src/features/migration/migration-session-provider";
import { ExceptionActions } from "../../apps/web/src/features/migration/ExceptionActions";
import { MIGRATION_WORDS, migrationRefusalWords } from "../../apps/web/src/features/migration/migration-messages";
import { RecordsProblem } from "../../apps/web/src/shared/records/records-client";
import type { MigrationBatch, MigrationRow } from "../../apps/web/src/features/migration/migration-client";

afterEach(cleanup);

const ID = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const batch = (n: number, extra: Partial<MigrationBatch> = {}): MigrationBatch => ({
  id: ID(n), version: "1", source: "aria-extract", templateCode: "aria-people", fileKind: "people", sourceName: `aria-people-${n}.csv`,
  status: "checked", startedBy: { id: ID(900), displayName: "Test Steward" }, rowCount: 10,
  counts: { unchecked: 0, exceptions: 2, loaded: 5, merged: 1, rejected: 2, pending: 2 }, discardedColumns: [], sensitivity: "general", ...extra,
});
const row = (n: number, extra: Partial<MigrationRow> = {}): MigrationRow => ({
  id: ID(n), version: "1", rowNumber: n, rowData: { givenName: "Test", familyName: "Person", workEmail: "test.person@example.invalid" },
  checkResult: "exception", exceptionReason: "organisation-not-matched", maskedFields: [], actions: ["accept", "reject"], ...extra,
});
const ready = (batches: MigrationBatch[], extra: Partial<Extract<BatchListView, { state: "ready" }>> = {}): BatchListView =>
  ({ state: "ready", batches, words: "Showing 1 to 25", hasPrevious: false, hasNext: false, ...extra });
const noop = () => undefined;
const listProps = { onOpen: noop, onStart: noop, onTryAgain: noop, onPrevious: noop, onNext: noop };

describe("UI-01 the batch list", () => {
  it("us2_s1 shows each batch's source, file, status, counts by outcome and who started it, in the backend's order", () => {
    render(<BatchList view={ready([batch(2), batch(1, { source: "se-master-spreadsheet", status: "signed-off" })])} {...listProps} />);
    const rows = screen.getAllByTestId("batch-row");
    expect(rows).toHaveLength(2);
    const first = within(rows[0]);
    expect(first.getByText("ARIA extract")).toBeTruthy();
    expect(first.getByText("aria-people-2.csv")).toBeTruthy();
    expect(first.getByText("Checked")).toBeTruthy();
    expect(first.getByText("Loaded 5, merged 1, rejected 2, exceptions 2")).toBeTruthy();
    expect(first.getByText("Test Steward")).toBeTruthy();
    expect(within(rows[1]).getByText("S&E master spreadsheet")).toBeTruthy();
    expect(within(rows[1]).getByText("Signed off")).toBeTruthy();
  });

  it("us2_s1 opens a batch from its file name", () => {
    const open = vi.fn();
    render(<BatchList view={ready([batch(1)])} {...listProps} onOpen={open} />);
    fireEvent.click(screen.getByRole("button", { name: "aria-people-1.csv" }));
    expect(open).toHaveBeenCalledWith(ID(1));
  });

  it("us2_s1 offers Start an import, and Next only when the backend gave a next page", () => {
    const start = vi.fn();
    const next = vi.fn();
    const { rerender } = render(<BatchList view={ready([batch(1)])} {...listProps} onStart={start} />);
    fireEvent.click(screen.getByRole("button", { name: "Start an import" }));
    expect(start).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
    rerender(<BatchList view={ready([batch(1)], { hasNext: true })} {...listProps} onNext={next} />);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(next).toHaveBeenCalledTimes(1);
  });

  it("us2_s11 shows loading, the empty words, an error with Try again, and never the word scope", () => {
    const again = vi.fn();
    const { rerender, container } = render(<BatchList view={{ state: "loading" }} {...listProps} />);
    expect(screen.getByRole("status")).toBeTruthy();
    rerender(<BatchList view={ready([])} {...listProps} />);
    expect(screen.getByText("No imports yet.")).toBeTruthy();
    rerender(<BatchList view={{ state: "error", message: "The hub could not answer. Try again." }} {...listProps} onTryAgain={again} />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(again).toHaveBeenCalledTimes(1);
    expect(container.textContent ?? "").not.toMatch(/scope/i);
  });
});

describe("UI-03 the batch page", () => {
  const view = (b: MigrationBatch, extra = {}) => ({ batch: b, progress: undefined, refusal: undefined, ...extra });
  const handlers = { onCheck: vi.fn(), onLoad: vi.fn(), onSignOff: vi.fn() };

  it("us2_s2 offers Check while rows are unchecked or being checked, and nothing to load until the exceptions are acted on", () => {
    render(<BatchView {...view(batch(1, { status: "staged", counts: { unchecked: 10, exceptions: 0, loaded: 0, merged: 0, rejected: 0, pending: 0 } }))} {...handlers} />);
    expect(screen.getByRole("button", { name: "Check" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Load" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Sign off" })).toBeNull();
  });

  it("us2_s2 offers Load on a checked batch, Sign off on a loaded one and nothing on a signed-off one", () => {
    const { rerender } = render(<BatchView {...view(batch(1, { status: "checked" }))} {...handlers} />);
    fireEvent.click(screen.getByRole("button", { name: "Load" }));
    expect(handlers.onLoad).toHaveBeenCalledTimes(1);
    rerender(<BatchView {...view(batch(1, { status: "loaded" }))} {...handlers} />);
    fireEvent.click(screen.getByRole("button", { name: "Sign off" }));
    expect(handlers.onSignOff).toHaveBeenCalledTimes(1);
    rerender(<BatchView {...view(batch(1, { status: "signed-off", signedOffBy: { id: ID(900), displayName: "Test Steward" }, signedOffAt: "2026-11-27T01:00:00.000Z" }))} {...handlers} />);
    expect(screen.queryByRole("button", { name: "Check" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Load" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Sign off" })).toBeNull();
    expect(screen.getByText(/Signed off by Test Steward on 27 Nov 2026/)).toBeTruthy();
  });

  it("us2_s2 shows step progress in words", () => {
    render(<BatchView {...view(batch(1, { status: "checking" }), { progress: { step: "check", done: 150, remaining: 150 } })} {...handlers} />);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("150");
    expect(screen.getByText("Checked 150 of 300")).toBeTruthy();
  });

  // The approved words of `spreadsheet_first` (data-model §8) hold the word "scope", so the screen shows them exactly and the
  // no-"scope" checks in this file leave that one message out (implementation-notes.md, round 17).
  it("us2_s11 shows the refused words for each refusal code and the discarded column names", () => {
    const { rerender } = render(<BatchView {...view(batch(1, { discardedColumns: ["Comments", "Status colour"] }), { refusal: "exceptions_open" })} {...handlers} />);
    expect(screen.getByRole("alert").textContent).toBe(MIGRATION_WORDS.exceptions_open);
    expect(screen.getByText(/Comments/)).toBeTruthy();
    rerender(<BatchView {...view(batch(1), { refusal: "spreadsheet_first" })} {...handlers} />);
    expect(screen.getByRole("alert").textContent).toBe("Load the S&E master spreadsheet for this scope first.");
    rerender(<BatchView {...view(batch(1), { refusal: "batch_closed" })} {...handlers} />);
    expect(screen.getByRole("alert").textContent).toBe("This batch is signed off and can't be changed.");
  });

  it("us2_s11 maps the three refusal codes to the data-model words and any other code to nothing", () => {
    expect(migrationRefusalWords("spreadsheet_first")).toBe("Load the S&E master spreadsheet for this scope first.");
    expect(migrationRefusalWords("exceptions_open")).toBe("Act on every exception before you load.");
    expect(migrationRefusalWords("batch_closed")).toBe("This batch is signed off and can't be changed.");
    expect(migrationRefusalWords("something_else")).toBeUndefined();
  });
});

describe("UI-03 the batch page signs a batch off", () => {
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

  // The contract's signOffMigrationBatch answers with a WriteResult (id and version), not the batch. Found by the TS-39 journey: the page
  // used the answer as the batch, so it never showed who signed off. It must read the batch again.
  it("fr_015 reads the batch again after sign-off and then shows who signed it off, with no button left", async () => {
    let signedOff = false;
    const signedOffBatch = batch(1, { status: "signed-off", version: "2", signedOffBy: { id: ID(900), displayName: "Test Steward" }, signedOffAt: "2026-11-27T01:00:00.000Z" });
    const fetchImpl = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      const path = String(url);
      if (init?.method === "POST" && path.endsWith("/sign-off")) { signedOff = true; return json({ id: ID(1), version: "2" }); }
      if (path.includes("/rows")) return json({ rows: [] });
      return json(signedOff ? signedOffBatch : batch(1, { status: "loaded" }));
    }) as unknown as typeof fetch;
    render(
      <RegisterSessionProvider client={{} as RegisterClient} user={{ id: ID(900), displayName: "Test Steward" }}>
        <MigrationSessionProvider signIn={{ getToken: async () => "test-token", fetchImpl }}><BatchPage batchId={ID(1)} /></MigrationSessionProvider>
      </RegisterSessionProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "Sign off" }));
    expect(await screen.findByText(/Signed off by Test Steward/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Sign off" })).toBeNull();
  });
});

describe("UI-04 the exception actions", () => {
  const search = vi.fn(async () => [{ id: ID(70), name: "Test Organisation Seventy" }]);

  it("us2_s2 shows the row data, the failed check in words, and only the actions the backend allowed", () => {
    render(<ExceptionActions rows={[row(1, { actions: ["accept", "reject"] })]} onAct={vi.fn()} search={search} />);
    const card = within(screen.getByTestId("exception-row"));
    expect(card.getByText("test.person@example.invalid")).toBeTruthy();
    expect(card.getByText("The organisation in this row isn't in the hub.")).toBeTruthy();
    expect(card.getByRole("button", { name: "Accept" })).toBeTruthy();
    expect(card.getByRole("button", { name: "Reject" })).toBeTruthy();
    expect(card.queryByRole("button", { name: "Merge" })).toBeNull();
  });

  it("us2_s2 shows a proposed match as a name and link only when the backend returned one", () => {
    const rows = [
      row(1, { exceptionReason: "duplicate-ambiguous", actions: ["merge", "reject"], matchResult: { kind: "matches-record", target: ID(80), targetName: "Test Person Eighty", reason: "same-name-and-organisation" } }),
      row(2, { exceptionReason: "duplicate-ambiguous", actions: ["reject"], matchResult: { kind: "matches-record", target: ID(81) } }),
    ];
    render(<ExceptionActions rows={rows} onAct={vi.fn()} search={search} />);
    const cards = screen.getAllByTestId("exception-row");
    expect(within(cards[0]).getByRole("link", { name: "Test Person Eighty" }).getAttribute("href")).toBe(`/stakeholders/people/${ID(80)}`);
    expect(within(cards[1]).queryByRole("link")).toBeNull();
    expect(within(cards[1]).queryByText(ID(81))).toBeNull();
  });

  it("us2_s2 sends Reject with the steward's note", async () => {
    const act = vi.fn(async () => undefined);
    render(<ExceptionActions rows={[row(1)]} onAct={act} search={search} />);
    fireEvent.change(screen.getByLabelText("Note"), { target: { value: "Not one of ours." } });
    fireEvent.click(screen.getByRole("button", { name: "Reject" }));
    await waitFor(() => expect(act).toHaveBeenCalledWith(ID(1), { action: "reject", note: "Not one of ours." }));
  });

  it("us2_s2 sends Accept with the organisation the steward chose through the search", async () => {
    const act = vi.fn(async () => undefined);
    render(<ExceptionActions rows={[row(1)]} onAct={act} search={search} />);
    expect((screen.getByRole("button", { name: "Accept" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Search organisations"), { target: { value: "Seventy" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    fireEvent.click(await screen.findByRole("option", { name: /Test Organisation Seventy/ }));
    fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    await waitFor(() => expect(act).toHaveBeenCalledWith(ID(1), { action: "accept", chosenOrganisation: ID(70) }));
  });

  it("us2_s2 sends Merge into the proposed record", async () => {
    const act = vi.fn(async () => undefined);
    const merging = row(1, { exceptionReason: "duplicate-ambiguous", actions: ["merge", "reject"], matchResult: { kind: "matches-record", target: ID(80), targetName: "Test Person Eighty" } });
    render(<ExceptionActions rows={[merging]} onAct={act} search={search} />);
    fireEvent.click(screen.getByRole("button", { name: "Merge" }));
    await waitFor(() => expect(act).toHaveBeenCalledWith(ID(1), { action: "merge", mergeTarget: ID(80) }));
  });

  it("us2_s11 shows an opinion column as Hidden, and the empty words", () => {
    const masked = row(1, { rowData: { givenName: "Test", notes: null }, maskedFields: ["notes"] });
    const { rerender } = render(<ExceptionActions rows={[masked]} onAct={vi.fn()} search={search} />);
    expect(within(screen.getByTestId("exception-row")).getByText("Hidden")).toBeTruthy();
    rerender(<ExceptionActions rows={[]} onAct={vi.fn()} search={search} />);
    expect(screen.getByText("No exceptions.")).toBeTruthy();
  });

  it("us2_s11 shows a refused action in the data-model words and keeps the row", async () => {
    const act = vi.fn(async () => { throw new RecordsProblem("conflict", undefined, undefined, "batch_closed"); });
    const { container } = render(<ExceptionActions rows={[row(1)]} onAct={act} search={search} />);
    fireEvent.click(screen.getByRole("button", { name: "Reject" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("This batch is signed off and can't be changed."));
    expect(screen.getAllByTestId("exception-row")).toHaveLength(1);
    expect(container.textContent ?? "").not.toMatch(/\bscope\b/i);
  });
});

describe("UI-02 the Start an import dialog", () => {
  installDialogStandIn();
  const templates = [
    { code: "aria-people", source: "aria-extract", fileKind: "people", columns: [] },
    { code: "se-contacts", source: "se-master-spreadsheet", fileKind: "contacts", columns: [] },
  ];
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  const signIn = (fetchImpl: typeof fetch) => ({ getToken: async () => "test-token", fetchImpl });
  const dialog = (fetchImpl: typeof fetch, onStaged = vi.fn()) =>
    render(<MigrationSessionProvider signIn={signIn(fetchImpl)}><StartImportDialog onClose={noop} onStaged={onStaged} /></MigrationSessionProvider>);

  it("us2_s1 sends the chosen CSV file's text in one request and then names the columns left out", async () => {
    const calls: Array<{ url: string; body?: string }> = [];
    const fetchImpl = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(url), body: init?.body as string | undefined });
      return String(url).endsWith("/templates") ? json({ templates }) : json({ ...batch(5, { status: "staged", discardedColumns: ["Comments"] }) }, 201);
    }) as unknown as typeof fetch;
    const onStaged = vi.fn();
    const { container } = dialog(fetchImpl, onStaged);
    const chooser = await screen.findByLabelText("CSV file");
    fireEvent.change(chooser, { target: { files: [new File(["givenName,familyName\nTest,Person\n"], "people.csv", { type: "text/csv" })] } });
    fireEvent.click(screen.getByRole("button", { name: "Stage the file" }));
    expect(await screen.findByText(/Columns left out of this import: Comments/)).toBeTruthy();
    const post = calls.find((call) => call.body !== undefined)!;
    expect(post.url).toBe("/api/v1/migration/batches");
    expect(JSON.parse(post.body!)).toEqual({ templateCode: "aria-people", scope: "network", sensitivity: "general", csv: { fileName: "people.csv", text: "givenName,familyName\nTest,Person\n" } });
    fireEvent.click(screen.getByRole("button", { name: "Open the batch" }));
    expect(onStaged).toHaveBeenCalledTimes(1);
    expect(container.textContent ?? "").not.toMatch(/scope/i);
  });

  it("us2_s1 asks for a workbook path and table for the master spreadsheet, and no file", async () => {
    dialog((async () => json({ templates })) as unknown as typeof fetch);
    fireEvent.change(await screen.findByLabelText("Template"), { target: { value: "se-contacts" } });
    expect(screen.getByLabelText("Workbook path in your drive")).toBeTruthy();
    expect(screen.getByLabelText("Table")).toBeTruthy();
    expect(screen.queryByLabelText("CSV file")).toBeNull();
    expect((screen.getByRole("button", { name: "Stage the file" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("us2_s11 says a file not in the template's shape in words and keeps the dialog open", async () => {
    const fetchImpl = vi.fn(async (url: RequestInfo | URL) =>
      String(url).endsWith("/templates") ? json({ templates }) : json({ type: "urn:srih:problem:bad_request", field: "file" }, 400)) as unknown as typeof fetch;
    dialog(fetchImpl);
    fireEvent.change(await screen.findByLabelText("CSV file"), { target: { files: [new File(["x"], "bad.csv")] } });
    fireEvent.click(screen.getByRole("button", { name: "Stage the file" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/isn't in the shape/);
    expect(screen.getByRole("button", { name: "Stage the file" })).toBeTruthy();
  });
});
