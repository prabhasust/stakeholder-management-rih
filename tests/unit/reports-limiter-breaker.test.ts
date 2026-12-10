// F-027 T059 (T-FLT-07; FR-026, NFR-INT-03): one user over the per-user limit is told to wait and no call is made.
// That is the hub's own refusal, so it never opens the breaker for everyone else. The service's own "too many
// requests" does.
import { describe, expect, it } from "vitest";
import { reply, stubbed } from "../helpers/reports-stub-client";

// A limit of 2 a second lets the hub use half: one call a second for each user.
const LIMITED = { CON10_REQUEST_LIMIT: "2" };

describe("T-FLT-07 the request limit and the breaker", () => {
  it("fr_026 refuses a user over the limit, with the wait and no call, and leaves others alone", async () => {
    const stub = stubbed(LIMITED);
    expect(await stub.read("user-a")).toMatchObject({ status: "success" });

    for (let attempt = 0; attempt < 7; attempt += 1) {
      expect(await stub.read("user-a")).toMatchObject({ status: "failure", error: { category: "throttled", retryAfterMilliseconds: 1_000 } });
    }
    expect(stub.calls()).toBe(1);

    expect(await stub.read("user-b")).toMatchObject({ status: "success" });
    expect(stub.calls()).toBe(2);
  });

  it("fr_026 opens the breaker after 5 'too many requests' from the service itself", async () => {
    const stub = stubbed(LIMITED);
    stub.answers(reply(429, "", { "retry-after": "30" }));
    for (let user = 0; user < 5; user += 1) {
      expect(await stub.read(`user-${user}`)).toMatchObject({ error: { category: "throttled" } });
    }
    expect(await stub.read("user-x")).toMatchObject({ error: { category: "unavailable", ruleId: "breaker_open" } });
    expect(stub.calls()).toBe(5);
  });
});
