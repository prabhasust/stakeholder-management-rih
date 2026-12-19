// F-031 T062 (T-23, TS-43 part; FR-010, NFR-002): the limits on the list doors. A page size above the F-013 PageSize maximum (100) is 400 on
// every list; a page size of 100 is accepted; a burst of calls above the per-client rate limit gets 429 with Retry-After and a body that
// holds no hub data.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { expectProblem } from "../support/data-quality-faults";
import { keyUser } from "../support/data-quality-key";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const LISTS = ["reviews-due", "stale", "unverified", "no-steward", "leaver-handover"];

describe("TS-43 limits on the list doors (T-23)", () => {
  it.each(["101", "1000", "0", "-1", "abc"])("nfr_002 pageSize=%s is 400 on every list", async (size) => {
    const token = await system.tokenFor(keyUser("networkSteward"));
    for (const list of LISTS) {
      const reply = await callBackend(system, token, "GET", `/api/v1/data-quality/lists/${list}?pageSize=${size}`);
      expectProblem(reply, 400, ["bad_request", "validation_failed"], `${list} pageSize=${size}`);
    }
  }, 120_000);

  it("nfr_002 pageSize=100 is accepted on every list", async () => {
    const token = await system.tokenFor(keyUser("networkSteward"));
    for (const list of LISTS) {
      const reply = await callBackend(system, token, "GET", `/api/v1/data-quality/lists/${list}?pageSize=100`);
      expect(reply.status, `${list}: ${reply.text}`).toBe(200);
    }
  }, 120_000);

  it("t_23 a burst above the rate limit gets 429 with Retry-After and no hub data", async () => {
    const token = await system.tokenFor(keyUser("networkSteward"));
    let limited;
    for (let call = 0; call < 400 && limited === undefined; call += 1) {
      const reply = await callBackend(system, token, "GET", "/api/v1/data-quality/lists/no-steward?pageSize=1");
      if (reply.status === 429) limited = reply;
    }
    expect(limited, "the limit was reached within 400 calls").toBeDefined();
    expect(Number(limited!.headers["retry-after"])).toBeGreaterThanOrEqual(1);
    expect(limited!.text).not.toMatch(/"(items|total|name)"/);
  }, 300_000);
});
