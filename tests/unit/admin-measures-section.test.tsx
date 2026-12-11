// @vitest-environment jsdom
// F-034 T033 (T-AMEA-01, -03, -07 screen parts; FR-023 to FR-027, FR-030; contracts/admin-area-ui.md section 5): the Success measures
// section with a fake admin client. Written before the screen (T035), so every case fails first (no module). Synthetic data only.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminSessionProvider } from "../../apps/web/src/features/admin/api/admin-session";
import type { AdminClient } from "../../apps/web/src/features/admin/api/admin-client";
import { SuccessMeasuresSection } from "../../apps/web/src/features/admin/measures/SuccessMeasuresSection";
import { RecordsProblem } from "../../apps/web/src/shared/records/records-client";
import { installDialogStandIn } from "../helpers/dialog-stand-in";

installDialogStandIn();
afterEach(cleanup);

const measure = (id: string, whereMeasured: string, target: Record<string, unknown>, rest: Record<string, unknown>) => ({
  id, whereMeasured, target: { settingKey: `measure.target.${id}`, ...target }, ...rest,
});
const MEASURES = {
  measures: [
    measure("capture-rate", "FS-CAP-10", { kind: "percentage", number: 80 }, { status: "not-measured-yet", statusReason: "not-merged", measuredBy: ["F-018"] }),
    measure("six-week-question", "FS-ASK-01", { kind: "fixed-text", text: "Answered with sources; checked as accurate" }, {
      status: "met", periodFrom: "2026-11-27", periodTo: "2026-11-27",
      value: { manualResult: { id: "r1", measure: "six-week-question", met: true, checkedOn: "2026-11-27", checkedBy: "Synthetic Checker", enteredOn: "2026-11-27T01:00:00.000Z" } },
    }),
    measure("briefing-time", "FS-BRF-01", { kind: "minutes", number: 5 }, { status: "not-measured-yet", statusReason: "not-merged", measuredBy: ["F-030"] }),
    measure("commitments", "FS-COM-01", { kind: "percentage", number: 100 }, { status: "not-met", value: { percentage: 99, counted: 104 } }),
    measure("ai-trust", "FS-ACC-06", { kind: "percentage", number: 100 }, {
      status: "not-measured-yet", statusReason: "not-merged",
      parts: [
        { id: "ai-lines", status: "not-measured-yet", statusReason: "not-merged", measuredBy: ["F-028", "F-030"] },
        { id: "permission-tests", status: "met", value: { manualResult: { id: "r2", measure: "ai-trust-permission-tests", met: true, checkedOn: "2026-11-27", checkedBy: "Second Checker", enteredOn: "2026-11-27T01:00:00.000Z" } } },
      ],
    }),
    measure("use", "FS-ADM-03", { kind: "percentage", number: 100 }, { status: "not-met", periodFrom: "2026-11-23", periodTo: "2026-11-29", value: { activeUsers: 6, pilotUsers: 8 } }),
  ],
};
const noData = { measures: MEASURES.measures.map((entry) => (entry.id === "commitments" ? { ...entry, status: "not-measured-yet", statusReason: "no-data", value: undefined } : entry)) };
const noResult = { measures: MEASURES.measures.map((entry) => (entry.id === "six-week-question" ? { ...entry, status: "not-measured-yet", statusReason: "no-result", value: undefined } : entry)) };

const SETTING = {
  key: "measure.target.commitments", name: "Target: commitments with owner and due date", description: "d", kind: "percentage", unit: "%", limits: { min: 1, max: 100 },
  fsDefault: 100, change: "here", ownedBy: "F-034", state: "readable", value: 100, version: "3",
};

function fakeClient(measures: unknown = MEASURES) {
  const client = {
    // The client gives the list inside `measures`, as the section reads it.
    readSuccessMeasures: vi.fn(async () => (measures as { measures: unknown[] }).measures),
    addManualMeasureResult: vi.fn(async (_measure: string, body: Record<string, unknown>) => ({ id: "new", measure: "six-week-question", enteredOn: "2026-12-01T00:00:00.000Z", ...body })),
    readAdminSettings: vi.fn(async () => [SETTING]),
    changeAdminSetting: vi.fn(async () => ({ ...SETTING, value: 99, version: "4" })),
  };
  return client as typeof client & AdminClient;
}
const show = (client: AdminClient) => render(<AdminSessionProvider client={client}><SuccessMeasuresSection /></AdminSessionProvider>);
const row = (id: string) => screen.getByTestId(`admin-measure-${id}`);

describe("the six rows (T-AMEA-01)", () => {
  it("fr_023 shows six rows in the fixed order, each with its target, where it is measured and its status in words", async () => {
    show(fakeClient());
    await screen.findByTestId("admin-measure-use");
    const rows = screen.getAllByTestId(/^admin-measure-[a-z-]+$/).map((element) => element.getAttribute("data-testid"));
    expect(rows).toEqual(["capture-rate", "six-week-question", "briefing-time", "commitments", "ai-trust", "use"].map((id) => `admin-measure-${id}`));
    expect(within(row("commitments")).getByText("Measured in FS-COM-01")).toBeTruthy();
    expect(within(row("commitments")).getByText("Not met")).toBeTruthy();
    expect(within(row("commitments")).getByText(/99%/)).toBeTruthy();
    expect(within(row("commitments")).getByText(/Target: 100%/)).toBeTruthy();
    expect(within(row("six-week-question")).getByText("Met")).toBeTruthy();
    expect(within(row("six-week-question")).getByText(/Answered with sources; checked as accurate/)).toBeTruthy();
    expect(within(row("use")).getByText(/6 of 8 pilot users/)).toBeTruthy();
  });

  it("fr_026 a measure another feature defines says who measures it and when, and shows no value", async () => {
    show(fakeClient());
    await screen.findByTestId("admin-measure-use");
    expect(within(row("capture-rate")).getByText("Not measured yet")).toBeTruthy();
    expect(within(row("capture-rate")).getByText("Not measured yet. Measured by F-018 when it is built.")).toBeTruthy();
    expect(within(row("briefing-time")).getByText("Not measured yet. Measured by F-030 when it is built.")).toBeTruthy();
  });

  it("fr_026 no data is told in words, and No result entered yet when no manual result exists", async () => {
    show(fakeClient(noData));
    await screen.findByTestId("admin-measure-use");
    expect(within(row("commitments")).getByText("No data for this period")).toBeTruthy();
    expect(within(row("commitments")).queryByText(/100%\b.*Met/)).toBeNull();
    cleanup();
    show(fakeClient(noResult));
    await screen.findByTestId("admin-measure-use");
    expect(within(row("six-week-question")).getByText("No result entered yet")).toBeTruthy();
  });

  it("fr_026 AI trust shows its two parts on their own lines", async () => {
    show(fakeClient());
    await screen.findByTestId("admin-measure-use");
    expect(within(row("ai-trust")).getByText("AI lines that carry a source")).toBeTruthy();
    expect(within(row("ai-trust")).getByText("Permission tests")).toBeTruthy();
    expect(within(row("ai-trust")).getByText(/Measured by F-028 or F-030 when it is built/)).toBeTruthy();
  });

  it("fr_030 every status has an icon as well as words", async () => {
    show(fakeClient());
    await screen.findByTestId("admin-measure-use");
    for (const id of ["commitments", "six-week-question", "capture-rate"]) expect(row(id).querySelector("svg, [data-icon]")).not.toBeNull();
  });
});

describe("change target (T-AMEA-03)", () => {
  it("fr_024 opens the setting's editor in place and shows the new target after Save", async () => {
    const client = fakeClient();
    show(client);
    await screen.findByTestId("admin-measure-use");
    fireEvent.click(within(row("commitments")).getByRole("button", { name: "Change target" }));
    const field = await screen.findByLabelText(/New value/);
    fireEvent.change(field, { target: { value: "99" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(client.changeAdminSetting).toHaveBeenCalledWith("measure.target.commitments", 99, "3", expect.any(String)));
    // The measures are read again, so the status is worked out with the new target.
    await waitFor(() => expect(client.readSuccessMeasures).toHaveBeenCalledTimes(2));
  });
});

describe("enter result (T-AMEA-07)", () => {
  it("fr_027 the form has Met and Not met, the date of the check, who checked and a note", async () => {
    show(fakeClient());
    await screen.findByTestId("admin-measure-use");
    fireEvent.click(screen.getByTestId("admin-enter-result-six-week-question"));
    expect(screen.getByRole("radio", { name: "Met" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Not met" })).toBeTruthy();
    expect(screen.getByLabelText("Date of the check")).toBeTruthy();
    expect(screen.getByLabelText("Who checked")).toBeTruthy();
    expect(screen.getByLabelText("Note")).toBeTruthy();
  });

  it("fr_027 only the six-week question and the permission tests offer Enter result", async () => {
    show(fakeClient());
    await screen.findByTestId("admin-measure-use");
    expect(screen.getByTestId("admin-enter-result-six-week-question")).toBeTruthy();
    expect(screen.getByTestId("admin-enter-result-ai-trust-permission-tests")).toBeTruthy();
    expect(screen.queryByTestId("admin-enter-result-capture-rate")).toBeNull();
    expect(screen.queryByTestId("admin-enter-result-use")).toBeNull();
  });

  it("fr_027 sends the result, then shows 'Last checked {date} by {who}: {Met|Not met}'", async () => {
    const client = fakeClient();
    show(client);
    await screen.findByTestId("admin-measure-use");
    fireEvent.click(screen.getByTestId("admin-enter-result-six-week-question"));
    fireEvent.click(screen.getByRole("radio", { name: "Not met" }));
    fireEvent.change(screen.getByLabelText("Date of the check"), { target: { value: "2026-11-30" } });
    fireEvent.change(screen.getByLabelText("Who checked"), { target: { value: "Thuy Feng" } });
    fireEvent.click(screen.getByRole("button", { name: "Save result" }));
    await waitFor(() => expect(client.addManualMeasureResult).toHaveBeenCalledWith(
      "six-week-question", { met: false, checkedOn: "2026-11-30", checkedBy: "Thuy Feng" }, expect.any(String),
    ));
    await waitFor(() => expect(client.readSuccessMeasures).toHaveBeenCalledTimes(2));
  });

  it("fr_027 shows the latest result on the row in words", async () => {
    show(fakeClient());
    await screen.findByTestId("admin-measure-use");
    expect(within(row("six-week-question")).getByText("Last checked 27 November 2026 by Synthetic Checker: Met")).toBeTruthy();
    expect(within(row("ai-trust")).getByText("Last checked 27 November 2026 by Second Checker: Met")).toBeTruthy();
  });

  it("fr_027 refuses a missing name and a date after today in the browser, and sends nothing", async () => {
    const client = fakeClient();
    show(client);
    await screen.findByTestId("admin-measure-use");
    fireEvent.click(screen.getByTestId("admin-enter-result-six-week-question"));
    fireEvent.change(screen.getByLabelText("Date of the check"), { target: { value: "2999-01-01" } });
    fireEvent.click(screen.getByRole("button", { name: "Save result" }));
    expect(await screen.findByText("Enter who checked.")).toBeTruthy();
    expect(screen.getByText("The date of the check cannot be after today.")).toBeTruthy();
    expect(client.addManualMeasureResult).not.toHaveBeenCalled();
  });

  it("us4_s7 a refused save keeps what was typed and never says Saved", async () => {
    const client = fakeClient();
    client.addManualMeasureResult.mockRejectedValueOnce(new RecordsProblem("unavailable"));
    show(client);
    await screen.findByTestId("admin-measure-use");
    fireEvent.click(screen.getByTestId("admin-enter-result-six-week-question"));
    fireEvent.change(screen.getByLabelText("Date of the check"), { target: { value: "2026-11-30" } });
    fireEvent.change(screen.getByLabelText("Who checked"), { target: { value: "Thuy Feng" } });
    fireEvent.click(screen.getByRole("button", { name: "Save result" }));
    await screen.findByRole("alert");
    expect((screen.getByLabelText("Who checked") as HTMLInputElement).value).toBe("Thuy Feng");
    expect(screen.queryByText(/^Saved/)).toBeNull();
  });

  it("nfr_ux_10 a refusal that names a field marks that field, so 'Check the marked field' points at one", async () => {
    const client = fakeClient();
    client.addManualMeasureResult.mockRejectedValueOnce(new RecordsProblem("bad_request", "checkedBy"));
    show(client);
    await screen.findByTestId("admin-measure-use");
    fireEvent.click(screen.getByTestId("admin-enter-result-six-week-question"));
    fireEvent.change(screen.getByLabelText("Date of the check"), { target: { value: "2026-11-30" } });
    fireEvent.change(screen.getByLabelText("Who checked"), { target: { value: "Thuy Feng" } });
    fireEvent.click(screen.getByRole("button", { name: "Save result" }));
    await screen.findByRole("alert");
    expect(screen.getByLabelText("Who checked").getAttribute("aria-invalid")).toBe("true");
    expect(screen.getAllByTestId("field-error")).toHaveLength(1);
  });
});

describe("a failed read", () => {
  it("fr_029 tells the failure in words and offers Try again", async () => {
    const client = fakeClient();
    client.readSuccessMeasures.mockRejectedValueOnce(new RecordsProblem("unavailable"));
    show(client);
    expect(await screen.findByRole("alert")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await screen.findByTestId("admin-measure-use");
  });
});
