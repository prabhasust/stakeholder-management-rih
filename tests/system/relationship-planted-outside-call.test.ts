// F-025 T091 (TS-37): a planted call to a host outside this computer, to show the offline run can fail. It is skipped in every normal
// run; tests/integration/relationship-offline.test.ts starts the offline run with RELATIONSHIP_PLANT=1 and expects it to fail.
import { describe, expect, it } from "vitest";

describe.skipIf(process.env.RELATIONSHIP_PLANT !== "1")("TS-37 a planted outside call", () => {
  it("reaches a host outside this computer (the offline run must refuse it)", async () => {
    // 192.0.2.1 is a documentation address (RFC 5737): nothing answers, and the offline setup refuses before any packet leaves.
    const reply = await fetch("http://192.0.2.1/").catch((error: unknown) => error);
    expect(reply).toBeInstanceOf(Response);
  });
});
