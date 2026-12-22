// @vitest-environment jsdom
// F-030 T030 (T-UI-03 component part, T-UI-04; FR-018, invariant 3): nothing of a pack is written to localStorage, sessionStorage, a
// cookie, the address or the history state; the seal is in memory only; a pack on screen asks before the tab is left, and a pack that is
// dropped (Brief again) is gone from the page.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PackPage } from "../../../../apps/web/src/features/briefings/PackPage";
import { fakeClient, recordedReplies } from "../../../support/briefing-web";

afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });

async function shown() {
  const pack = recordedReplies().rich;
  const before = { path: window.location.href, state: JSON.stringify(window.history.state) };
  render(<PackPage client={fakeClient(pack).client} subject={{ kind: "person", id: "00000000-0000-4000-8000-000000000001" }} roles={[]} />);
  fireEvent.click(screen.getByRole("button", { name: "Generate" }));
  await screen.findByTestId("briefing-document");
  return { pack, before };
}

describe("T-UI-03 nothing of the pack is kept in the browser", () => {
  it("fr_018 localStorage, sessionStorage, the cookie, the address and the history state are as they were, and the seal is not on the page", async () => {
    const { pack, before } = await shown();
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    expect(document.cookie).toBe("");
    expect(window.location.href).toBe(before.path);
    expect(JSON.stringify(window.history.state)).toBe(before.state);
    expect(document.body.innerHTML).not.toContain(pack.seal);
  });
});

describe("T-UI-04 leaving", () => {
  it("fr_018 a pack on screen asks before the tab closes or reloads; a page with no pack does not", async () => {
    const idle = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(idle);
    expect(idle.defaultPrevented).toBe(false);
    await shown();
    const leaving = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(leaving);
    expect(leaving.defaultPrevented).toBe(true);
  });

  it("fr_018 Brief again drops the pack, so a new page shows the form with nothing from before", async () => {
    await shown();
    fireEvent.click(screen.getByRole("button", { name: "Brief again" }));
    expect(screen.queryByTestId("briefing-document")).toBeNull();
    expect(screen.getByRole("form", { name: "Briefing filters" })).toBeTruthy();
    const after = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(after);
    expect(after.defaultPrevented).toBe(false);
  });
});
