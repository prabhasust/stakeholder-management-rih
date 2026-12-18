// @vitest-environment jsdom
// F-033 T071 (FR-030, FR-031, NFR-005, NFR-UX-01; US4-s1, US4-s5, US2-s11), screens UI-09 and UI-10: the shared Export to Excel and
// Refresh workbook blocks. Export shows only for a list `listExportableLists` returned. When a workbook for the list already
// exists the backend answers `refresh_overwrites` and a confirmation shows its words before anything is replaced. The result shows the
// workbook name, an "Open in Excel" link only for an https:// address, the rows written and the left-out note. `too_many_rows` shows its
// words on refusal. Refresh shows the P-07 warning before it runs.
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ExportToExcel, RefreshWorkbook, type ExportClient, type ExportResult } from "../../apps/web/src/shared/export";
import { EXPORT_WORDS } from "../../apps/web/src/shared/export/export-messages";
import { RecordsProblem } from "../../apps/web/src/shared/records/records-client";
import { installDialogStandIn } from "../helpers/dialog-stand-in";

afterEach(cleanup);
installDialogStandIn();

const result = (extra: Partial<ExportResult> = {}): ExportResult => ({
  listId: "stakeholders", workbookName: "stakeholders.xlsx", openUrl: "https://files.example.invalid/SRIH%20exports/stakeholders.xlsx",
  rowCount: 23, leftOutColumns: [], leftOutRowCount: 0, refreshed: false, ...extra,
});
const fakeClient = (overrides: Partial<ExportClient> = {}): ExportClient => ({
  listExportable: vi.fn(async () => ["stakeholders", "risks"]),
  exportList: vi.fn(async () => result()),
  refreshList: vi.fn(async () => result({ refreshed: true })),
  ...overrides,
});

describe("UI-09 Export to Excel", () => {
  it("us4_s1 shows the button only for a list the backend returned, and nothing for another list", async () => {
    const client = fakeClient();
    const { unmount } = render(<ExportToExcel client={client} listId="stakeholders" />);
    expect(await screen.findByRole("button", { name: "Export to Excel" })).toBeTruthy();
    unmount();
    const { container } = render(<ExportToExcel client={client} listId="commitments" />);
    await waitFor(() => expect(client.listExportable).toHaveBeenCalledTimes(2));
    expect(container.querySelector("button")).toBeNull();
  });

  it("us4_s1 shows nothing while the lists load, and nothing for a user the backend gave no list or an error", async () => {
    const empty = fakeClient({ listExportable: vi.fn(async () => []) });
    const { container, unmount } = render(<ExportToExcel client={empty} listId="stakeholders" />);
    expect(container.querySelector("button")).toBeNull();
    await waitFor(() => expect(empty.listExportable).toHaveBeenCalled());
    expect(container.querySelector("button")).toBeNull();
    unmount();
    const failing = fakeClient({ listExportable: vi.fn().mockRejectedValue(new RecordsProblem("unavailable")) });
    const second = render(<ExportToExcel client={failing} listId="stakeholders" />);
    await waitFor(() => expect(failing.listExportable).toHaveBeenCalled());
    // Fail closed: a button that cannot be confirmed is not offered.
    expect(second.container.querySelector("button")).toBeNull();
  });

  it("us4_s5 exports with the list and the current query, and shows the workbook name, the Open in Excel link, and the rows written", async () => {
    const client = fakeClient();
    render(<ExportToExcel client={client} listId="stakeholders" query={{ filters: { personStatus: "active" }, sort: "fullName" }} />);
    fireEvent.click(await screen.findByRole("button", { name: "Export to Excel" }));
    const status = await screen.findByTestId("export-result");
    expect(status.textContent).toContain("stakeholders.xlsx");
    expect(status.textContent).toContain("23 rows");
    const link = screen.getByRole("link", { name: "Open in Excel" }) as HTMLAnchorElement;
    expect(link.href).toBe("https://files.example.invalid/SRIH%20exports/stakeholders.xlsx");
    expect((client.exportList as ReturnType<typeof vi.fn>).mock.calls[0][1]).toEqual({ listId: "stakeholders", query: { filters: { personStatus: "active" }, sort: "fullName" }, confirmReplace: false });
    expect(status.textContent).not.toContain(EXPORT_WORDS.export_left_out);
  });

  it("nfr_sec_t04 shows no link when the address is missing or is not https, so a script address is never made a link", async () => {
    for (const openUrl of [null, "javascript:alert(1)", "http://files.example.invalid/a.xlsx", undefined]) {
      const client = fakeClient({ exportList: vi.fn(async () => result({ openUrl: openUrl as never })) });
      const { unmount } = render(<ExportToExcel client={client} listId="stakeholders" />);
      fireEvent.click(await screen.findByRole("button", { name: "Export to Excel" }));
      await screen.findByTestId("export-result");
      expect(screen.queryByRole("link", { name: "Open in Excel" })).toBeNull();
      unmount();
    }
  });

  it("us4_s5 shows the left-out note in the data-model words when columns or rows were left out", async () => {
    const client = fakeClient({ exportList: vi.fn(async () => result({ leftOutColumns: ["Notes"], leftOutRowCount: 11 })) });
    render(<ExportToExcel client={client} listId="stakeholders" />);
    fireEvent.click(await screen.findByRole("button", { name: "Export to Excel" }));
    const status = await screen.findByTestId("export-result");
    expect(status.textContent).toContain(EXPORT_WORDS.export_left_out);
    expect(EXPORT_WORDS.export_left_out).toBe("Some columns or rows weren't exported because the workbook can't hold that information.");
  });

  it("us4_s6 asks before it replaces a workbook that exists: the refresh_overwrites words, then exports again with confirmReplace", async () => {
    const exportList = vi.fn()
      .mockRejectedValueOnce(new RecordsProblem("conflict", undefined, undefined, "refresh_overwrites"))
      .mockResolvedValueOnce(result());
    render(<ExportToExcel client={fakeClient({ exportList })} listId="stakeholders" />);
    fireEvent.click(await screen.findByRole("button", { name: "Export to Excel" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain(EXPORT_WORDS.refresh_overwrites);
    expect(exportList).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Replace the workbook" }));
    await screen.findByTestId("export-result");
    expect(exportList.mock.calls[1][1]).toMatchObject({ confirmReplace: true });
  });

  it("us4_s6 Cancel on the confirmation writes nothing more", async () => {
    const exportList = vi.fn().mockRejectedValueOnce(new RecordsProblem("conflict", undefined, undefined, "refresh_overwrites"));
    render(<ExportToExcel client={fakeClient({ exportList })} listId="stakeholders" />);
    fireEvent.click(await screen.findByRole("button", { name: "Export to Excel" }));
    await screen.findByRole("dialog");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(exportList).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("fr_030 too_many_rows shows its words and no result", async () => {
    const exportList = vi.fn().mockRejectedValue(new RecordsProblem("conflict", undefined, undefined, "too_many_rows"));
    render(<ExportToExcel client={fakeClient({ exportList })} listId="stakeholders" />);
    fireEvent.click(await screen.findByRole("button", { name: "Export to Excel" }));
    expect((await screen.findByRole("alert")).textContent).toContain("This list has more than 10,000 rows. Narrow it with a filter, then export.");
    expect(screen.queryByTestId("export-result")).toBeNull();
  });

  it("us2_s11 shows the usual words for any other failure, never the word scope, and keeps nothing in browser storage", async () => {
    const exportList = vi.fn().mockRejectedValue(new RecordsProblem("unavailable"));
    const { container } = render(<ExportToExcel client={fakeClient({ exportList })} listId="stakeholders" />);
    fireEvent.click(await screen.findByRole("button", { name: "Export to Excel" }));
    await screen.findByRole("alert");
    expect(container.textContent ?? "").not.toMatch(/scope/i);
    expect(JSON.stringify({ ...localStorage })).not.toContain("stakeholders");
    expect(JSON.stringify({ ...sessionStorage })).not.toContain("stakeholders");
  });

  it("nfr_ux_01 the button is disabled while an export runs, so one click is one export", async () => {
    let release: (value: ExportResult) => void = () => undefined;
    const exportList = vi.fn(() => new Promise<ExportResult>((resolve) => { release = resolve; }));
    render(<ExportToExcel client={fakeClient({ exportList })} listId="stakeholders" />);
    const button = await screen.findByRole("button", { name: "Export to Excel" }) as HTMLButtonElement;
    fireEvent.click(button);
    await waitFor(() => expect(button.disabled).toBe(true));
    fireEvent.click(button);
    release(result());
    await screen.findByTestId("export-result");
    expect(exportList).toHaveBeenCalledTimes(1);
  });
});

describe("UI-10 Refresh workbook", () => {
  it("us4_s6 shows the P-07 warning before it runs, and runs with confirmReplace only after Replace", async () => {
    const client = fakeClient();
    render(<RefreshWorkbook client={client} listId="stakeholders" />);
    fireEvent.click(await screen.findByRole("button", { name: "Refresh workbook" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain(EXPORT_WORDS.refresh_overwrites);
    expect(client.refreshList).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Replace the workbook" }));
    const status = await screen.findByTestId("export-result");
    expect(client.refreshList).toHaveBeenCalledWith(expect.objectContaining({ idempotencyKey: expect.any(String) }), { listId: "stakeholders", confirmReplace: true });
    expect(status.textContent).toContain("stakeholders.xlsx");
  });

  it("us4_s8 a missing workbook says so in the usual not found words and offers no hint about other users", async () => {
    const refreshList = vi.fn().mockRejectedValue(new RecordsProblem("not_found"));
    render(<RefreshWorkbook client={fakeClient({ refreshList })} listId="stakeholders" />);
    fireEvent.click(await screen.findByRole("button", { name: "Refresh workbook" }));
    fireEvent.click(await screen.findByRole("button", { name: "Replace the workbook" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/export it again/i);
  });

  it("nfr_ux_01 Cancel closes the warning and runs nothing", async () => {
    const client = fakeClient();
    render(<RefreshWorkbook client={client} listId="stakeholders" />);
    fireEvent.click(await screen.findByRole("button", { name: "Refresh workbook" }));
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));
    expect(client.refreshList).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
