// @vitest-environment jsdom
// F-034 T030 (T-AUSE-01, -03, -05 screen parts; FR-019, FR-020, FR-030; contracts/admin-area-ui.md section 4): the Usage section with
// a fake admin client. Written before the screen (T032), so every case fails first (no module). Synthetic data only.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminSessionProvider } from "../../apps/web/src/features/admin/api/admin-session";
import type { AdminClient } from "../../apps/web/src/features/admin/api/admin-client";
import { UsageSection } from "../../apps/web/src/features/admin/usage/UsageSection";
import { RecordsProblem } from "../../apps/web/src/shared/records/records-client";

afterEach(cleanup);

const CURRENT = "2026-11-30";
const EARLIEST = "2024-12-02";
const sunday = (monday: string) => new Date(Date.parse(`${monday}T00:00:00Z`) + 6 * 86_400_000).toISOString().slice(0, 10);
const report = (week: string, extra: Record<string, unknown> = {}) => ({
  week: { start: week, end: sunday(week), timeZone: "Australia/Sydney" }, currentWeek: CURRENT, earliestWeek: EARLIEST, pilotUsers: 9, activeUsers: 7, captures: 5, confirmations: 2, hasActivity: true,
  aiSuggestions: { made: 4, accepted: 2, edited: 1, rejected: 1, acceptedIncludingEdited: 3 }, ...extra,
});
const emptyWeek = (week: string) => report(week, {
  pilotUsers: 0, activeUsers: 0, captures: 0, confirmations: 0, hasActivity: false,
  aiSuggestions: { made: 0, accepted: 0, edited: 0, rejected: 0, acceptedIncludingEdited: 0 },
});

function fakeClient(reply: (week: string | undefined) => unknown = (week) => report(week ?? CURRENT)) {
  const client = { readUsageReport: vi.fn(async (week?: string) => reply(week)) };
  return client as typeof client & AdminClient;
}
const show = (client: AdminClient) => render(<AdminSessionProvider client={client}><UsageSection /></AdminSessionProvider>);
const tile = (figure: string) => screen.getByTestId(`admin-usage-tile-${figure}`);

describe("the current week", () => {
  it("fr_019 opens on the current week, asked for with no week, with the heading in words", async () => {
    const client = fakeClient();
    show(client);
    expect((await screen.findByTestId("admin-usage-week")).textContent).toBe("Week of Monday 30 November 2026 (Canberra time)");
    expect(client.readUsageReport).toHaveBeenCalledTimes(1);
    expect(client.readUsageReport.mock.calls[0][0]).toBeUndefined();
  });

  it("us5_s1 shows the tiles: N of M pilot users active, captures, confirmations, suggestions made, accepted, edited, rejected, accepted including edited", async () => {
    show(fakeClient());
    await screen.findByTestId("admin-usage-week");
    expect(tile("active").textContent).toBe("7 of 9");
    expect(screen.getByText("pilot users active")).toBeTruthy();
    expect(tile("captures").textContent).toBe("5");
    expect(tile("confirmations").textContent).toBe("2");
    expect(tile("made").textContent).toBe("4");
    expect(tile("accepted").textContent).toBe("2");
    expect(tile("edited").textContent).toBe("1");
    expect(tile("rejected").textContent).toBe("1");
    expect(screen.getByText("3 accepted (including edited)")).toBeTruthy();
    expect(screen.getByText("AI suggestions made")).toBeTruthy();
    expect(screen.queryByText("No activity recorded for this week.")).toBeNull();
  });

  it("fr_020 shows no name, link or split of any kind", async () => {
    show(fakeClient());
    await screen.findByTestId("admin-usage-week");
    expect(screen.queryAllByRole("link")).toEqual([]);
    expect(screen.queryByText(/scope|sensitivity|organisation/i)).toBeNull();
  });
});

describe("moving between weeks", () => {
  it("us5_s2 Previous asks for the week before, shows it, and Next asks for the week after", async () => {
    const client = fakeClient();
    show(client);
    await screen.findByTestId("admin-usage-week");
    fireEvent.click(screen.getByRole("button", { name: "Previous week" }));
    await waitFor(() => expect(screen.getByTestId("admin-usage-week").textContent).toBe("Week of Monday 23 November 2026 (Canberra time)"));
    expect(client.readUsageReport).toHaveBeenLastCalledWith("2026-11-23");
    fireEvent.click(screen.getByRole("button", { name: "Next week" }));
    await waitFor(() => expect(screen.getByTestId("admin-usage-week").textContent).toBe("Week of Monday 30 November 2026 (Canberra time)"));
    expect(client.readUsageReport).toHaveBeenLastCalledWith("2026-11-30");
  });

  it("us5_s1 Next is disabled on the current week", async () => {
    show(fakeClient());
    await screen.findByTestId("admin-usage-week");
    expect((screen.getByRole("button", { name: "Next week" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Previous week" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("fr_019 Previous is disabled on the earliest week", async () => {
    show(fakeClient((week) => report(week ?? EARLIEST)));
    await screen.findByTestId("admin-usage-week");
    expect((screen.getByRole("button", { name: "Previous week" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Next week" }) as HTMLButtonElement).disabled).toBe(false);
  });
});

describe("a week with no data", () => {
  it("us5_s5 shows every tile at 0 and says no activity was recorded", async () => {
    show(fakeClient((week) => emptyWeek(week ?? CURRENT)));
    expect(await screen.findByText("No activity recorded for this week.")).toBeTruthy();
    expect(tile("active").textContent).toBe("0 of 0");
    for (const figure of ["captures", "confirmations", "made", "accepted", "edited", "rejected"]) expect(tile(figure).textContent, figure).toBe("0");
  });
});

describe("a week that cannot be read", () => {
  it("fr_019 tells the problem in the hub's words, keeps no figure, and Try again reads the week again", async () => {
    let failing = true;
    const client = fakeClient((week) => {
      if (failing) throw new RecordsProblem("unavailable");
      return report(week ?? CURRENT);
    });
    show(client);
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByRole("button", { name: "Try again" })).toBeTruthy();
    expect(screen.queryByTestId("admin-usage-tile-active")).toBeNull();
    failing = false;
    fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    expect((await screen.findByTestId("admin-usage-week")).textContent).toContain("30 November 2026");
  });
});
