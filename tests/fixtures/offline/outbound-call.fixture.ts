// Fixture for T100 (T-OFF-01): a test that tries one outbound connection. It runs only inside the offline run with
// ACCESS_OFFLINE_FIXTURE=1 (vitest.access-offline.config.ts); the normal run does not collect it (not a `.test.ts`).
// The address is 192.0.2.1, a documentation-only address (RFC 5737) that belongs to nobody.
import { connect } from "node:net";
import { it } from "vitest";

it("makes one outbound call", async () => {
  await new Promise<void>((resolve, reject) => {
    const socket = connect({ host: "192.0.2.1", port: 443 }, () => { socket.end(); resolve(); });
    socket.on("error", reject);
  });
});
