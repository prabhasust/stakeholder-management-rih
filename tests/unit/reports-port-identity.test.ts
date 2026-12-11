// F-027 T005 (d), T-ID-01 unit part: the port makes no call without a signed-in user (FR-013, NFR-INT-01,
// contracts/reports-port.md "Identity"). A `service` identity, no caller at all, and a user with no token are refused
// `forbidden` before any call is made. There is no fallback to another identity.
import { describe, expect, it } from "vitest";
import { refusalForCaller } from "../../connectors/reports/port";

const USER = { kind: "user", hubUserId: "0e5a1000-0000-5000-8000-716cdfc6d2b0", token: "test-only-viewer-token", requestId: "req-f027-1" } as const;

describe("T-ID-01 the port serves a signed-in user only", () => {
  it("fr_013 a user with a token is let through: there is nothing to refuse", () => {
    expect(refusalForCaller("getViewerRows", USER)).toBeUndefined();
  });

  it("fr_013 a service identity is refused forbidden, naming the operation, with no retry", () => {
    const refusal = refusalForCaller("getViewerRows", { kind: "service", reference: "backend", requestId: "req-f027-1" });
    expect(refusal).toMatchObject({ status: "failure", operation: "getViewerRows", error: { category: "forbidden", retryable: false }, retryCount: 0 });
  });

  it.each([undefined, null, {}, { kind: "user" }, { ...USER, token: "" }, { ...USER, hubUserId: "" }, { ...USER, requestId: "" }])(
    "fr_013 a call with no usable user (%j) is refused forbidden", (caller) => {
      expect(refusalForCaller("getRefreshStatus", caller)).toMatchObject({ status: "failure", error: { category: "forbidden" } });
    },
  );

  it("nfr_int_01 the refusal holds nothing of the caller: no token, no user id", () => {
    const refusal = refusalForCaller("getReportDetails", { ...USER, kind: "service" });
    expect(JSON.stringify(refusal)).not.toContain(USER.token);
    expect(JSON.stringify(refusal)).not.toContain(USER.hubUserId);
  });
});
