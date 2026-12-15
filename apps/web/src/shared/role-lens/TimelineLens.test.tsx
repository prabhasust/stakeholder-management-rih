// @vitest-environment jsdom
// F-015 T021 (TS-04, TS-06, TS-26; FR-004, FR-008, NFR-UX-09): a timeline sends the session's lens, says W-08 only when a role is
// chosen and no entry and no next page exists, keeps looking while a next page exists, and shows W-10 when the hub is busy.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RecordsProblem } from "../records/records-client";
import { ROLE_LENS_KEY } from "../shell/browser-marks";
import { Timeline } from "../timeline/Timeline";
import type { TimelineClient } from "../timeline/timeline-client";
import type { RoleLensClient } from "./role-lens-client";
import { RoleLensProvider } from "./role-lens-session";

const REGULATOR = "22222222-2222-4222-8222-222222222222";
const roles: RoleLensClient = {
  getChoices: async () => ({ internalRoles: [], externalRoles: [{ id: REGULATOR, name: "Regulator", retired: false }] }),
};
const SUBJECT = { recordType: "person" as const, recordId: "5eed0001-0000-4000-8000-000000000001" };

function show(getTimeline: TimelineClient["getTimeline"]) {
  const client = { getTimeline, getFilterChoices: async () => ({ types: [], roles: [], topics: [], people: [], owners: [], complete: true }) } as TimelineClient;
  return render(<RoleLensProvider client={roles}><Timeline subject={SUBJECT} client={client} /></RoleLensProvider>);
}
const empty = { entries: [], pageSize: 25, rollUpComplete: true };

beforeEach(() => { window.sessionStorage.clear(); });
afterEach(cleanup);

describe("TS-04 the timeline with the lens", () => {
  it("fr_004 asks again with the chosen role after a choice, and sends no lens before it", async () => {
    const getTimeline = vi.fn(async () => empty);
    show(getTimeline as unknown as TimelineClient["getTimeline"]);
    await screen.findByText("No interactions yet.");
    expect((getTimeline.mock.calls as unknown[][])[0]![0]).not.toHaveProperty("lens.externalRole");
    fireEvent.click(await screen.findByRole("radio", { name: "Regulator" }));
    await vi.waitFor(() => expect(getTimeline).toHaveBeenLastCalledWith(expect.objectContaining({ lens: { externalRole: REGULATOR } })));
  });

  it("fr_008 a chosen role with no entry and no next page says W-08", async () => {
    window.sessionStorage.setItem(ROLE_LENS_KEY, JSON.stringify({ internalRole: null, externalRole: REGULATOR }));
    show((async () => empty) as unknown as TimelineClient["getTimeline"]);
    expect((await screen.findByTestId("empty-state")).textContent).toContain("None of the records you can see had someone in the chosen role.");
  });

  it("fr_008 an empty page with a next page keeps looking and never says W-08", async () => {
    window.sessionStorage.setItem(ROLE_LENS_KEY, JSON.stringify({ internalRole: null, externalRole: REGULATOR }));
    show((async () => ({ ...empty, nextCursor: "c1" })) as unknown as TimelineClient["getTimeline"]);
    expect(await screen.findByText(/Nothing found so far/)).toBeTruthy();
    expect(screen.queryByText("None of the records you can see had someone in the chosen role.")).toBeNull();
  });

  it("nfr_ux_09 a busy answer with a role chosen shows W-10 and Try again", async () => {
    window.sessionStorage.setItem(ROLE_LENS_KEY, JSON.stringify({ internalRole: null, externalRole: REGULATOR }));
    let calls = 0;
    show((async () => {
      calls += 1;
      if (calls === 1) throw new RecordsProblem("unavailable");
      return empty;
    }) as unknown as TimelineClient["getTimeline"]);
    expect((await screen.findByTestId("role-lens-busy")).textContent).toContain("The hub is busy right now");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByTestId("empty-state")).toBeTruthy();
  });
});
