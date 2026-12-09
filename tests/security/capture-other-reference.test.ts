// A reference to another user's message tells the caller nothing (TS-05; FR-002, NFR-SEC-A07): it answers byte for
// byte as a made-up one, makes no item, and the mail service is asked for the caller's own mailbox only.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { captureUserOn, firstOf, mailRequests, storedItemsOf } from "../support/capture-calls";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("TS-05 another user's reference", () => {
  it("nfr_sec_a07 answers byte for byte as a made-up reference, with no item", async () => {
    const theirs = firstOf("CAP-C01").reference;
    const caller = firstOf("CAP-C36").userId;
    const user = await captureUserOn(system, caller);
    const before = storedItemsOf(system, caller).length;
    // One request id for both, so the bodies can be compared byte for byte.
    const requestId = randomUUID();
    const other = await user.save(theirs, "email", { requestId });
    const madeUp = await user.save("AAMkAD-made-up-reference", "email", { requestId });
    expect(other.status).toBe(404);
    expect(other.body).toMatchObject({
      type: "urn:srih:problem:not_found", field: "source_not_found", detail: "This email could not be found in your mailbox.",
    });
    expect(madeUp.status).toBe(404);
    expect(madeUp.text).toBe(other.text);
    expect(storedItemsOf(system, caller)).toHaveLength(before);
    expect(mailRequests(system).map((entry) => entry.userId)).toEqual([caller, caller]);
  });
});
