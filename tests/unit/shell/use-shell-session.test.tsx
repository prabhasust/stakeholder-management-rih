// @vitest-environment jsdom
// T044 (F-010 FR-004, FR-005, FR-006, threats T-04, T-13; G3 carry-in 1): the session the shell builds from the one
// GET /api/me made at sign-in, and what sign-out and time-out clear.
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App, type AppDeps } from "../../../apps/web/src/app/App";
import { useShellSession, type ShellSessionState } from "../../../apps/web/src/features/shell/hooks/useShellSession";
import { useSignIn } from "../../../apps/web/src/features/sign-in/hooks/useSignIn";
import { BffError } from "../../../apps/web/src/shared/api/bff-client";
import { PRIVACY_NOTICE_SEEN_KEY } from "../../../apps/web/src/shared/shell/browser-marks";
import { navigate } from "../../../apps/web/src/shared/shell/routing";
import type { SignedInUser } from "../../../apps/web/src/shared/signed-in-user";
import { webSettingsFixture } from "../../helpers/web-settings-fixture";

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  window.localStorage.clear();
});
// These tests are about the session, not the privacy notice: the person has already read it on this browser.
beforeEach(() => {
  window.sessionStorage.clear();
  window.localStorage.setItem(PRIVACY_NOTICE_SEEN_KEY, "yes");
  window.history.replaceState({}, "", "/");
});

/** The session state when it is ready; fails the test otherwise. */
function ready(state: ShellSessionState) {
  if (state.status !== "ready") throw new Error(`expected a ready session, got ${state.status}`);
  return state;
}

function userWith(roles: SignedInUser["roles"]): SignedInUser {
  return {
    objectId: "o1", tenantId: "t1", displayName: "Synthetic Person", userPrincipalName: "synthetic.person@example.invalid",
    groupIds: ["g1"], hubGroupIds: ["g1"], simulated: true, roles, environmentMode: "simulated",
  };
}

function depsFor(user: SignedInUser) {
  const getSignedInUser = vi.fn(async () => user);
  const deps: AppDeps = {
    settings: webSettingsFixture("simulated", { environmentMode: "simulated" }),
    client: {
      completeRedirect: async () => "signed_in",
      startSignIn: vi.fn(async () => {}),
      signOut: vi.fn(async () => {}),
      clearCache: vi.fn(),
      getToken: async () => "t",
    },
    bff: { getSignedInUser },
  };
  return { deps, getSignedInUser };
}

describe("useShellSession: the view and the allowed items", () => {
  it("builds a view of the name and roles only, and the items those roles allow", () => {
    const { deps } = depsFor(userWith(["engager"]));
    const { result } = renderHook(() => useShellSession(deps, userWith(["engager"])));
    expect(ready(result.current).view).toEqual({ displayName: "Synthetic Person", roles: ["engager"] });
    expect(ready(result.current).allowedItemKeys).toContain("home");
    expect(ready(result.current).allowedItemKeys).not.toContain("admin");
  });

  it("gives a Support Admin Home only (FS-ACC-10)", () => {
    const { deps } = depsFor(userWith(["support_admin"]));
    const { result } = renderHook(() => useShellSession(deps, userWith(["support_admin"])));
    expect(ready(result.current).allowedItemKeys).toEqual(["home"]);
  });

  it("gives two roles the union of their items", () => {
    const { deps } = depsFor(userWith(["engager", "hub_administrator"]));
    const { result } = renderHook(() => useShellSession(deps, userWith(["engager", "hub_administrator"])));
    expect(ready(result.current).allowedItemKeys).toContain("admin");
    expect(ready(result.current).allowedItemKeys).toContain("stakeholders");
  });

  it("makes no call of its own when it starts: the sign-in call is the one", () => {
    const { deps, getSignedInUser } = depsFor(userWith(["engager"]));
    renderHook(() => useShellSession(deps, userWith(["engager"])));
    expect(getSignedInUser).not.toHaveBeenCalled();
  });
});

describe("opening the app: exactly one GET /api/me", () => {
  it("makes one call for a full page load and none for later renders", async () => {
    const { deps, getSignedInUser } = depsFor(userWith(["engager"]));
    render(<App deps={deps} />);
    await waitFor(() => expect(screen.getByTestId("hub-content")).toBeTruthy());
    expect(getSignedInUser).toHaveBeenCalledTimes(1);
  });
});

// T078 (F-010 FR-012, NFR-AVL-12, threats T-16, T-21, DG-14): when the app calls GET /api/me after sign-in, and what it
// shows when a later call fails. Only the clock is faked; the request log is the mock's call count.
describe("the call pattern after sign-in", () => {
  const start = new Date("2026-12-03T09:00:00Z").getTime();
  const at = (seconds: number) => vi.setSystemTime(start + seconds * 1000);
  const focusWindow = () => act(() => { window.dispatchEvent(new Event("focus")); });

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    at(0);
  });
  afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
  });

  async function signedIn(getSignedInUser: ReturnType<typeof vi.fn>) {
    const { deps } = depsFor(userWith(["engager"]));
    deps.bff = { getSignedInUser: getSignedInUser as unknown as AppDeps["bff"]["getSignedInUser"] };
    const addListener = vi.spyOn(window, "addEventListener");
    render(<App deps={deps} />);
    await waitFor(() => expect(screen.getByTestId("hub-content")).toBeTruthy());
    // The shell starts listening for focus in an effect React may run a moment after the shell shows (the sign-in
    // answer renders outside act). A focus fired before that is lost, and no wait brings it back, so wait for the
    // listener itself before any test fires one (F-013 PR feedback 1, item 9: the cause of the verify.log failure).
    await waitFor(() => expect(addListener.mock.calls.some(([type]) => type === "focus")).toBe(true));
    addListener.mockRestore();
    return deps;
  }

  const answers = (...replies: Array<SignedInUser | Error>) => {
    const queue = [...replies];
    return vi.fn(async () => {
      const next = queue.length > 1 ? queue.shift()! : queue[0];
      if (next instanceof Error) throw next;
      return next;
    });
  };

  it("makes no call on 20 page moves", async () => {
    const getSignedInUser = answers(userWith(["engager"]));
    await signedIn(getSignedInUser);
    for (let move = 0; move < 20; move++) {
      act(() => navigate(move % 2 === 0 ? "/stakeholders" : "/"));
    }
    expect(getSignedInUser).toHaveBeenCalledTimes(1);
  });

  it("calls at most once in 60 seconds when the window regains focus", async () => {
    const getSignedInUser = answers(userWith(["engager"]));
    await signedIn(getSignedInUser);
    for (const seconds of [10, 20, 30]) {
      at(seconds);
      focusWindow();
    }
    expect(getSignedInUser).toHaveBeenCalledTimes(1);
    at(61);
    focusWindow();
    await waitFor(() => expect(getSignedInUser).toHaveBeenCalledTimes(2));
    // The answer at 61 seconds starts the next 60 seconds.
    at(100);
    focusWindow();
    expect(getSignedInUser).toHaveBeenCalledTimes(2);
  });

  it("refreshes the environment mode from each answer", async () => {
    const getSignedInUser = answers(userWith(["engager"]), { ...userWith(["engager"]), environmentMode: "sandbox" });
    await signedIn(getSignedInUser);
    expect(screen.getByTestId("status-mode").textContent).toBe("Mode: simulated");
    at(61);
    focusWindow();
    await waitFor(() => expect(screen.getByTestId("status-mode").textContent).toBe("Mode: unknown"));
  });

  it("makes one confirming call after a 401, and stays in the shell when it succeeds", async () => {
    const getSignedInUser = answers(userWith(["engager"]), new BffError("not_signed_in"), userWith(["engager"]));
    await signedIn(getSignedInUser);
    at(61);
    focusWindow();
    await waitFor(() => expect(getSignedInUser).toHaveBeenCalledTimes(3));
    expect(screen.getByTestId("hub-content")).toBeTruthy();
  });

  it.each([
    ["not_signed_in", "We could not confirm your sign-in. Please sign in again."],
    ["not_allowed", "Your account does not have access to the hub. Ask your administrator if you need access."],
  ] as const)("after a %s and a confirming refusal, shows F-004's message and no shell", async (situation, message) => {
    const getSignedInUser = answers(userWith(["engager"]), new BffError(situation));
    await signedIn(getSignedInUser);
    at(61);
    focusWindow();
    expect(await screen.findByText(message)).toBeTruthy();
    expect(getSignedInUser).toHaveBeenCalledTimes(3);
    expect(screen.queryByTestId("hub-content")).toBeNull();
  });

  it.each([
    ["no answer", "down"],
    ["a 503", "identity_unavailable"],
  ] as const)("after %s replaces the shell with the unavailable page, with no name, role or navigation", async (_case, situation) => {
    const getSignedInUser = answers(userWith(["engager"]), new BffError(situation));
    await signedIn(getSignedInUser);
    at(61);
    focusWindow();
    expect(await screen.findByTestId("hub-unavailable")).toBeTruthy();
    expect(screen.queryByTestId("hub-content")).toBeNull();
    expect(screen.queryByText("Synthetic Person")).toBeNull();
    expect(screen.queryByText("SRIH Engager")).toBeNull();
    expect(screen.queryByRole("navigation")).toBeNull();
    // While the hub is unavailable a focus event makes no call: only Try again does.
    at(200);
    focusWindow();
    expect(getSignedInUser).toHaveBeenCalledTimes(2);
  });

  it("Try again calls again and shows the shell when the hub answers", async () => {
    const getSignedInUser = answers(userWith(["engager"]), new BffError("down"), userWith(["engager"]));
    await signedIn(getSignedInUser);
    at(61);
    focusWindow();
    await screen.findByTestId("hub-unavailable");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByTestId("hub-content")).toBeTruthy();
    expect(getSignedInUser).toHaveBeenCalledTimes(3);
  });

  it("after a 429 makes no call before Retry-After, and then only on Try again", async () => {
    const getSignedInUser = answers(userWith(["engager"]), new BffError("throttled", 30), userWith(["engager"]));
    await signedIn(getSignedInUser);
    at(61);
    focusWindow();
    await screen.findByTestId("hub-unavailable");
    at(70);
    focusWindow();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(getSignedInUser).toHaveBeenCalledTimes(2);
    at(92);
    focusWindow();
    expect(getSignedInUser).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByTestId("hub-content")).toBeTruthy();
    expect(getSignedInUser).toHaveBeenCalledTimes(3);
  });

  it("writes nothing to storage and queues nothing while the hub is unavailable", async () => {
    const getSignedInUser = answers(userWith(["engager"]), new BffError("down"));
    await signedIn(getSignedInUser);
    at(61);
    focusWindow();
    await screen.findByTestId("hub-unavailable");
    // Only the privacy mark this test started with.
    expect(Object.keys(window.localStorage)).toEqual([PRIVACY_NOTICE_SEEN_KEY]);
    expect(window.sessionStorage.length).toBe(0);
    expect(getSignedInUser).toHaveBeenCalledTimes(2);
  });
});

describe("sign-out and time-out clear the session marks (T-13)", () => {
  it("sign-out clears srih.navigationCollapsed and the signed-in state", async () => {
    const { deps } = depsFor(userWith(["engager"]));
    const { result } = renderHook(() => useSignIn(deps));
    await waitFor(() => expect(result.current.state.status).toBe("signed_in"));
    window.sessionStorage.setItem("srih.navigationCollapsed", "yes");
    act(() => result.current.signOut());
    expect(result.current.state.status).toBe("signed_out");
    expect(window.sessionStorage.getItem("srih.navigationCollapsed")).toBeNull();
  });

  it("a session time-out clears the mark and the signed-in state", async () => {
    const { deps } = depsFor(userWith(["engager"]));
    const { result } = renderHook(() => useSignIn(deps));
    await waitFor(() => expect(result.current.state.status).toBe("signed_in"));
    window.sessionStorage.setItem("srih.navigationCollapsed", "no");
    act(() => result.current.endSession());
    expect(result.current.state).toMatchObject({ status: "signed_out", situation: "session_timeout" });
    expect(window.sessionStorage.getItem("srih.navigationCollapsed")).toBeNull();
  });
});
