// @vitest-environment jsdom
// FR-008, NFR-UX-09 (SC-003): a slow sign-in shows a notice at slowNoticeSeconds and ends at timeLimitSeconds, and a
// reply that comes after the limit is not acted on.
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useSignIn } from "../../apps/web/src/features/sign-in/hooks/useSignIn";
import type { AppDeps } from "../../apps/web/src/features/sign-in/sign-in-deps";
import { webSettingsFixture } from "../helpers/web-settings-fixture";

const user = {
  objectId: "o1", tenantId: "t1", displayName: "Synthetic Person", userPrincipalName: "synthetic.person@example.invalid",
  groupIds: ["g1"], hubGroupIds: ["g1"], simulated: true, roles: ["engager" as const], environmentMode: "simulated" as const,
};

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

function slowDeps(): { deps: AppDeps; finishRedirect: () => void } {
  let finishRedirect: () => void = () => {};
  const redirect = new Promise<"signed_in">((resolve) => { finishRedirect = () => resolve("signed_in"); });
  const deps: AppDeps = {
    settings: webSettingsFixture(),
    client: { completeRedirect: () => redirect, startSignIn: async () => {}, signOut: async () => {}, clearCache: () => {}, getToken: async () => "t" },
    bff: { getSignedInUser: async () => user },
  };
  return { deps, finishRedirect };
}

it("shows the slow notice at 3 seconds and the time-limit message at 8 seconds", async () => {
  const { deps } = slowDeps();
  const { result } = renderHook(() => useSignIn(deps));
  expect(result.current.state).toEqual({ status: "signing_in" });
  await act(async () => { await vi.advanceTimersByTimeAsync(3000); });
  expect(result.current.state).toEqual({ status: "signing_in", slow: true });
  await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
  expect(result.current.state).toEqual({ status: "signed_out", situation: "time_limit" });
});

it("acts on no reply that comes after the time limit", async () => {
  const { deps, finishRedirect } = slowDeps();
  const { result } = renderHook(() => useSignIn(deps));
  await act(async () => { await vi.advanceTimersByTimeAsync(8000); });
  await act(async () => { finishRedirect(); await vi.advanceTimersByTimeAsync(1000); });
  expect(result.current.state).toEqual({ status: "signed_out", situation: "time_limit" });
});

it("a sign-in that finishes in time shows no notice and signs in", async () => {
  const { deps, finishRedirect } = slowDeps();
  const { result } = renderHook(() => useSignIn(deps));
  await act(async () => { await vi.advanceTimersByTimeAsync(1000); finishRedirect(); await vi.advanceTimersByTimeAsync(10); });
  expect(result.current.state.status).toBe("signed_in");
  await act(async () => { await vi.advanceTimersByTimeAsync(20_000); });
  expect(result.current.state.status).toBe("signed_in");
});

it("the sign-in client is told not to leave the page once the limit has passed", async () => {
  const { deps } = slowDeps();
  let allowed: (() => boolean) | undefined;
  deps.client.startSignIn = async (shouldNavigate) => { allowed = shouldNavigate; };
  const { result } = renderHook(() => useSignIn(deps));
  await act(async () => { await vi.advanceTimersByTimeAsync(8000); });
  act(() => { result.current.signIn(); });
  expect(allowed?.()).toBe(true);
  await act(async () => { await vi.advanceTimersByTimeAsync(8000); });
  expect(allowed?.()).toBe(false);
});
