// @vitest-environment jsdom
// FR-001, FR-003, FR-004, NFR-SEC-A01, NFR-SEC-A12, threat T-15, PV-06: what a person sees before, during and after sign-in.
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App, type AppDeps } from "../../apps/web/src/app/App";
import { BffError } from "../../apps/web/src/shared/api/bff-client";
import { webSettingsFixture } from "../helpers/web-settings-fixture";

afterEach(cleanup);

const user = {
  objectId: "o1", tenantId: "t1", displayName: "Synthetic Person", userPrincipalName: "synthetic.person@example.invalid",
  groupIds: ["g1", "g2"], hubGroupIds: ["g1"], simulated: true,
  roles: ["engager" as const], environmentMode: "simulated" as const,
};

// F-010: the marker follows `environmentMode` (D3). `simulated: false` here means "the web app and backend say live".
function depsWith(overrides: Partial<AppDeps["bff"]> & { redirect?: "signed_in" | "cancelled" | "none"; simulated?: boolean }): AppDeps {
  const live = overrides.simulated === false;
  return {
    settings: webSettingsFixture("simulated", { environmentMode: live ? "live" : "simulated" }),
    client: {
      completeRedirect: async () => overrides.redirect ?? "signed_in",
      startSignIn: vi.fn(async () => {}),
      signOut: vi.fn(async () => {}),
      clearCache: vi.fn(),
      getToken: async () => "t",
    },
    bff: { getSignedInUser: overrides.getSignedInUser ?? (async () => (live ? { ...user, simulated: false, environmentMode: "live" as const } : user)) },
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

  it("shows the user's own name and groups after a 200", async () => {
    render(<App deps={depsWith({})} />);
    const content = await screen.findByTestId("hub-content");
    expect(content.textContent).toContain("Synthetic Person");
    expect(content.textContent).toContain("g1");
    expect(content.textContent).toContain("g2");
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

  it("shows the SIMULATED DATA marker when simulated is true, and not otherwise", async () => {
    render(<App deps={depsWith({ simulated: true })} />);
    await waitFor(() => expect(screen.getAllByText("SIMULATED DATA").length).toBeGreaterThan(0));
    cleanup();
    render(<App deps={depsWith({ simulated: false })} />);
    await screen.findByTestId("hub-content");
    expect(screen.queryByText("SIMULATED DATA")).toBeNull();
  });
});
