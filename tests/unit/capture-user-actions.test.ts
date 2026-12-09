// The two capture user actions of the scenario engine (CR-F018-06; TS-12; NFR-SEC-A07): each is a call to the hub with
// the token of the user the step names, never another's; a hub that is not there is "target not present".
import { afterEach, describe, expect, it } from "vitest";
import { resolveAction, targetFor } from "../../mocks/scenario-engine/event-catalogue";
import { routeFor } from "../../mocks/scenario-engine/target-map";
import { findUserAction, playHubAction, registerHubBackend, type HubCall } from "../../mocks/scenario-engine/user-actions";

const USER = "sim.engager01@evo-sim.example";
const tick = { at: "Mon 09:00", event: "user.action" as const, action: "capture-session-tick", user: USER };
const save = { ...tick, action: "save-to-hub", item: "PACK-ITEM-001" };

/** A hub that records who each call was made as, and answers each with the next status. */
function recordingHub(statuses: number[] = []) {
  const sent: Array<{ token: string; call: HubCall; requestId: string }> = [];
  registerHubBackend({
    tokenFor: async (address) => `token-of-${address}`,
    send: async (token, call, requestId) => { sent.push({ token, call, requestId }); return statuses[sent.length - 1] ?? 200; },
    sourceOf: () => ({ sourceType: "email", reference: "synthetic-reference" }),
  });
  return sent;
}

afterEach(() => { registerHubBackend(undefined); });

describe("CR-F018-06 capture user actions", () => {
  it.each(["save-to-hub", "capture-session-tick"])("%s is a known action that goes to the hub", (action) => {
    expect(findUserAction(action)).toMatchObject({ route: "proxy" });
    expect(resolveAction("user.action", action)).toBe(action);
    // No mock system receives it, and F-043's run report allows no other name.
    expect(targetFor("user.action", action, "local")).toBe("none");
    expect(routeFor({ ...tick, action }, "local")).toEqual({ kind: "hub" });
  });

  it("nfr_sec_a07 a session tick runs matching, then the retries, with the named user's token", async () => {
    const sent = recordingHub();
    expect(await playHubAction(tick, "request-1")).toEqual({ outcome: "played" });
    expect(sent.map((entry) => [entry.token, entry.call.method, entry.call.path, entry.requestId])).toEqual([
      [`token-of-${USER}`, "POST", "/api/v1/capture/calendar-matching/runs", "request-1"],
      [`token-of-${USER}`, "POST", "/api/v1/capture/waiting-attachments/retries", "request-1"],
    ]);
  });

  it("rdc_04 each tick call of each step has its own idempotency key", async () => {
    const sent = recordingHub();
    await playHubAction(tick, "request-1");
    await playHubAction(tick, "request-1");
    const keys = sent.map((entry) => entry.call.headers?.["idempotency-key"]);
    expect(keys).toEqual(Array.from({ length: 4 }, () => expect.stringMatching(/^[0-9a-f-]{36}$/)));
    expect(new Set(keys).size).toBe(4);
  });

  it("nfr_sec_a07 a save is sent with the named user's token, the item's source and an idempotency key", async () => {
    const sent = recordingHub([201]);
    expect(await playHubAction(save, "request-2")).toEqual({ outcome: "played" });
    expect(sent).toHaveLength(1);
    expect(sent[0].token).toBe(`token-of-${USER}`);
    expect(sent[0].call).toMatchObject({
      path: "/api/v1/capture/saves", body: { sourceType: "email", reference: "synthetic-reference" },
      headers: { "idempotency-key": "request-2" },
    });
  });

  it("cr_f018_06 a refusal stops the step there and is reported", async () => {
    const sent = recordingHub([403]);
    expect(await playHubAction(tick, "request-3")).toEqual({ outcome: "target-error", reason: "status-403" });
    expect(sent).toHaveLength(1);
  });

  it("cr_f018_06 without a hub, and for a user the hub cannot sign in, nothing is sent", async () => {
    expect(await playHubAction(tick, "request-4")).toEqual({ outcome: "target-not-present", reason: "hub-not-running" });
    registerHubBackend({ tokenFor: async () => undefined, send: async () => { throw new Error("sent"); }, sourceOf: () => undefined });
    expect(await playHubAction(tick, "request-5")).toEqual({ outcome: "target-error", reason: "no-token" });
  });
});
