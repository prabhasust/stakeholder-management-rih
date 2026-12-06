// @vitest-environment jsdom
// FR-001, FR-003, FR-004, NFR-SEC-A01, NFR-SEC-A12, threat T-15, PV-06: what a person sees before, during and after sign-in.
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App, type AppDeps } from "../../apps/web/src/app/App";
import { BffError } from "../../apps/web/src/shared/api/bff-client";
import { PRIVACY_NOTICE_SEEN_KEY } from "../../apps/web/src/shared/shell/browser-marks";
import { webSettingsFixture } from "../helpers/web-settings-fixture";

// These tests are about sign-in, not the privacy notice (F-010 FR-022): the person has read it on this browser before.
beforeEach(() => window.localStorage.setItem(PRIVACY_NOTICE_SEEN_KEY, "yes"));
afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

const user = {
  objectId: "o1", tenantId: "t1", displayName: "Synthetic Person", userPrincipalName: "synthetic.person@example.invalid",
  groupIds: ["g1", "g2"], hubGroupIds: ["g1"], simulated: true,
  roles: ["engager" as const], environmentMode: "simulated" as const,
};

// F-010 T065 (FR-010, D3): the marker follows `environmentMode` on both sides, never the old `simulated` flag.
// `webMode` is the web app's setting (copied unchecked); `backendMode` is the mode in the GET /api/me answer.
interface DepsOptions extends Partial<AppDeps["bff"]> {
  redirect?: "signed_in" | "cancelled" | "none";
  webMode?: unknown;
  backendMode?: "simulated" | "sandbox" | "live";
}

function depsWith(overrides: DepsOptions): AppDeps {
  const backendMode = overrides.backendMode ?? "simulated";
  const answer = { ...user, environmentMode: backendMode };
  return {
    settings: webSettingsFixture("simulated", { environmentMode: "webMode" in overrides ? overrides.webMode : "simulated" }),
    client: {
      completeRedirect: async () => overrides.redirect ?? "signed_in",
      startSignIn: vi.fn(async () => {}),
      signOut: vi.fn(async () => {}),
      clearCache: vi.fn(),
      getToken: async () => "t",
    },
    bff: { getSignedInUser: overrides.getSignedInUser ?? (async () => answer) },
  };
}

describe("sign-in page", () => {
  it("offers one control, 'Sign in with your organisation account', and no password field", async () => {
    render(<App deps={depsWith({ redirect: "none" })} />);
    const buttons = await screen.findAllByRole("button");
    expect(buttons.map((button) => button.textContent)).toEqual(["Sign in with your organisation account"]);
    expect(document.querySelector("input")).toBeNull();
  });

  it("shows only the sign-in page, and no hub content, until GET /api/me returns 200", async () => {
    let finish: (value: typeof user) => void = () => {};
    const pending = new Promise<typeof user>((resolve) => { finish = resolve; });
    render(<App deps={depsWith({ getSignedInUser: () => pending })} />);
    expect(await screen.findByText("Sign in with your organisation account")).toBeTruthy();
    expect(screen.queryByTestId("hub-content")).toBeNull();
    finish(user);
    expect(await screen.findByTestId("hub-content")).toBeTruthy();
  });

  it("shows the shell with the user's name and role labels after a 200, and no account name or group id (FR-004)", async () => {
    render(<App deps={depsWith({})} />);
    const content = await screen.findByTestId("hub-content");
    fireEvent.click(screen.getByTestId("user-menu-button"));
    expect(screen.getByTestId("user-menu").textContent).toContain("Synthetic Person");
    expect(screen.getByTestId("user-menu-role").textContent).toBe("SRIH Engager");
    expect(content.textContent).not.toContain("synthetic.person@example.invalid");
    expect(content.textContent).not.toContain("g1");
    expect(content.textContent).not.toContain("g2");
    expect(screen.queryByText("Signed in")).toBeNull();
  });

  it("a 401 shows the not_signed_in message and no hub content", async () => {
    const getSignedInUser = async () => { throw new BffError("not_signed_in"); };
    render(<App deps={depsWith({ getSignedInUser })} />);
    expect(await screen.findByText("We could not confirm your sign-in. Please sign in again.")).toBeTruthy();
    expect(screen.queryByTestId("hub-content")).toBeNull();
  });

  it("a 403 shows the not_allowed message and no hub content", async () => {
    const getSignedInUser = async () => { throw new BffError("not_allowed"); };
    render(<App deps={depsWith({ getSignedInUser })} />);
    expect(
      await screen.findByText("Your account does not have access to the hub. Ask your administrator if you need access."),
    ).toBeTruthy();
    expect(screen.queryByTestId("hub-content")).toBeNull();
  });

  it("cancelling at the identity service shows the could-not-be-signed-in message", async () => {
    render(<App deps={depsWith({ redirect: "cancelled" })} />);
    expect(await screen.findByText(/^You could not be signed in\./)).toBeTruthy();
  });

  it.each([
    ["simulated", "simulated"],
    ["sandbox", "sandbox"],
    [null, "simulated"],
    ["Live", "live"],
    ["live", "sandbox"],
  ] as const)("shows the SIMULATED DATA marker in the shell when the web mode is %s and the backend says %s", async (webMode, backendMode) => {
    render(<App deps={depsWith({ webMode, backendMode })} />);
    await screen.findByTestId("hub-content");
    expect(screen.getByTestId("simulated-data-marker").textContent).toContain("SIMULATED DATA");
  });

  it("hides the marker in the shell only when the web app and the backend both say live", async () => {
    render(<App deps={depsWith({ webMode: "live", backendMode: "live" })} />);
    await screen.findByTestId("hub-content");
    expect(screen.queryByText("SIMULATED DATA")).toBeNull();
  });

  it.each(["simulated", "sandbox", null, "Live"])("shows the marker on the sign-in page when the web mode is %s", async (webMode) => {
    render(<App deps={depsWith({ redirect: "none", webMode })} />);
    await screen.findByText("Sign in with your organisation account");
    expect(screen.getByTestId("simulated-data-marker").textContent).toContain("SIMULATED DATA");
  });

  it("hides the marker on the sign-in page only when the web mode is live (the backend has not answered yet)", async () => {
    render(<App deps={depsWith({ redirect: "none", webMode: "live" })} />);
    await screen.findByText("Sign in with your organisation account");
    expect(screen.queryByText("SIMULATED DATA")).toBeNull();
  });
});
