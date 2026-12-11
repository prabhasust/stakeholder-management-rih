// @vitest-environment jsdom
// F-034 T036 (T-AREP-03, -06, -07 component parts; FR-035, FR-036, A-07; contracts/admin-area-ui.md section 6): the access-report page
// with a fake client. Written before the page (T037), so every case fails first (the page is a placeholder). Synthetic data only.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminSessionProvider } from "../../apps/web/src/features/admin/api/admin-session";
import type { AdminClient } from "../../apps/web/src/features/admin/api/admin-client";
import AccessReportPage from "../../apps/web/src/features/access-report/AccessReportPage";
import { RecordsProblem } from "../../apps/web/src/shared/records/records-client";

afterEach(cleanup);

const entry = (index: number, extra: Record<string, unknown> = {}) => ({
  requestId: `0000000${index}-0000-4000-8000-000000000000`, requesterId: `requester-${index}`, role: "placeholder-support-role-a", scopesOpened: ["scope-a"],
  levelsOpened: ["general"], reason: `SIMULATED DATA: support work ${index}`, requestedMinutes: 60, submittedAt: "2026-12-01T00:00:00.000Z", outcome: "approved",
  approverId: `approver-${index}`, actualStart: "2026-12-01T00:10:00.000Z", approvedEnd: "2026-12-01T01:10:00.000Z", actualEnd: "2026-12-01T01:10:00.000Z", endReason: "time-ended", ...extra,
});
const page = (entries: unknown[], nextPageToken?: string) => ({ from: "x", to: "y", entries, ...(nextPageToken === undefined ? {} : { nextPageToken }) });

function fakeClient(reply: (query: { from: string; to: string; pageToken?: string }) => unknown = () => page([entry(1), entry(2)])) {
  const client = { readAccessReport: vi.fn(async (query: { from: string; to: string; pageToken?: string }) => reply(query)) };
  return client as typeof client & AdminClient;
}
const show = (client: AdminClient) => render(<AdminSessionProvider client={client}><AccessReportPage /></AdminSessionProvider>);
const setPeriod = (from: string, to: string) => {
  fireEvent.change(screen.getByTestId("access-report-from"), { target: { value: from } });
  fireEvent.change(screen.getByTestId("access-report-to"), { target: { value: to } });
};
const show_ = () => fireEvent.click(screen.getByRole("button", { name: "Show report" }));
const FROM = "2026-12-01T00:00";
const TO = "2026-12-02T00:00";

describe("the period (T-AREP-03)", () => {
  it("us9_s3 an empty field is told beside the period and nothing is sent", () => {
    const client = fakeClient();
    show(client);
    setPeriod(FROM, "");
    show_();
    expect(screen.getAllByText("Enter a date and time.").length).toBeGreaterThan(0);
    expect(client.readAccessReport).not.toHaveBeenCalled();
  });

  it("us9_s3 a start after the end is told in words and nothing is sent", () => {
    const client = fakeClient();
    show(client);
    setPeriod(TO, FROM);
    show_();
    expect(screen.getByText("The start must be before the end.")).toBeTruthy();
    expect(client.readAccessReport).not.toHaveBeenCalled();
  });

  it("us9_s2 a good period asks for the first page of that period, as UTC times", async () => {
    const client = fakeClient();
    show(client);
    setPeriod(FROM, TO);
    show_();
    await screen.findByTestId("access-report-row-00000001-0000-4000-8000-000000000000");
    expect(client.readAccessReport).toHaveBeenCalledWith({ from: new Date(FROM).toISOString(), to: new Date(TO).toISOString(), pageToken: undefined });
  });

  it.each([
    ["The period starts before the retention period", "Choose a start date within the retention period."],
    ["from must not be after to", "The start must be before the end."],
    ["from and to must be dates and times", "Enter a date and time."],
    ["a title nobody has seen", "The hub could not show this period. Check the dates and try again."],
  ])("us9_s3 F-008's refusal %s is told as '%s', with no entries", async (title, words) => {
    show(fakeClient(() => { throw new RecordsProblem("bad_request", undefined, undefined, title); }));
    setPeriod(FROM, TO);
    show_();
    expect(await screen.findByText(words)).toBeTruthy();
    expect(screen.queryAllByTestId(/^access-report-row-/)).toEqual([]);
  });
});

describe("the table", () => {
  it("us9_s2 shows each entry with the columns of data-model section 10, in the order given", async () => {
    show(fakeClient());
    setPeriod(FROM, TO);
    show_();
    const row = await screen.findByTestId("access-report-row-00000001-0000-4000-8000-000000000000");
    for (const heading of ["Requester", "Approver", "Role", "Scopes opened", "Levels opened", "Reason", "Requested minutes", "Submitted", "Actual start", "Approved end", "Actual end", "Outcome", "Refusal code", "End reason"]) {
      expect(screen.getByRole("columnheader", { name: heading })).toBeTruthy();
    }
    expect(within(row).getByText("requester-1")).toBeTruthy();
    expect(within(row).getByText("SIMULATED DATA: support work 1")).toBeTruthy();
    const ids = screen.getAllByTestId(/^access-report-row-/).map((element) => element.getAttribute("data-testid"));
    expect(ids).toEqual(["access-report-row-00000001-0000-4000-8000-000000000000", "access-report-row-00000002-0000-4000-8000-000000000000"]);
  });

  it("us9_s7 a period with no entries says so in words", async () => {
    show(fakeClient(() => page([])));
    setPeriod(FROM, TO);
    show_();
    expect(await screen.findByText("No access report entries for this period.")).toBeTruthy();
  });

  it("us9_s2 Next page asks for the next token, and Previous page goes back to the earlier one", async () => {
    const client = fakeClient(({ pageToken }) => (pageToken === undefined ? page([entry(1)], "test-only-offset-1") : page([entry(2)])));
    show(client);
    setPeriod(FROM, TO);
    show_();
    await screen.findByTestId("access-report-row-00000001-0000-4000-8000-000000000000");
    expect((screen.getByRole("button", { name: "Previous page" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    await screen.findByTestId("access-report-row-00000002-0000-4000-8000-000000000000");
    expect(client.readAccessReport).toHaveBeenLastCalledWith(expect.objectContaining({ pageToken: "test-only-offset-1" }));
    expect((screen.getByRole("button", { name: "Next page" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Previous page" }));
    await waitFor(() => expect(screen.queryByTestId("access-report-row-00000001-0000-4000-8000-000000000000")).not.toBeNull());
    expect(client.readAccessReport).toHaveBeenLastCalledWith(expect.objectContaining({ pageToken: undefined }));
  });
});

describe("what the page does not offer (T-AREP-06)", () => {
  it("a_07 no export, download or print control is rendered, before or after a report", async () => {
    show(fakeClient());
    const controls = () => [...screen.queryAllByRole("button"), ...screen.queryAllByRole("link")].map((element) => element.textContent ?? "");
    expect(controls().filter((text) => /export|download|csv|print/i.test(text))).toEqual([]);
    setPeriod(FROM, TO);
    show_();
    await screen.findByTestId("access-report-row-00000001-0000-4000-8000-000000000000");
    expect(controls().filter((text) => /export|download|csv|print/i.test(text))).toEqual([]);
  });
});

describe("a failed read", () => {
  it("fr_035 an unavailable hub is told in words, never as an empty report", async () => {
    show(fakeClient(() => { throw new RecordsProblem("unavailable"); }));
    setPeriod(FROM, TO);
    show_();
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.queryByText("No access report entries for this period.")).toBeNull();
  });
});
