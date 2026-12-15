// F-041 T054: T-SET-01, the started system takes its SaaS settings from the `CON23_*` and `SAAS_WEBHOOK_*` variables
// (FR-015; data-model §7). Each value here is a test-only value chosen so a reply shows it was used.
import { afterEach, describe, expect, it } from "vitest";
import { administratorUser, saasCalls } from "../helpers/saas-system";
import { delivery, postDelivery, signatureFor } from "../helpers/saas-webhook";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem | undefined;

afterEach(async () => {
  await system?.stop();
  system = undefined;
});

const start = async (env: Record<string, string>) => {
  system = await startSystem({ env, write: () => undefined });
  return system;
};

const post = (started: StartedSystem, offsetSeconds = 0) => {
  const secret = started.saas.secrets.getSecret("saas-webhook-secret");
  const body = JSON.stringify(delivery());
  return postDelivery(started.addresses.backend!, started.certificate, secret, body, {
    signature: signatureFor(secret, body, offsetSeconds),
  });
};

describe("T-SET-01 the variables reach the started system", () => {
  it("reads the product in pages of the set size, and takes the entry point's window and rate", async () => {
    const started = await start({ CON23_PAGE_SIZE: "1", SAAS_WEBHOOK_WINDOW_SECONDS: "30", SAAS_WEBHOOK_RATE_LIMIT: "2" });
    const token = await started.tokenFor(administratorUser().hubUserId);

    const changes = await saasCalls(started).changes(token, "changedSince=2000-01-01T00:00:00Z&pageSize=2");
    const stale = await post(started, -60);
    const fresh = await post(started);
    const overTheLimit = await post(started);

    expect(changes.status).toBe(200);
    // One call for each record, because the product is asked for one at a time.
    expect(started.saas.mock.receivedCalls(started.saas.runId).filter((call) => call.method === "GET").length).toBeGreaterThan(1);
    expect([stale.status, fresh.status, overTheLimit.status]).toEqual([401, 202, 429]);
  }, 240_000);

  it("calls the product at the set address", async () => {
    // Nothing listens on port 9, so the product cannot be reached there.
    const started = await start({ CON23_BASE_URL: "https://127.0.0.1:9" });
    const token = await started.tokenFor(administratorUser().hubUserId);

    const changes = await saasCalls(started).changes(token, "changedSince=2000-01-01T00:00:00Z");

    // The route's answer for a product that cannot be reached.
    expect(changes.status).toBe(503);
    expect(started.saas.mock.receivedCalls(started.saas.runId)).toEqual([]);
  }, 240_000);

  it.each([
    ["a webhook window above 300 seconds", { SAAS_WEBHOOK_WINDOW_SECONDS: "301" }, /window/],
    ["a webhook rate that is not a whole number", { SAAS_WEBHOOK_RATE_LIMIT: "many" }, /rate/],
    ["a product address outside this computer", { CON23_BASE_URL: "https://product.example.com" }, /this computer/],
  ])("does not start with %s", async (_case, env, reason) => {
    await expect(start(env as Record<string, string>)).rejects.toThrow(reason);
  }, 240_000);
});
